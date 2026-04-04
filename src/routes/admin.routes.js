import express from 'express';
import { getAllUsers } from '../controllers/admin.controller.js';
import { verifyToken, requireRole } from '../middleware/auth.middleware.js';

const router = express.Router();

/**
 * Admin: GET /api/v1/admin/users
 * Returns a list of all current users and their roles.
 * Protected by verifyToken and requireRole(['admin'])
 */
router.get('/users', verifyToken, requireRole(['admin']), getAllUsers);

export default router;
