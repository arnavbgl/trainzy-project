import express from 'express';
import {
  getAllTrainers,
  getTrainerDetails,
  blockTrainer,
  unblockTrainer,
  approveTrainer,
  rejectTrainer,
  updateTrainerProfile,
  getTrainerStatistics
} from '../controllers/adminTrainerController.js';
import { adminAuth, adminOnly, adminOrOperator } from '../middleware/adminAuth.js';

const router = express.Router();

// All trainer routes require admin authentication
router.use(adminAuth);

// Read-only routes (admin and operator can access)
router.get('/', adminOrOperator, getAllTrainers);
router.get('/statistics', adminOrOperator, getTrainerStatistics);
router.get('/:id', adminOrOperator, getTrainerDetails);

// Admin-only routes (write operations)
router.patch('/:id/block', adminOnly, blockTrainer);
router.patch('/:id/unblock', adminOnly, unblockTrainer);
router.patch('/:id/approve', adminOnly, approveTrainer);
router.patch('/:id/reject', adminOnly, rejectTrainer);
router.patch('/:id/update', adminOnly, updateTrainerProfile);

export default router; 