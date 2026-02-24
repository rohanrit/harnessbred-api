import express from 'express';
import { 
  register, 
  login, 
  forgotPassword, 
  getUserProfile,
  googleLogin
} from '../controllers/auth.controller.js';
import { protect } from '../middleware/auth.middleware.js';

const router = express.Router();

router.post('/signup', register);
router.post('/login', login);
router.post('/forgot-password', forgotPassword);
router.post('/google-login', googleLogin);

router.get('/userprofile', protect, getUserProfile);

export default router;