/**
 * @swagger
 * tags:
 *   name: Payments & Bookings
 *   description: Payment processing and booking management
 */

import express from 'express';
import { 
  createOrder, 
  verifyPayment, 
  getPaymentDetails, 
  webhookHandler 
} from '../controllers/paymentController.js';
import { requireAuth } from '../middleware/auth.js';

const router = express.Router();

/**
 * @swagger
 * /api/payment/create-order:
 *   post:
 *     summary: Create booking and payment order
 *     tags: [Payments & Bookings]
 *     security:
 *       - BearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - trainerId
 *               - sessionDate
 *               - sessionTime
 *               - duration
 *               - sessionType
 *               - amount
 *             properties:
 *               trainerId:
 *                 type: string
 *                 description: Trainer's MongoDB ObjectId
 *                 example: "60d0fe4f5311236168a109ca"
 *               sessionDate:
 *                 type: string
 *                 format: date
 *                 description: Session date
 *                 example: "2024-12-25"
 *               sessionTime:
 *                 type: string
 *                 description: Session time
 *                 example: "10:00"
 *               timeSlot:
 *                 type: string
 *                 description: Full time slot
 *                 example: "10:00 - 11:00"
 *               duration:
 *                 type: number
 *                 description: Session duration in minutes
 *                 example: 60
 *               sessionType:
 *                 type: string
 *                 enum: [one-on-one, group, online]
 *                 example: "one-on-one"
 *               location:
 *                 type: string
 *                 description: Session location
 *                 example: "Central Park Gym"
 *               amount:
 *                 type: number
 *                 description: Base session amount
 *                 example: 1500
 *               notes:
 *                 type: string
 *                 description: Additional notes
 *                 example: "Focus on weight training"
 *     responses:
 *       200:
 *         description: Booking and payment order created successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 data:
 *                   type: object
 *                   properties:
 *                     booking:
 *                       $ref: '#/components/schemas/Booking'
 *                     order:
 *                       type: object
 *                       properties:
 *                         id:
 *                           type: string
 *                           description: Razorpay order ID
 *                         currency:
 *                           type: string
 *                           example: "INR"
 *                         amount:
 *                           type: number
 *                           description: Total amount in paise
 *                         key:
 *                           type: string
 *                           description: Razorpay key ID
 *       400:
 *         $ref: '#/components/responses/BadRequest'
 *       401:
 *         $ref: '#/components/responses/Unauthorized'
 *       404:
 *         description: Trainer not found
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 */
router.post('/create-order', requireAuth, createOrder);

/**
 * @swagger
 * /api/payment/verify:
 *   post:
 *     summary: Verify payment and confirm booking
 *     tags: [Payments & Bookings]
 *     security:
 *       - BearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - razorpayOrderId
 *               - razorpayPaymentId
 *               - razorpaySignature
 *               - bookingId
 *             properties:
 *               razorpayOrderId:
 *                 type: string
 *                 description: Razorpay order ID
 *                 example: "order_KJHjhs123456"
 *               razorpayPaymentId:
 *                 type: string
 *                 description: Razorpay payment ID
 *                 example: "pay_KJHjhs123456"
 *               razorpaySignature:
 *                 type: string
 *                 description: Razorpay signature for verification
 *                 example: "9ef4dffbfd84f1318f6739dcbf6d4e78f6c8a0f06e7f8f9f8f7f6f5f4f3f2f1"
 *               bookingId:
 *                 type: string
 *                 description: Booking MongoDB ObjectId
 *                 example: "60d0fe4f5311236168a109cb"
 *     responses:
 *       200:
 *         description: Payment verified and booking confirmed
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 message:
 *                   type: string
 *                   example: "Payment verified and booking confirmed"
 *                 data:
 *                   type: object
 *                   properties:
 *                     booking:
 *                       $ref: '#/components/schemas/Booking'
 *                     paymentVerified:
 *                       type: boolean
 *                       example: true
 *       400:
 *         description: Payment verification failed
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: false
 *                 message:
 *                   type: string
 *                   example: "Payment verification failed"
 *       401:
 *         $ref: '#/components/responses/Unauthorized'
 *       404:
 *         description: Booking not found
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 */
router.post('/verify', requireAuth, verifyPayment);

/**
 * @swagger
 * /api/payment/details/{bookingId}:
 *   get:
 *     summary: Get payment and booking details
 *     tags: [Payments & Bookings]
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - in: path
 *         name: bookingId
 *         required: true
 *         schema:
 *           type: string
 *         description: Booking MongoDB ObjectId
 *         example: "60d0fe4f5311236168a109cb"
 *     responses:
 *       200:
 *         description: Payment details retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 data:
 *                   allOf:
 *                     - $ref: '#/components/schemas/Booking'
 *                     - type: object
 *                       properties:
 *                         trainer:
 *                           type: object
 *                           properties:
 *                             _id:
 *                               type: string
 *                             user:
 *                               $ref: '#/components/schemas/User'
 *                             specialization:
 *                               type: array
 *                               items:
 *                                 type: string
 *                             hourlyRate:
 *                               type: number
 *                         user:
 *                           $ref: '#/components/schemas/User'
 *       404:
 *         description: Booking not found
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 *       401:
 *         $ref: '#/components/responses/Unauthorized'
 *       403:
 *         description: Access denied - not your booking
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 */
router.get('/details/:bookingId', requireAuth, getPaymentDetails);

/**
 * @swagger
 * /api/payment/webhook:
 *   post:
 *     summary: Razorpay webhook handler
 *     tags: [Payments & Bookings]
 *     description: Handles webhook events from Razorpay for payment status updates
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               event:
 *                 type: string
 *                 description: Webhook event type
 *                 example: "payment.captured"
 *               payload:
 *                 type: object
 *                 description: Event payload from Razorpay
 *               account_id:
 *                 type: string
 *                 description: Razorpay account ID
 *               created_at:
 *                 type: number
 *                 description: Timestamp of webhook creation
 *     responses:
 *       200:
 *         description: Webhook processed successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 message:
 *                   type: string
 *                   example: "Webhook processed successfully"
 *       400:
 *         description: Invalid webhook signature
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: false
 *                 message:
 *                   type: string
 *                   example: "Invalid webhook signature"
 */
router.post('/webhook', webhookHandler);

export default router;