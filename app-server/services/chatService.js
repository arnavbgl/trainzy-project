import Chat from '../models/Chat.js';
import Booking from '../models/Booking.js';
import cron from 'node-cron';

/**
 * Chat utility service
 */
class ChatService {
  constructor() {
    this.initializeCronJobs();
  }

  /**
   * Initialize cron jobs for chat maintenance
   */
  initializeCronJobs() {
    // Run daily at 2 AM to clean up old archived chats (optional)
    cron.schedule('0 2 * * *', async () => {
      try {
        await this.cleanupOldArchivedChats();
      } catch (error) {
        console.error('Error in chat cleanup cron job:', error);
      }
    });
  }

  /**
   * Create chat automatically when booking is confirmed
   */
  async createChatForBooking(booking) {
    try {
      // Check if chat already exists
      const existingChat = await Chat.findOne({ session_id: booking._id });
      if (existingChat) {
        return existingChat;
      }

      const participants = [
        { user_id: booking.user, role: 'user' },
        { user_id: booking.trainer, role: 'trainer' }
      ];

      const chat = await Chat.createChatForBooking(booking, participants);
      console.log(`Chat created for booking ${booking._id}: ${chat.chat_id}`);
      
      return chat;
    } catch (error) {
      console.error('Error creating chat for booking:', error);
      throw error;
    }
  }



  /**
   * Clean up very old archived chats (optional - for storage management)
   */
  async cleanupOldArchivedChats(daysOld = 90) {
    try {
      const cutoffDate = new Date();
      cutoffDate.setDate(cutoffDate.getDate() - daysOld);

      // Note: You might want to move to a separate archive collection instead of deleting
      const result = await Chat.deleteMany({
        status: 'expired',
        expiry_time: { $lte: cutoffDate }
      });

      if (result.deletedCount > 0) {
        console.log(`Cleaned up ${result.deletedCount} old archived chats`);
      }

      return result.deletedCount;
    } catch (error) {
      console.error('Error cleaning up old archived chats:', error);
      throw error;
    }
  }

  /**
   * Get chat statistics
   */
  async getChatStats() {
    try {
      const stats = await Chat.aggregate([
        {
          $group: {
            _id: '$status',
            count: { $sum: 1 },
            totalMessages: { $sum: '$total_messages' }
          }
        }
      ]);

      const result = {
        active: 0,
        expired: 0,
        archived: 0,
        totalMessages: 0
      };

      stats.forEach(stat => {
        result[stat._id] = stat.count;
        result.totalMessages += stat.totalMessages;
      });

      return result;
    } catch (error) {
      console.error('Error getting chat stats:', error);
      throw error;
    }
  }

  /**
   * Find or create chat for existing booking
   */
  async findOrCreateChatForBooking(bookingId) {
    try {
      const booking = await Booking.findById(bookingId)
        .populate('user', 'firstName lastName email role')
        .populate('trainer', 'firstName lastName email role');

      if (!booking) {
        throw new Error('Booking not found');
      }

      let chat = await Chat.findOne({ session_id: bookingId });
      
      if (!chat) {
        chat = await this.createChatForBooking(booking);
      }

      return chat;
    } catch (error) {
      console.error('Error finding or creating chat for booking:', error);
      throw error;
    }
  }

  /**
   * Get user's chat summary for badge
   */
  async getUserChatSummary(userId, userRole) {
    try {
      const chats = await Chat.find({
        'participants.user_id': userId,
        status: 'active',
        expiry_time: { $gt: new Date() }
      });

      let totalUnread = 0;
      chats.forEach(chat => {
        if (userRole === 'user') {
          totalUnread += chat.unread_count.user || 0;
        } else {
          totalUnread += chat.unread_count.trainer || 0;
        }
      });

      return {
        activeChats: chats.length,
        totalUnread,
        hasActiveChats: chats.length > 0
      };
    } catch (error) {
      console.error('Error getting user chat summary:', error);
      throw error;
    }
  }

  /**
   * Mark all user's messages as read in a chat
   */
  async markAllMessagesAsRead(chatId, userId) {
    try {
      const chat = await Chat.findOne({
        chat_id: chatId,
        'participants.user_id': userId
      });

      if (!chat) {
        throw new Error('Chat not found or access denied');
      }

      const updatedCount = await chat.markMessagesAsRead(userId);
      return updatedCount;
    } catch (error) {
      console.error('Error marking messages as read:', error);
      throw error;
    }
  }

  /**
   * Validate chat access for user
   */
  async validateChatAccess(chatId, userId) {
    try {
      const chat = await Chat.findOne({
        chat_id: chatId,
        'participants.user_id': userId
      });

      if (!chat) {
        return { hasAccess: false, reason: 'Chat not found or access denied' };
      }

      if (!chat.isActive) {
        return { hasAccess: false, reason: 'Chat has expired' };
      }

      return { hasAccess: true, chat };
    } catch (error) {
      console.error('Error validating chat access:', error);
      throw error;
    }
  }
}

// Export singleton instance
const chatService = new ChatService();
export default chatService;