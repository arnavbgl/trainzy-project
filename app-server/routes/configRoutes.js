import express from 'express';
import { getPaymentConfig } from '../controllers/configController.js';

const router = express.Router();

// Get payment configuration (public endpoint)
router.get('/payment', getPaymentConfig);

export default router;
