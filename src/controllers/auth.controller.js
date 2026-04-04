import pool from '../config/db.js';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import crypto from 'crypto';
import admin from '../config/firebase.js';
import * as emailService from '../services/email.service.js';

// Helpers
const generateToken = (id) => {
    return jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: '7d' });
};

/**
 * Controller: GET /api/v1/auth/role
 * Returns the user's role and database ID. 
 * (Syncing is now handled by the verifyToken middleware).
 */
export const getRole = async (req, res, next) => {
    try {
        if (!req.user) {
            return res.status(401).json({ message: "User not authenticated" });
        }
        res.status(200).json({ 
            role: req.user.role, 
            id: req.user.id 
        });
    } catch (err) {
        next(err);
    }
};

/**
 * Custom Signup (Email/Password)
 * Generates verification token and sends email.
 */
export const signup = async (req, res, next) => {
    let { username, email, password } = req.body;
    username = username?.trim();
    email = email?.trim().toLowerCase();

    try {
        if (!username || !email || !password) {
            return res.status(400).json({ message: "All fields are required" });
        }

        // 1. Check if user already exists in MySQL
        const [existing] = await pool.query(
            'SELECT id FROM users WHERE username = ? OR email = ?', 
            [username, email]
        );
        
        if (existing.length > 0) {
            return res.status(400).json({ message: "Username or Email already taken" });
        }

        // 2. Create User in Firebase Auth
        let firebaseUser;
        try {
            firebaseUser = await admin.auth().createUser({
                email,
                password,
                displayName: username,
            });
            console.log('✅ Firebase user created:', firebaseUser.uid);
        } catch (fbError) {
            console.error('❌ Firebase User Creation Error:', fbError.message);
            return res.status(400).json({ message: `Firebase Error: ${fbError.message}` });
        }

        // 3. Generate Firebase Email Verification Link
        const verificationLink = await admin.auth().generateEmailVerificationLink(email);

        // 4. Hash password for MySQL (as a secondary auth source/backup)
        const hashedPassword = await bcrypt.hash(password, 12);
        
        // 5. Store in MySQL with firebase_uid
        // We set is_verified = 0 initially; it will be marked as 1 once they verify via Firebase and login.
        await pool.query(
            'INSERT INTO users (username, email, password, firebase_uid, role, is_verified) VALUES (?, ?, ?, ?, ?, ?)', 
            [username, email, hashedPassword, firebaseUser.uid, 'member', 0]
        );

        // 6. Send Verification Email via NodeMailer (using the Firebase link)
        await emailService.sendVerificationEmail(email, verificationLink);

        res.status(201).json({ 
            success: true,
            message: "Registration successful! Please check your email to verify your account."
        });
    } catch (err) { 
        console.error('Signup error:', err.message);
        next(err); 
    }
};

/**
 * Verify Email Token
 * Path: GET /api/v1/auth/verify-email?token=...
 */
export const verifyEmail = async (req, res, next) => {
    const { token } = req.query;

    try {
        if (!token) {
            return res.status(400).json({ message: "Verification token is required" });
        }

        const [rows] = await pool.query(
            'SELECT id FROM users WHERE verification_token = ? LIMIT 1',
            [token]
        );

        if (rows.length === 0) {
            return res.status(400).json({ message: "Invalid or expired verification token" });
        }

        const userId = rows[0].id;

        await pool.query(
            'UPDATE users SET is_verified = 1, verification_token = NULL WHERE id = ?',
            [userId]
        );

        res.status(200).json({ 
            success: true, 
            message: "Email verified successfully! You can now log in." 
        });
    } catch (err) {
        next(err);
    }
};

/**
 * Custom Login (Email/Password)
 * Blocks unverified users.
 */
export const login = async (req, res, next) => {
    const { loginKey, password } = req.body; // loginKey is username or email
     
    try {
        const [rows] = await pool.query(
            'SELECT * FROM users WHERE username = ? OR email = ?', 
            [loginKey, loginKey]
        );
        const user = rows[0];

        if (user && user.password && (await bcrypt.compare(password, user.password))) {
            // Verification Check
            if (user.is_verified !== 1) {
                return res.status(403).json({ 
                    success: false,
                    message: "Account not verified. Please check your email for a verification link." 
                });
            }

            const token = generateToken(user.id);
            res.json({ 
                success: true,
                token, 
                user: { id: user.id, username: user.username, email: user.email, role: user.role } 
            });
        } else {
            res.status(401).json({ message: "Invalid credentials" });
        }
    } catch (err) { 
        next(err); 
    }
};

/**
 * Custom Forgot Password (Request Reset)
 */
export const forgotPassword = async (req, res, next) => {
    const { email } = req.body;
    try {
        const [rows] = await pool.query('SELECT id FROM users WHERE email = ?', [email]);
        if (rows.length === 0) {
            return res.json({ message: "If this email is registered, a reset link has been sent." });
        }
        
        const resetToken = crypto.randomBytes(32).toString('hex');
        // We'll reuse the verification_token column for simplicity or add a reset_token one
        // For now, let's just log it as before or use our new service
        await pool.query('UPDATE users SET verification_token = ? WHERE id = ?', [resetToken, rows[0].id]);
        
        await emailService.sendPasswordResetEmail(email, resetToken);
        
        res.json({ message: "Reset link sent to your email." });
    } catch (err) {
        next(err);
    }
};

/**
 * Get current user profile data
 */
export const getUserProfile = async (req, res, next) => {
    try {
        const userId = req.user.id;

        const [rows] = await pool.query(
            'SELECT id, username, email, role, is_verified, created_at FROM users WHERE id = ?',
            [userId]
        );

        if (rows.length === 0) {
            return res.status(404).json({ message: "User not found" });
        }

        res.status(200).json({
            success: true,
            user: rows[0]
        });
    } catch (err) {
        next(err);
    }
};