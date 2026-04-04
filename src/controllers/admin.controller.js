import pool from '../config/db.js';

/**
 * Controller: GET /api/v1/admin/users
 * Returns a list of all users and their details.
 * Restricted to users with 'admin' role via middleware.
 */
export const getAllUsers = async (req, res, next) => {
    try {
        // Fetch all users with basic details
        const [users] = await pool.query(
            'SELECT id, username, email, role, firebase_uid, is_verified, created_at FROM users ORDER BY created_at DESC'
        );

        res.status(200).json({
            success: true,
            count: users.length,
            users: users
        });
    } catch (err) {
        console.error('Error fetching users in admin controller:', err.message);
        next(err);
    }
};
