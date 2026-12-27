import express from 'express';
import { uploadImage, getUploadUrl, saveUserImage, uploadMiddleware } from '../controllers/uploadController.js';
// COMMENTED OUT IMPORTS - UNUSED BY FRONTEND
// import { deleteImage, getUploadInfo, configureCORS } from '../controllers/uploadController.js';
import { requireAuth } from '../middleware/auth.js';

const router = express.Router();

/**
 * @swagger
 * /api/upload-image:
 *   post:
 *     summary: Upload an image to S3
 *     tags: [Upload]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             properties:
 *               image:
 *                 type: string
 *                 format: binary
 *                 description: Image file to upload
 *               fieldName:
 *                 type: string
 *                 description: Field name for organizing uploads
 *     responses:
 *       200:
 *         description: Image uploaded successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 url:
 *                   type: string
 *                   description: Public URL of uploaded image
 *                 key:
 *                   type: string
 *                   description: S3 key for the uploaded image
 *                 message:
 *                   type: string
 *       400:
 *         description: Bad request (no file, wrong type, too large)
 *       401:
 *         description: Unauthorized
 *       500:
 *         description: Server error
 */
// S3 Direct Upload Routes
/**
 * @swagger
 * /api/upload-url:
 *   get:
 *     summary: Get S3 signed URL for direct upload
 *     tags: [Upload]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: fileType
 *         required: true
 *         schema:
 *           type: string
 *         description: MIME type of the file (e.g., image/jpeg)
 *       - in: query
 *         name: fieldName
 *         schema:
 *           type: string
 *         description: Field name for organizing uploads
 *     responses:
 *       200:
 *         description: Signed URL generated successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 uploadUrl:
 *                   type: string
 *                   description: S3 signed URL for direct upload
 *                 fileUrl:
 *                   type: string
 *                   description: Final public URL of the file
 *                 key:
 *                   type: string
 *                   description: S3 key for the file
 *       400:
 *         description: Bad request
 *       401:
 *         description: Unauthorized
 */
router.get('/upload-url', requireAuth, getUploadUrl);

/**
 * @swagger
 * /api/save-user-image:
 *   post:
 *     summary: Save uploaded image URL to user profile
 *     tags: [Upload]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               imageUrl:
 *                 type: string
 *                 description: Public URL of uploaded image
 *               fieldName:
 *                 type: string
 *                 description: Field name for the image
 *     responses:
 *       200:
 *         description: Image URL saved successfully
 *       400:
 *         description: Bad request
 *       401:
 *         description: Unauthorized
 */
router.post('/save-user-image', requireAuth, saveUserImage);

// Legacy upload route (keep for backward compatibility)
router.post('/upload-image', requireAuth, uploadMiddleware, uploadImage);

/**
 * @swagger
 * /api/delete-image:
 *   delete:
 *     summary: Delete an image from S3
 *     tags: [Upload]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               key:
 *                 type: string
 *                 description: S3 key of the image to delete
 *     responses:
 *       200:
 *         description: Image deleted successfully
 *       400:
 *         description: Bad request (missing key)
 *       401:
 *         description: Unauthorized
 *       500:
 *         description: Server error
 */
// COMMENTED OUT - UNUSED BY FRONTEND
// router.delete('/delete-image', requireAuth, deleteImage);

/**
 * @swagger
 * /api/upload-info:
 *   get:
 *     summary: Get upload service information
 *     tags: [Upload]
 *     responses:
 *       200:
 *         description: Upload service information
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 bucket:
 *                   type: string
 *                 region:
 *                   type: string
 *                 maxFileSize:
 *                   type: string
 *                 allowedTypes:
 *                   type: array
 *                   items:
 *                     type: string
 *                 message:
 *                   type: string
 *       500:
 *         description: Service not configured properly
 */
// COMMENTED OUT - UNUSED BY FRONTEND
// router.get('/upload-info', getUploadInfo);

/**
 * @swagger
 * /api/configure-cors:
 *   post:
 *     summary: Configure S3 bucket CORS settings
 *     tags: [Upload]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: CORS configured successfully
 *       500:
 *         description: Configuration failed
 */
// COMMENTED OUT - UNUSED BY FRONTEND
// router.post('/configure-cors', requireAuth, configureCORS);

export default router;