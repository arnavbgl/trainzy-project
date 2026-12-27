/**
 * @swagger
 * tags:
 *   name: AI Chat
 *   description: AI-powered chat system with Trenzy Trainer
 */

import express from 'express';
import {
  getUserAIChats,
  getAIChatById,
  createAIChat,
  sendAIMessage,
  deleteAIChat
} from '../controllers/aiChatController.js';
import { requireAuth } from '../middleware/auth.js';

const router = express.Router();

// Apply authentication to all AI chat routes
router.use(requireAuth);

/**
 * @swagger
 * /api/ai-chat:
 *   get:
 *     summary: Get user's AI chats
 *     tags: [AI Chat]
 *     security:
 *       - BearerAuth: []
 *     responses:
 *       200:
 *         description: AI chats retrieved successfully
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
 *                     $ref: '#/components/schemas/AIChat'
 *   post:
 *     summary: Create new AI chat
 *     tags: [AI Chat]
 *     security:
 *       - BearerAuth: []
 *     responses:
 *       200:
 *         description: AI chat created successfully
 *       404:
 *         description: User not found
 */
router.get('/', getUserAIChats);
router.post('/', createAIChat);

/**
 * @swagger
 * /api/ai-chat/{chatId}:
 *   get:
 *     summary: Get specific AI chat by ID
 *     tags: [AI Chat]
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - in: path
 *         name: chatId
 *         required: true
 *         schema:
 *           type: string
 *         description: AI Chat ID
 *     responses:
 *       200:
 *         description: AI chat retrieved successfully
 *       404:
 *         description: AI chat not found
 *   delete:
 *     summary: Archive AI chat
 *     tags: [AI Chat]
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - in: path
 *         name: chatId
 *         required: true
 *         schema:
 *           type: string
 *         description: AI Chat ID
 *     responses:
 *       200:
 *         description: AI chat archived successfully
 *       404:
 *         description: AI chat not found
 */
router.get('/:chatId', getAIChatById);
router.delete('/:chatId', deleteAIChat);

/**
 * @swagger
 * /api/ai-chat/{chatId}/message:
 *   post:
 *     summary: Send message to AI and get response
 *     tags: [AI Chat]
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - in: path
 *         name: chatId
 *         required: true
 *         schema:
 *           type: string
 *         description: AI Chat ID
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               message:
 *                 type: string
 *                 description: User message to AI
 *                 maxLength: 1000
 *     responses:
 *       200:
 *         description: Message sent and AI response generated
 *       400:
 *         description: Invalid message content
 *       404:
 *         description: AI chat not found
 */
router.post('/:chatId/message', sendAIMessage);

export default router; 