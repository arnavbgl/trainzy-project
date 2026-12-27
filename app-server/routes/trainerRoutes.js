/**
 * @swagger
 * tags:
 *   name: Trainers
 *   description: Trainer discovery and profile management
 */

import express from 'express';
import { 
  getNearbyTrainers, 
  getTrainerById,
  getTrainerReviews,
  getTrainerSelectedFeedback
} from '../controllers/trainerController.js';
// COMMENTED OUT IMPORTS - UNUSED BY FRONTEND
// import { createTrainerProfile, updateTrainerProfile } from '../controllers/trainerController.js';
import { requireAuth, optionalAuth } from '../middleware/auth.js';

const router = express.Router();

/**
 * @swagger
 * /api/trainers/nearby:
 *   get:
 *     summary: Get nearby trainers
 *     tags: [Trainers]
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - in: query
 *         name: latitude
 *         required: true
 *         schema:
 *           type: number
 *         description: User's latitude
 *         example: 28.6139
 *       - in: query
 *         name: longitude
 *         required: true
 *         schema:
 *           type: number
 *         description: User's longitude
 *         example: 77.2090
 *       - in: query
 *         name: radius
 *         schema:
 *           type: number
 *           default: 10
 *         description: Search radius in kilometers
 *       - in: query
 *         name: specialization
 *         schema:
 *           type: string
 *         description: Filter by specialization
 *       - in: query
 *         name: minRate
 *         schema:
 *           type: number
 *         description: Minimum hourly rate
 *       - in: query
 *         name: maxRate
 *         schema:
 *           type: number
 *         description: Maximum hourly rate
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           default: 1
 *         description: Page number
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 5
 *         description: Number of trainers per page
 *       - in: query
 *         name: filters
 *         schema:
 *           type: string
 *         description: JSON string of active filters from frontend
 *       - in: query
 *         name: serviceType
 *         schema:
 *           type: string
 *         description: Filter by service type (online, personal, group)
 *     responses:
 *       200:
 *         description: Nearby trainers retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 data:
 *                   type: array
 *                   items:
 *                     allOf:
 *                       - $ref: '#/components/schemas/Trainer'
 *                       - type: object
 *                         properties:
 *                           distance:
 *                             type: number
 *                             description: Distance from user in kilometers
 *                           user:
 *                             $ref: '#/components/schemas/User'
 *                 pagination:
 *                   type: object
 *                   properties:
 *                     currentPage:
 *                       type: integer
 *                       description: Current page number
 *                     totalPages:
 *                       type: integer
 *                       description: Total number of pages
 *                     totalCount:
 *                       type: integer
 *                       description: Total number of trainers
 *                     hasNextPage:
 *                       type: boolean
 *                       description: Whether there is a next page
 *                     hasPrevPage:
 *                       type: boolean
 *                       description: Whether there is a previous page
 *                     limit:
 *                       type: integer
 *                       description: Number of items per page
 *       400:
 *         $ref: '#/components/responses/BadRequest'
 *       401:
 *         $ref: '#/components/responses/Unauthorized'
 */
router.get('/trainers/nearby', optionalAuth, getNearbyTrainers);

/**
 * @swagger
 * /api/trainers/{id}:
 *   get:
 *     summary: Get trainer by ID
 *     tags: [Trainers]
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Trainer ID (MongoDB ObjectId)
 *     responses:
 *       200:
 *         description: Trainer retrieved successfully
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
 *                     - $ref: '#/components/schemas/Trainer'
 *                     - type: object
 *                       properties:
 *                         user:
 *                           $ref: '#/components/schemas/User'
 *                         reviews:
 *                           type: array
 *                           items:
 *                             $ref: '#/components/schemas/Booking'
 *       404:
 *         $ref: '#/components/responses/NotFound'
 *       401:
 *         $ref: '#/components/responses/Unauthorized'
 *   put:
 *     summary: Update trainer profile
 *     tags: [Trainers]
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Trainer ID (MongoDB ObjectId)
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
 *               experienceYears:
 *                 type: number
 *                 minimum: 0
 *               hourlyRate:
 *                 type: number
 *                 minimum: 0
 *               bio:
 *                 type: string
 *                 maxLength: 1000
 *               certifications:
 *                 type: array
 *                 items:
 *                   type: string
 *               availability:
 *                 type: object
 *               location:
 *                 type: object
 *                 properties:
 *                   type:
 *                     type: string
 *                     enum: [Point]
 *                   coordinates:
 *                     type: array
 *                     items:
 *                       type: number
 *                     description: '[longitude, latitude]'
 *     responses:
 *       200:
 *         description: Trainer profile updated successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ApiResponse'
 *       404:
 *         $ref: '#/components/responses/NotFound'
 *       401:
 *         $ref: '#/components/responses/Unauthorized'
 *       403:
 *         $ref: '#/components/responses/Forbidden'
 */
router.get('/trainers/:id', optionalAuth, getTrainerById);
// COMMENTED OUT - UNUSED BY FRONTEND
// router.put('/trainers/:id', requireAuth, updateTrainerProfile);

/**
 * @swagger
 * /api/trainers:
 *   post:
 *     summary: Create trainer profile
 *     tags: [Trainers]
 *     security:
 *       - BearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - specialization
 *               - experienceYears
 *               - hourlyRate
 *               - bio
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
 *                 example: 1500
 *               bio:
 *                 type: string
 *                 maxLength: 1000
 *                 example: "Certified fitness trainer with expertise in weight training"
 *               certifications:
 *                 type: array
 *                 items:
 *                   type: string
 *                 example: ["ACE Personal Trainer"]
 *               location:
 *                 type: object
 *                 properties:
 *                   type:
 *                     type: string
 *                     enum: [Point]
 *                     default: Point
 *                   coordinates:
 *                     type: array
 *                     items:
 *                       type: number
 *                     example: [77.2090, 28.6139]
 *                     description: '[longitude, latitude]'
 *     responses:
 *       201:
 *         description: Trainer profile created successfully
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
 *                   example: "Trainer profile created successfully"
 *                 data:
 *                   $ref: '#/components/schemas/Trainer'
 *       400:
 *         $ref: '#/components/responses/BadRequest'
 *       401:
 *         $ref: '#/components/responses/Unauthorized'
 *       409:
 *         description: Trainer profile already exists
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
 *                   example: "Trainer profile already exists"
 */
// COMMENTED OUT - UNUSED BY FRONTEND
// router.post('/trainers', requireAuth, createTrainerProfile);

/**
 * @swagger
 * /api/trainers/{id}/reviews:
 *   get:
 *     summary: Get trainer reviews/testimonials
 *     tags: [Trainers]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Trainer ID
 *     responses:
 *       200:
 *         description: Reviews retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 data:
 *                   type: array
 *                   items:
 *                     type: object
 *                     properties:
 *                       id:
 *                         type: string
 *                       name:
 *                         type: string
 *                       text:
 *                         type: string
 *                       rating:
 *                         type: number
 *                       avatar:
 *                         type: string
 *                       date:
 *                         type: string
 *                         format: date-time
 *                 total:
 *                   type: number
 *       404:
 *         description: Trainer not found
 *       500:
 *         description: Internal server error
 */
router.get('/trainers/:id/reviews', optionalAuth, getTrainerReviews);

// Get trainer's selected feedback for profile display
router.get('/trainers/:id/selected-feedback', optionalAuth, getTrainerSelectedFeedback);

export default router;