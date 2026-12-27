/**
 * @swagger
 * tags:
 *   name: Authentication
 *   description: User authentication and profile management
 */

import express from 'express';
import { getProfile, trackLogin, becomeTrainer } from '../controllers/authController.js';
// COMMENTED OUT IMPORTS - UNUSED BY FRONTEND
// import { updateProfile } from '../controllers/authController.js';
import { requireAuth } from '../middleware/auth.js';

const router = express.Router();

/**
 * @swagger
 * /api/auth/profile:
 *   get:
 *     summary: Get user profile
 *     tags: [Authentication]
 *     security:
 *       - BearerAuth: []
 *     responses:
 *       200:
 *         description: User profile retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 data:
 *                   $ref: '#/components/schemas/User'
 *       401:
 *         $ref: '#/components/responses/Unauthorized'
 *   put:
 *     summary: Update user profile
 *     tags: [Authentication]
 *     security:
 *       - BearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               firstName:
 *                 type: string
 *                 example: "John"
 *               lastName:
 *                 type: string
 *                 example: "Doe"
 *               email:
 *                 type: string
 *                 format: email
 *                 example: "john.doe@example.com"
 *     responses:
 *       200:
 *         description: Profile updated successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ApiResponse'
 *       400:
 *         $ref: '#/components/responses/BadRequest'
 *       401:
 *         $ref: '#/components/responses/Unauthorized'
 */
router.get('/profile', requireAuth, getProfile);
// COMMENTED OUT - UNUSED BY FRONTEND (uses /api/profile instead)
// router.put('/profile', requireAuth, updateProfile);

/**
 * @swagger
 * /api/auth/track-login:
 *   post:
 *     summary: Track user login activity
 *     tags: [Authentication]
 *     security:
 *       - BearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               loginTime:
 *                 type: string
 *                 format: date-time
 *                 example: "2024-01-01T10:00:00Z"
 *               deviceInfo:
 *                 type: object
 *                 properties:
 *                   userAgent:
 *                     type: string
 *                   platform:
 *                     type: string
 *     responses:
 *       200:
 *         description: Login tracked successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ApiResponse'
 *       401:
 *         $ref: '#/components/responses/Unauthorized'
 */
router.post('/track-login', requireAuth, trackLogin);

/**
 * @swagger
 * /api/auth/become-trainer:
 *   post:
 *     summary: Convert user account to trainer
 *     tags: [Authentication]
 *     security:
 *       - BearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               specialization:
 *                 type: array
 *                 items:
 *                   type: string
 *                 example: ["Weight Training", "Cardio"]
 *               experienceYears:
 *                 type: number
 *                 minimum: 0
 *                 example: 3
 *               hourlyRate:
 *                 type: number
 *                 minimum: 0
 *                 example: 1000
 *               bio:
 *                 type: string
 *                 example: "Certified fitness trainer with 3 years experience"
 *     responses:
 *       200:
 *         description: Successfully converted to trainer account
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
 *                   example: "Successfully converted to trainer account"
 *                 data:
 *                   type: object
 *                   properties:
 *                     user:
 *                       $ref: '#/components/schemas/User'
 *                     trainer:
 *                       $ref: '#/components/schemas/Trainer'
 *       400:
 *         $ref: '#/components/responses/BadRequest'
 *       401:
 *         $ref: '#/components/responses/Unauthorized'
 *       409:
 *         description: User is already a trainer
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
 *                   example: "User is already a trainer"
 */
router.post('/become-trainer', requireAuth, becomeTrainer);

export default router;