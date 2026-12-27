import express from 'express';
import {
  getDashboardSummary,
  getWeeklyTrainerRegistrations,
  getWeeklyRevenue,
  getRecentActivities
} from '../controllers/adminDashboardController.js';
import { adminAuth, adminOnly } from '../middleware/adminAuth.js';

const router = express.Router();

// All dashboard routes require admin authentication and admin role
router.use(adminAuth);
router.use(adminOnly);

// Dashboard analytics routes
router.get('/summary', getDashboardSummary);
router.get('/trainers/weekly', getWeeklyTrainerRegistrations);
router.get('/revenue/weekly', getWeeklyRevenue);
router.get('/activities/recent', getRecentActivities);

export default router; 