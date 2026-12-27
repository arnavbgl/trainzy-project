import express from 'express';
import {
  getAllBookings,
  getBookingStats,
  updateBookingStatus,
  updatePaymentStatus,
  getBookingDetails
} from '../controllers/adminBookingController.js';
import { adminAuth, adminOrOperator } from '../middleware/adminAuth.js';

const router = express.Router();

// All booking routes require admin authentication
router.use(adminAuth);

// Read-only routes (admin and operator can access)
router.get('/', adminOrOperator, getAllBookings);
router.get('/stats', adminOrOperator, getBookingStats);
router.get('/:id', adminOrOperator, getBookingDetails);

// Write routes (admin only)
// Note: adminOrOperator middleware already includes admin permissions
router.put('/:id/status', adminOrOperator, updateBookingStatus);
router.put('/:id/payment', adminOrOperator, updatePaymentStatus);

export default router;
