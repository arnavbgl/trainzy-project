import { io } from 'socket.io-client';

class SocketService {
  constructor() {
    this.socket = null;
    this.isConnected = false;
    this.eventListeners = new Map();
    this.reconnectAttempts = 0;
    this.maxReconnectAttempts = 5;
  }

  /**
   * Initialize socket connection
   */
  connect(token) {
    if (this.socket && this.isConnected) {
      return this.socket;
    }

    const serverURL = process.env.REACT_APP_API_URL || 'http://localhost:5001';
    
    this.socket = io(serverURL, {
      auth: {
        token
      },
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionAttempts: this.maxReconnectAttempts,
      reconnectionDelay: 1000,
      timeout: 20000
    });

    this.setupEventListeners();
    return this.socket;
  }

  /**
   * Setup basic socket event listeners
   */
  setupEventListeners() {
    if (!this.socket) return;

    this.socket.on('connect', () => {
      this.isConnected = true;
      this.reconnectAttempts = 0;
      this.emit('socket_connected', { socketId: this.socket.id });
    });

    this.socket.on('disconnect', (reason) => {
      this.isConnected = false;
      this.emit('socket_disconnected', { reason });
    });

    this.socket.on('connect_error', (error) => {
      console.error('Socket connection error:', error);
      this.reconnectAttempts++;
      this.emit('socket_error', { error, attempts: this.reconnectAttempts });
    });

    this.socket.on('reconnect', (attemptNumber) => {
      this.isConnected = true;
      this.emit('socket_reconnected', { attempts: attemptNumber });
    });

    this.socket.on('reconnect_failed', () => {
      console.error('Socket reconnection failed after', this.maxReconnectAttempts, 'attempts');
      this.emit('socket_reconnect_failed');
    });
  }

  /**
   * Join a chat room
   */
  joinChat(chatId) {
    if (!this.socket || !this.isConnected) {
      console.warn('Socket not connected, cannot join chat');
      return;
    }

    this.socket.emit('join_chat', { chatId });
  }

  /**
   * Leave a chat room
   */
  leaveChat(chatId) {
    if (!this.socket || !this.isConnected) {
      console.warn('Socket not connected, cannot leave chat');
      return;
    }

    this.socket.emit('leave_chat', { chatId });
  }

  /**
   * Send typing start indicator
   */
  startTyping(chatId) {
    if (!this.socket || !this.isConnected) return;
    this.socket.emit('typing_start', { chatId });
  }

  /**
   * Send typing stop indicator
   */
  stopTyping(chatId) {
    if (!this.socket || !this.isConnected) return;
    this.socket.emit('typing_stop', { chatId });
  }

  /**
   * Mark message as delivered
   */
  markMessageDelivered(chatId, messageId) {
    if (!this.socket || !this.isConnected) return;
    this.socket.emit('message_delivered', { chatId, messageId });
  }

  /**
   * Mark message as read
   */
  markMessageRead(chatId, messageId) {
    if (!this.socket || !this.isConnected) return;
    this.socket.emit('message_read', { chatId, messageId });
  }

  /**
   * Get online users in chat
   */
  getOnlineUsers(chatId) {
    if (!this.socket || !this.isConnected) return;
    this.socket.emit('get_online_users', { chatId });
  }

  /**
   * Listen for socket events
   */
  on(eventName, callback) {
    if (!this.eventListeners.has(eventName)) {
      this.eventListeners.set(eventName, []);
    }
    this.eventListeners.get(eventName).push(callback);

    // If socket exists, add listener immediately
    if (this.socket) {
      this.socket.on(eventName, callback);
    }
  }

  /**
   * Remove event listener
   */
  off(eventName, callback) {
    if (this.socket) {
      this.socket.off(eventName, callback);
    }

    const listeners = this.eventListeners.get(eventName);
    if (listeners) {
      const index = listeners.indexOf(callback);
      if (index > -1) {
        listeners.splice(index, 1);
      }
    }
  }

  /**
   * Emit custom events to internal listeners
   */
  emit(eventName, data) {
    const listeners = this.eventListeners.get(eventName);
    if (listeners) {
      listeners.forEach(callback => callback(data));
    }
  }

  /**
   * Disconnect socket
   */
  disconnect() {
    if (this.socket) {
      this.socket.disconnect();
      this.socket = null;
      this.isConnected = false;
    }
  }

  /**
   * Check if socket is connected
   */
  isSocketConnected() {
    return this.isConnected && this.socket && this.socket.connected;
  }

  /**
   * Get socket ID
   */
  getSocketId() {
    return this.socket ? this.socket.id : null;
  }
}

// Export singleton instance
const socketService = new SocketService();
export default socketService;