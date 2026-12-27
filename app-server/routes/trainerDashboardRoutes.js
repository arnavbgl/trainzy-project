/**
 * @swagger
 * tags:
 *   name: Trainer Dashboard
 *   description: Trainer dashboard management endpoints
 */

import express from 'express';
import { 
  getDashboardData, 
  getUpcomingSessions, 
  getSessionHistory,
  updateBasicDetails,
  updateTrainerProfile,
  updateTrainerSchedule,
  getKYCDetails,
  updateKYCDetails,
  getTrainerProfileData,
  getTrainerClients,
  getTrainerEarnings,
  updatePortfolio,
  updateFeedbackSelection,
  updateTrainerPaymentStatus,
  updateTrainerAvailabilitySettings,
  getTrainerAvailabilitySettings
} from '../controllers/trainerDashboardController.js';
import { requireAuth } from '../middleware/auth.js';

const router = express.Router();

// All routes require authentication
router.use(requireAuth);

/**
 * @swagger
 * /api/trainer/dashboard:
 *   get:
 *     summary: Get trainer dashboard data
 *     tags: [Trainer Dashboard]
 *     security:
 *       - BearerAuth: []
 *     responses:
 *       200:
 *         description: Dashboard data retrieved successfully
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
 *                     metrics:
 *                       type: object
 *                       properties:
 *                         totalSessions:
 *                           type: number
 *                         activeClients:
 *                           type: number
 *                         upcomingSessions:
 *                           type: number
 *                         averageRating:
 *                           type: string
 *                         totalRatings:
 *                           type: number
 *                     recentReviews:
 *                       type: array
 *                       items:
 *                         $ref: '#/components/schemas/Booking'
 *                     weeklyActivity:
 *                       type: array
 *                       items:
 *                         type: object
 *       401:
 *         $ref: '#/components/responses/Unauthorized'
 *       403:
 *         $ref: '#/components/responses/Forbidden'
 */
router.get('/dashboard', getDashboardData);

/**
 * @swagger
 * /api/trainer/sessions/upcoming:
 *   get:
 *     summary: Get trainer's upcoming sessions
 *     tags: [Trainer Dashboard]
 *     security:
 *       - BearerAuth: []
 *     responses:
 *       200:
 *         description: Upcoming sessions retrieved successfully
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
 *                     $ref: '#/components/schemas/Booking'
 *       401:
 *         $ref: '#/components/responses/Unauthorized'
 */
router.get('/sessions/upcoming', getUpcomingSessions);

/**
 * @swagger
 * /api/trainer/sessions/history:
 *   get:
 *     summary: Get trainer's session history
 *     tags: [Trainer Dashboard]
 *     security:
 *       - BearerAuth: []
 *     parameters:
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
 *           default: 10
 *         description: Number of sessions per page
 *       - in: query
 *         name: status
 *         schema:
 *           type: string
 *           enum: [pending, confirmed, completed, cancelled]
 *         description: Filter by session status
 *     responses:
 *       200:
 *         description: Session history retrieved successfully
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
 *                     sessions:
 *                       type: array
 *                       items:
 *                         $ref: '#/components/schemas/Booking'
 *                     pagination:
 *                       type: object
 *                       properties:
 *                         page:
 *                           type: integer
 *                         limit:
 *                           type: integer
 *                         total:
 *                           type: integer
 *                         pages:
 *                           type: integer
 */
router.get('/sessions/history', getSessionHistory);

/**
 * @swagger
 * /api/trainer/basic-details:
 *   put:
 *     summary: Update trainer basic details
 *     tags: [Trainer Dashboard]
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
 *               phone:
 *                 type: string
 *                 example: "+91 9876543210"
 *     responses:
 *       200:
 *         description: Basic details updated successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ApiResponse'
 *       400:
 *         $ref: '#/components/responses/BadRequest'
 *       401:
 *         $ref: '#/components/responses/Unauthorized'
 */
router.put('/basic-details', updateBasicDetails);

/**
 * @swagger
 * /api/trainer/profile-data:
 *   get:
 *     summary: Get trainer profile data
 *     tags: [Trainer Dashboard]
 *     security:
 *       - BearerAuth: []
 *     responses:
 *       200:
 *         description: Trainer profile data retrieved successfully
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
 *                     user:
 *                       $ref: '#/components/schemas/User'
 *                     trainer:
 *                       $ref: '#/components/schemas/Trainer'
 *                     kyc:
 *                       $ref: '#/components/schemas/TrainerKYC'
 *                     kycStatus:
 *                       type: object
 */
router.get('/profile-data', getTrainerProfileData);

