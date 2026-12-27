import express from 'express';
import {
  getAllKYCSubmissions,
  getKYCDetails,
  approveKYC,
  rejectKYC,
  approveAadhaar,
  rejectAadhaar,
  approvePAN,
  rejectPAN,
  bulkApproveKYC
} from '../controllers/adminKYCController.js';
import { adminAuth, adminOnly } from '../middleware/adminAuth.js';

const router = express.Router();

// All KYC routes require admin authentication and admin role
router.use(adminAuth);
router.use(adminOnly);

// KYC management routes
router.get('/', getAllKYCSubmissions);
router.get('/:id', getKYCDetails);

// Overall KYC approval routes
router.post('/:id/approve', approveKYC);
router.post('/:id/reject', rejectKYC);

// Individual document verification routes (deprecated but kept for compatibility)
router.post('/:id/aadhaar/approve', approveAadhaar);
router.post('/:id/aadhaar/reject', rejectAadhaar);
router.post('/:id/pan/approve', approvePAN);
router.post('/:id/pan/reject', rejectPAN);

// Bulk operations
router.post('/bulk/approve', bulkApproveKYC);

export default router; 