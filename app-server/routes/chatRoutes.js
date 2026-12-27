/**
 * @swagger
 * tags:
 *   name: Chat
 *   description: Real-time chat system for users and trainers
 */

import express from 'express';
import {
  getUserChats,
  getChatById,
  getChatMessages,
  sendMessage,
  markMessagesAsRead,
  markMessageAsDelivered,
  markMessageAsRead,
  getChatSummary,
  createChatForBooking,
  handleTyping
} from '../controllers/chatController.js';
import { requireAuth } from '../middleware/auth.js';

const router = express.Router();

// Apply authentication to all chat routes
router.use(requireAuth);

/**
 * @swagger
 * /api/chat/summary:
 *   get:
 *     summary: Get chat summary for header badge
 *     tags: [Chat]
 *     security:
 *       - BearerAuth: []
 *     responses:
 *       200:
 *         description: Chat summary retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 data:
 *                   type: object
 *                   properties:
 *                     active_chats:
 *                       type: number
 *                     total_unread:
 *                       type: number
 *                     has_active_chats:
 *                       type: boolean
 */
router.get('/summary', getChatSummary);

/**
 * @swagger
 * /api/chat:
 *   get:
 *     summary: Get user's active chats
 *     tags: [Chat]
 *     security:
 *       - BearerAuth: []
 *     responses:
 *       200:
 *         description: Chats retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 data:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/Chat'
 *   post:
 *     summary: Create chat for a booking
 *     tags: [Chat]
 *     security:
 *       - BearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               bookingId:
 *                 type: string
 *                 description: ID of the booking to create chat for
 *     responses:
 *       200:
 *         description: Chat created successfully
 *       404:
 *         description: Booking not found
 */
router.get('/', getUserChats);
router.post('/', createChatForBooking);

/**
 * @swagger
 * /api/chat/{chatId}:
 *   get:
 *     summary: Get specific chat by ID
 *     tags: [Chat]
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - in: path
 *         name: chatId
 *         required: true
 *         schema:
 *           type: string
 *         description: Chat ID
 *     responses:
 *       200:
 *         description: Chat retrieved successfully
 *       404:
 *         description: Chat not found
 *       403:
 *         description: Chat has expired
 */
router.get('/:chatId', getChatById);

/**
 * @swagger
 * /api/chat/{chatId}/messages:
 *   get:
 *     summary: Get messages for a specific chat
 *     tags: [Chat]
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - in: path
 *         name: chatId
 *         required: true
 *         schema:
 *           type: string
 *         description: Chat ID
 *     responses:
 *       200:
 *         description: Messages retrieved successfully
 *       404:
 *         description: Chat not found
 *       403:
 *         description: Chat has expired
 */
router.get('/:chatId/messages', getChatMessages);

/**
 * @swagger
 * /api/chat/{chatId}/messages:
 *   post:
 *     summary: Send a message in chat
 *     tags: [Chat]
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - in: path
 *         name: chatId
 *         required: true
 *         schema:
 *           type: string
 *         description: Chat ID
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               message:
 *                 type: string
 *                 description: Message content
 *                 maxLength: 1000
 *               message_type:
 *                 type: string
 *                 enum: [text, image, file]
 *                 default: text
 *     responses:
 *       200:
 *         description: Message sent successfully
 *       400:
 *         description: Invalid message content
 *       403:
 *         description: Chat has expired
 *       404:
 *         description: Chat not found
 */
router.post('/:chatId/messages', sendMessage);

/**
 * @swagger
 * /api/chat/{chatId}/read:
 *   put:
 *     summary: Mark messages as read
 *     tags: [Chat]
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - in: path
 *         name: chatId
 *         required: true
 *         schema:
 *           type: string
 *         description: Chat ID
 *     responses:
 *       200:
 *         description: Messages marked as read
 *       404:
 *         description: Chat not found
 */
router.put('/:chatId/read', markMessagesAsRead);

/**
 * @swagger
 * /api/chat/{chatId}/typing:
 *   post:
 *     summary: Update typing status
 *     tags: [Chat]
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - in: path
 *         name: chatId
 *         required: true
 *         schema:
 *           type: string
 *         description: Chat ID
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               typing:
 *                 type: boolean
 *                 description: Whether user is typing
 *     responses:
 *       200:
 *         description: Typing status updated
 *       404:
 *         description: Chat not found
 */
router.post('/:chatId/typing', handleTyping);

/**
 * @swagger
 * /api/chat/{chatId}/messages/{messageId}/delivered:
 *   put:
 *     summary: Mark a specific message as delivered
 *     tags: [Chat]
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - in: path
 *         name: chatId
 *         required: true
 *         schema:
 *           type: string
 *         description: Chat ID
 *       - in: path
 *         name: messageId
 *         required: true
 *         schema:
 *           type: string
 *         description: Message ID
 *     responses:
 *       200:
 *         description: Message marked as delivered
 *       400:
 *         description: Message not found or already delivered
 *       404:
 *         description: Chat not found
 */
router.put('/:chatId/messages/:messageId/delivered', markMessageAsDelivered);

/**
 * @swagger
 * /api/chat/{chatId}/messages/{messageId}/read:
 *   put:
 *     summary: Mark a specific message as read
 *     tags: [Chat]
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - in: path
 *         name: chatId
 *         required: true
 *         schema:
 *           type: string
 *         description: Chat ID
 *       - in: path
 *         name: messageId
 *         required: true
 *         schema:
 *           type: string
 *         description: Message ID
 *     responses:
 *       200:
 *         description: Message marked as read
 *       400:
 *         description: Message not found or already read
 *       404:
 *         description: Chat not found
 */
router.put('/:chatId/messages/:messageId/read', markMessageAsRead);



export default router;