import admin, { isFirebaseReady } from '../config/firebase.js';
import pool from '../config/db.js';
import jwt from 'jsonwebtoken';

/**
 * Global Unified Auth Middleware
 * Supports both Firebase ID Tokens and Custom JWTs.
 * Populates req.user with { id, email, role, firebase_uid? }
 */
export const verifyToken = async (req, res, next) => {
  let token;
  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer ')) {
    token = req.headers.authorization.split(' ')[1];
  }

  if (!token) {
    return res.status(401).json({ message: 'Not authorized: No token provided' });
  }

  try {
    let user;

    // 1. Try Firebase Verification (if SDK is ready)
    if (isFirebaseReady) {
      try {
        const decodedFirebase = await admin.auth().verifyIdToken(token);
        const { uid, email, email_verified } = decodedFirebase;

        // Look up by firebase_uid or email
        let [rows] = await pool.query(
          'SELECT id, email, role, firebase_uid, is_verified FROM users WHERE firebase_uid = ? OR email = ? LIMIT 1',
          [uid, email]
        );
        
        if (rows.length > 0) {
          user = rows[0];
          
          // Sync UID if missing
          if (uid && !user.firebase_uid) {
            await pool.query('UPDATE users SET firebase_uid = ? WHERE id = ?', [uid, user.id]);
          }

          // Sync verified status ONLY if verified in Firebase
          if (email_verified && !user.is_verified) {
             await pool.query('UPDATE users SET is_verified = 1 WHERE id = ?', [user.id]);
             user.is_verified = 1;
          }
        } else {
          // Firebase verified but no DB user yet - Auto-Sync!
          const username = email ? email.split('@')[0] : `user_${uid.substring(0, 6)}`;
          const [result] = await pool.query(
            'INSERT INTO users (username, email, firebase_uid, role, is_verified) VALUES (?, ?, ?, ?, ?)',
            [username, email, uid, 'member', email_verified ? 1 : 0]
          );
          user = { id: result.insertId, email, role: 'member', firebase_uid: uid, is_verified: email_verified ? 1 : 0 };
        }

        req.user = { 
          id: user.id, 
          email: user.email, 
          role: user.role, 
          uid: uid,
          is_verified: user.is_verified
        };
        return next();
      } catch (firebaseErr) {
        // Not a valid Firebase token, fall through to Custom JWT check
      }
    }

    // 2. Try Custom JWT Verification
    try {
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      const [rows] = await pool.query(
        'SELECT id, email, role, firebase_uid, is_verified FROM users WHERE id = ? LIMIT 1',
        [decoded.id]
      );

      if (rows.length > 0) {
        user = rows[0];
        req.user = { 
          id: user.id, 
          email: user.email, 
          role: user.role,
          is_verified: user.is_verified 
        };
        return next();
      }
    } catch (jwtErr) {
      // Not a valid custom JWT
    }

    return res.status(401).json({ message: 'Not authorized: Invalid or expired token' });

  } catch (error) {
    console.error('Auth middleware error:', error.message);
    return res.status(500).json({ message: 'Internal server error during authentication' });
  }
};

/**
 * Dynamic RBAC Factory Middleware
 * Requires that `verifyToken` ran first to populate req.user.role
 */
export const requireRole = (allowedRoles) => {
  return (req, res, next) => {
    if (!req.user || !req.user.role) {
      return res.status(401).json({ message: 'User context or role not found' });
    }

    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({ message: `Forbidden: requires one of the following roles: ${allowedRoles.join(', ')}` });
    }

    next();
  };
};