/**
 * @swagger
 * /api/trainer/profile:
 *   put:
 *     summary: Update trainer profile
 *     tags: [Trainer Dashboard]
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
 *                 example: ["Weight Training", "Yoga & Pilates"]
 *               certifications:
 *                 type: array
 *                 items:
 *                   type: string
 *                 example: ["ACE Personal Trainer", "NASM-CPT"]
 *               experienceYears:
 *                 type: number
 *                 minimum: 0
 *                 example: 5
 *               hourlyRate:
 *                 type: number
 *                 minimum: 0
 *                 example: 1500
 *               bio:
 *                 type: string
 *                 maxLength: 1000
 *                 example: "Experienced fitness trainer with 5 years of expertise"
 *     responses:
 *       200:
 *         description: Trainer profile updated successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 data:
 *                   $ref: '#/components/schemas/Trainer'
 *                 message:
 *                   type: string
 *                   example: "Trainer profile updated successfully"
 *       400:
 *         $ref: '#/components/responses/BadRequest'
 *       401:
 *         $ref: '#/components/responses/Unauthorized'
 */
router.put('/profile', updateTrainerProfile);

/**
 * @swagger
 * /api/trainer/schedule:
 *   put:
 *     summary: Update trainer schedule/availability
 *     tags: [Trainer Dashboard]
 *     security:
 *       - BearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               availability:
 *                 type: object
 *                 description: Weekly availability schedule
 *               serviceAreas:
 *                 type: array
 *                 items:
 *                   type: string
 *               maxStudentsPerSession:
 *                 type: number
 *                 minimum: 1
 *               equipmentProvided:
 *                 type: array
 *                 items:
 *                   type: string
 *     responses:
 *       200:
 *         description: Schedule updated successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ApiResponse'
 */
router.put('/schedule', updateTrainerSchedule);

/**
 * @swagger
 * /api/trainer/kyc:
 *   get:
 *     summary: Get trainer KYC details
 *     tags: [Trainer Dashboard]
 *     security:
 *       - BearerAuth: []
 *     responses:
 *       200:
 *         description: KYC details retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 data:
 *                   $ref: '#/components/schemas/TrainerKYC'
 *   put:
 *     summary: Update trainer KYC details
 *     tags: [Trainer Dashboard]
 *     security:
 *       - BearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               aadhaarNumber:
 *                 type: string
 *                 example: "123456789012"
 *               aadhaarName:
 *                 type: string
 *                 example: "John Doe"
 *               panNumber:
 *                 type: string
 *                 example: "ABCDE1234F"
 *               panName:
 *                 type: string
 *                 example: "John Doe"
 *               upiId:
 *                 type: string
 *                 example: "john@paytm"
 *               bankAccountName:
 *                 type: string
 *                 example: "John Doe"
 *               bankAccountNumber:
 *                 type: string
 *                 example: "1234567890"
 *               bankIFSC:
 *                 type: string
 *                 example: "SBIN0001234"
 *               bankName:
 *                 type: string
 *                 example: "State Bank of India"
 *               bankBranch:
 *                 type: string
 *                 example: "Main Branch"
 *     responses:
 *       200:
 *         description: KYC details updated successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ApiResponse'
 */
router.get('/kyc', getKYCDetails);
router.put('/kyc', updateKYCDetails);

