import { Router } from 'express';
import { getAllMembers } from '../controllers/member.controller.js';
import { verifyToken } from '../middleware/auth.middleware.js';

const router = Router();

router.get('/', verifyToken, getAllMembers);

export default router;