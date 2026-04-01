import express from 'express';
import { signup, login, forgotPassword, verifyEmail, getRole, getUserProfile } from '../controllers/auth.controller.js';
import { verifyToken } from '../middleware/auth.middleware.js';

const router = express.Router();

// Custom Auth Routes
router.post('/signup', signup);
router.post('/login', login);
router.post('/forgot-password', forgotPassword);
router.get('/verify-email', verifyEmail);

// Hybrid Auth Routes (Both Custom & Firebase)
router.get('/role', verifyToken, getRole);
router.get('/userprofile', verifyToken, getUserProfile);

export default router;