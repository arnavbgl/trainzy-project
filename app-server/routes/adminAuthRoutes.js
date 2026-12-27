import express from 'express';
import {
  adminLogin,
  getAdminProfile,
  createAdmin,
  refreshToken
} from '../controllers/adminAuthController.js';
import { adminAuth, adminOnly } from '../middleware/adminAuth.js';

const router = express.Router();

// Public routes
router.post('/login', adminLogin);

// Protected routes (require admin authentication)
router.use(adminAuth);

router.get('/profile', getAdminProfile);
router.post('/refresh', refreshToken);

// Admin only routes
router.post('/create', adminOnly, createAdmin);

export default router; 