/**
 * @swagger
 * /api/trainer/portfolio:
 *   put:
 *     summary: Update trainer portfolio
 *     tags: [Trainer Dashboard]
 *     security:
 *       - BearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               name:
 *                 type: string
 *                 example: "John Doe"
 *               title:
 *                 type: string
 *                 example: "Certified Personal Trainer"
 *               heroHeadlineLine1:
 *                 type: string
 *                 example: "We Train To Live"
 *               heroHeadlineLine2:
 *                 type: string
 *                 example: "A Healthy Life"
 *               heroDescription:
 *                 type: string
 *                 example: "Meet John Doe, your dedicated fitness coach..."
 *               bio:
 *                 type: string
 *                 example: "Passionate fitness trainer with over 5 years..."
 *               location:
 *                 type: string
 *                 example: "Mumbai, Maharashtra"
 *               experience:
 *                 type: string
 *                 example: "5+ years"
 *               happyClients:
 *                 type: string
 *                 example: "150+"
 *               specializations:
 *                 type: array
 *                 items:
 *                   type: string
 *                 example: ["Weight Training", "Functional Training"]
 *               certifications:
 *                 type: array
 *                 items:
 *                   type: string
 *                 example: ["ACE Personal Trainer", "NASM-CPT"]
 *               achievements:
 *                 type: array
 *                 items:
 *                   type: string
 *                 example: ["Top Rated Trainer 2023", "100+ Happy Clients"]
 *               heroImage1:
 *                 type: string
 *                 example: "https://example.com/image1.jpg"
 *               heroImage2:
 *                 type: string
 *                 example: "https://example.com/image2.jpg"
 *               profileImage:
 *                 type: string
 *                 example: "https://example.com/profile.jpg"
 *               listingImage:
 *                 type: string
 *                 example: "https://example.com/listing.jpg"
 *               services:
 *                 type: object
 *                 example: { "personal": { "enabled": true, "price": "1500" } }
 *               phone:
 *                 type: string
 *                 example: "+91 9876543210"
 *               email:
 *                 type: string
 *                 example: "john@example.com"
 *               website:
 *                 type: string
 *                 example: "https://johndoe.com"
 *               instagram:
 *                 type: string
 *                 example: "@johnfitness"
 *               youtube:
 *                 type: string
 *                 example: "https://youtube.com/c/JohnFitness"
 *               availableTimes:
 *                 type: array
 *                 items:
 *                   type: string
 *                 example: ["Morning (6 AM - 10 AM)", "Evening (5 PM - 8 PM)"]
 *               sessionTypes:
 *                 type: array
 *                 items:
 *                   type: string
 *                 example: ["One-on-One Training", "Group Sessions"]
 *               gymInfo:
 *                 type: object
 *                 properties:
 *                   name:
 *                     type: string
 *                   address:
 *                     type: string
 *                   coordinates:
 *                     type: object
 *                     properties:
 *                       lat:
 *                         type: string
 *                       lng:
 *                         type: string
 *                   membershipRequired:
 *                     type: boolean
 *                   membershipDetails:
 *                     type: string
 *     responses:
 *       200:
 *         description: Portfolio updated successfully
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
 *                     trainerId:
 *                       type: string
 *                     portfolioStatus:
 *                       type: string
 *                       example: "pending_review"
 *                     updatedAt:
 *                       type: string
 *                       format: date-time
 *                 message:
 *                   type: string
 *                   example: "Portfolio updated successfully! Changes will be reviewed by admin."
 *       401:
 *         $ref: '#/components/responses/Unauthorized'
 *       500:
 *         description: Internal server error
 */
router.put('/portfolio', updatePortfolio);

/**
 * @swagger
 * /api/trainer/clients:
 *   get:
 *     summary: Get trainer's clients
 *     tags: [Trainer Dashboard]
 *     security:
 *       - BearerAuth: []
 *     responses:
 *       200:
 *         description: Clients data retrieved successfully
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
 *                       _id:
 *                         type: string
 *                       name:
 *                         type: string
 *                       email:
 *                         type: string
 *                       phone:
 *                         type: string
 *                       joinDate:
 *                         type: string
 *                         format: date-time
 *                       totalSessions:
 *                         type: number
 *                       completedSessions:
 *                         type: number
 *                       lastSession:
 *                         type: string
 *                         format: date-time
 *                       totalSpent:
 *                         type: number
 *                       averageRating:
 *                         type: number
 *                       status:
 *                         type: string
 *                         enum: [active, inactive]
 */
router.get('/clients', getTrainerClients);

/**
 * @swagger
 * /api/trainer/earnings:
 *   get:
 *     summary: Get trainer's earnings data
 *     tags: [Trainer Dashboard]
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - in: query
 *         name: period
 *         schema:
 *           type: string
 *           enum: [thisMonth, lastMonth]
 *           default: thisMonth
 *         description: Period for earnings calculation
 *     responses:
 *       200:
 *         description: Earnings data retrieved successfully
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
 *                     period:
 *                       type: string
 *                     earnings:
 *                       type: object
 *                       properties:
 *                         total:
 *                           type: number
 *                         sessions:
 *                           type: number
 *                         avgPerSession:
 *                           type: number
 *                         pending:
 *                           type: number
 *                         paid:
 *                           type: number
 *                     recentTransactions:
 *                       type: array
 *                       items:
 *                         type: object
 *                         properties:
 *                           id:
 *                             type: string
 *                           client:
 *                             type: string
 *                           service:
 *                             type: string
 *                           amount:
 *                             type: number
 *                           date:
 *                             type: string
 *                           status:
 *                             type: string
 */
router.get('/earnings', getTrainerEarnings);

// Update feedback selection for profile display
router.put('/feedback-selection', updateFeedbackSelection);

// Update trainer payment status (admin only)
router.put('/payment-status', updateTrainerPaymentStatus);

// Get trainer availability settings
router.get('/availability-settings', getTrainerAvailabilitySettings);

// Update trainer availability settings (blocked days, working days, blocked dates)
router.put('/availability-settings', updateTrainerAvailabilitySettings);

export default router;