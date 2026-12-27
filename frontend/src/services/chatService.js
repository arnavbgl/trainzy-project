import ApiService from './api.js';

class ChatService {
  constructor() {
    this.baseURL = '/api/chat';
  }

  /**
   * Get chat summary for header badge
   */
  async getChatSummary() {
    try {
      const response = await ApiService.get(`${this.baseURL}/summary`);
      return response;
    } catch (error) {
      console.error('Error getting chat summary:', error);
      throw error;
    }
  }

  /**
   * Get user's chats
   */
  async getUserChats() {
    try {
      const response = await ApiService.get(this.baseURL);
      return response;
    } catch (error) {
      console.error('Error getting user chats:', error);
      throw error;
    }
  }

  /**
   * Get specific chat by ID
   */
  async getChatById(chatId) {
    try {
      const response = await ApiService.get(`${this.baseURL}/${chatId}`);
      return response;
    } catch (error) {
      console.error('Error getting chat:', error);
      throw error;
    }
  }

  /**
   * Create chat for a booking
   */
  async createChatForBooking(bookingId) {
    try {
      const response = await ApiService.post(this.baseURL, { bookingId });
      return response;
    } catch (error) {
      console.error('Error creating chat for booking:', error);
      throw error;
    }
  }

  /**
   * Get messages for a specific chat
   */
  async getChatMessages(chatId) {
    try {
      const response = await ApiService.get(`${this.baseURL}/${chatId}/messages`);
      return response;
    } catch (error) {
      console.error('Error getting chat messages:', error);
      throw error;
    }
  }

  /**
   * Send message to chat
   */
  async sendChatMessage(chatId, message, messageType = 'text') {
    try {
      const response = await ApiService.post(`${this.baseURL}/${chatId}/messages`, {
        message,
        message_type: messageType
      });
      return response;
    } catch (error) {
      console.error('Error sending chat message:', error);
      throw error;
    }
  }

  /**
   * Mark messages as read
   */
  async markMessagesAsRead(chatId) {
    try {
      const response = await ApiService.put(`${this.baseURL}/${chatId}/read`);
      return response;
    } catch (error) {
      console.error('Error marking messages as read:', error);
      throw error;
    }
  }

  /**
   * Update typing status
   */
  async updateTypingStatus(chatId, typing) {
    try {
      const response = await ApiService.post(`${this.baseURL}/${chatId}/typing`, { typing });
      return response;
    } catch (error) {
      console.error('Error updating typing status:', error);
      throw error;
    }
  }

  /**
   * Mark specific message as delivered
   */
  async markMessageAsDelivered(chatId, messageId) {
    try {
      const response = await ApiService.put(`${this.baseURL}/${chatId}/messages/${messageId}/delivered`);
      return response;
    } catch (error) {
      console.error('Error marking message as delivered:', error);
      throw error;
    }
  }

  /**
   * Mark specific message as read
   */
  async markMessageAsRead(chatId, messageId) {
    try {
      const response = await ApiService.put(`${this.baseURL}/${chatId}/messages/${messageId}/read`);
      return response;
    } catch (error) {
      console.error('Error marking message as read:', error);
      throw error;
    }
  }
}

export default new ChatService();