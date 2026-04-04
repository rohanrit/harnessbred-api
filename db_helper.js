import pool from './src/config/db.js';
import bcrypt from 'bcryptjs';

async function setupTestUsers() {
    console.log('--- Setting Up Test Users ---');
    const password = 'Password123!';
    const hashed = await bcrypt.hash(password, 12);

    const users = [
        { username: 'test_admin_api', email: 'admin_test@example.com', role: 'admin', is_verified: 1 },
        { username: 'test_member_api', email: 'member_test@example.com', role: 'member', is_verified: 1 }
    ];

    for (const user of users) {
        try {
            // Delete if exists
            await pool.query('DELETE FROM users WHERE email = ?', [user.email]);
            
            // Insert
            await pool.query(
                'INSERT INTO users (username, email, password, role, is_verified) VALUES (?, ?, ?, ?, ?)',
                [user.username, user.email, hashed, user.role, user.is_verified]
            );
            console.log(`Created/Reset user: ${user.username} (${user.role})`);
        } catch (err) {
            console.error(`Failed to create user ${user.username}:`, err.message);
        }
    }

    process.exit(0);
}

setupTestUsers();
