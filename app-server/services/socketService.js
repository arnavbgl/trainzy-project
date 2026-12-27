import { clerkClient } from '@clerk/clerk-sdk-node';
import Chat from '../models/Chat.js';
import User from '../models/User.js';

// Store active socket connections
const activeConnections = new Map();

/**
 * Initialize Socket.IO server
 */
export const initializeSocket = (io) => {
  // Authentication middleware for Socket.IO
  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth.token;
      
      if (!token) {
        return next(new Error('Authentication token required'));
      }
      
      // Verify Clerk JWT token
      const sessionToken = await clerkClient.verifyToken(token);
      
      if (!sessionToken) {
        return next(new Error('Invalid token'));
      }
      
      // Get user details from Clerk
      const clerkUser = await clerkClient.users.getUser(sessionToken.sub);
      
      // Find or create user in our database
      let user = await User.findOne({ clerkId: clerkUser.id });
      if (!user) {
        // Create user if doesn't exist
        user = new User({
          clerkId: clerkUser.id,
          email: clerkUser.emailAddresses[0]?.emailAddress,
          firstName: clerkUser.firstName,
          lastName: clerkUser.lastName,
          profileImage: clerkUser.imageUrl,
          role: clerkUser.publicMetadata?.role || 'user'
        });
        await user.save();
      }
      
      socket.userId = user._id.toString();
      socket.userRole = user.role;
      socket.userName = `${user.firstName} ${user.lastName}`;
      socket.clerkId = clerkUser.id;
      
      next();
    } catch (error) {
      next(new Error('Authentication failed'));
    }
  });
  
  io.on('connection', (socket) => {
    console.log(`User ${socket.userName} connected (${socket.userId})`);
    
    // Store active connection
    activeConnections.set(socket.userId, {
      socketId: socket.id,
      userId: socket.userId,
      userName: socket.userName,
      role: socket.userRole,
      connectedAt: new Date()
    });
    
    // Join user to their personal room
    socket.join(`user_${socket.userId}`);
    
    // Handle joining chat rooms
    socket.on('join_chat', async (data) => {
      try {
        const { chatId } = data;
        
        // Verify user has access to this chat
        const chat = await Chat.findOne({
          chat_id: chatId,
          'participants.user_id': socket.userId
        });
        
        if (chat && chat.isActive) {
          socket.join(`chat_${chatId}`);
          
          // Mark messages as delivered for this user
          await chat.markMessagesAsDelivered(socket.userId);
          
          // Notify other participants that user is online
          socket.to(`chat_${chatId}`).emit('user_online', {
            userId: socket.userId,
            userName: socket.userName,
            timestamp: new Date()
          });
          
          socket.emit('joined_chat', {
            chatId,
            success: true,
            message: 'Successfully joined chat'
          });
          
          console.log(`User ${socket.userName} joined chat ${chatId}`);
        } else {
          socket.emit('joined_chat', {
            chatId,
            success: false,
            message: 'Chat not found or expired'
          });
        }
      } catch (error) {
        console.error('Error joining chat:', error);
        socket.emit('joined_chat', {
          chatId: data.chatId,
          success: false,
          message: 'Failed to join chat'
        });
      }
    });
    
    // Handle leaving chat rooms
    socket.on('leave_chat', async (data) => {
      try {
        const { chatId } = data;
        socket.leave(`chat_${chatId}`);
        
        // Notify other participants that user went offline
        socket.to(`chat_${chatId}`).emit('user_offline', {
          userId: socket.userId,
          userName: socket.userName,
          timestamp: new Date()
        });
        
        console.log(`User ${socket.userName} left chat ${chatId}`);
      } catch (error) {
        console.error('Error leaving chat:', error);
      }
    });
    
    // Handle typing indicators
    socket.on('typing_start', (data) => {
      const { chatId } = data;
      socket.to(`chat_${chatId}`).emit('user_typing', {
        userId: socket.userId,
        userName: socket.userName,
        typing: true,
        timestamp: new Date()
      });
    });
    
    socket.on('typing_stop', (data) => {
      const { chatId } = data;
      socket.to(`chat_${chatId}`).emit('user_typing', {
        userId: socket.userId,
        userName: socket.userName,
        typing: false,
        timestamp: new Date()
      });
    });
    
    // Handle message status updates
    socket.on('message_delivered', async (data) => {
      try {
        const { chatId, messageId } = data;
        
        const chat = await Chat.findOne({
          chat_id: chatId,
          'participants.user_id': socket.userId
        });
        
        if (chat) {
          const message = chat.messages.id(messageId);
          if (message && message.receiver_id.toString() === socket.userId) {
            message.status = 'delivered';
            await chat.save();
            
            // Notify sender about delivery
            socket.to(`chat_${chatId}`).emit('message_status_update', {
              messageId,
              status: 'delivered',
              timestamp: new Date()
            });
          }
        }
      } catch (error) {
        console.error('Error updating message status:', error);
      }
    });
    
    socket.on('message_read', async (data) => {
      try {
        const { chatId, messageId } = data;
        
        const chat = await Chat.findOne({
          chat_id: chatId,
          'participants.user_id': socket.userId
        });
        
        if (chat) {
          const message = chat.messages.id(messageId);
          if (message && message.receiver_id.toString() === socket.userId) {
            message.status = 'read';
            await chat.save();
            
            // Notify sender about read status
            socket.to(`chat_${chatId}`).emit('message_status_update', {
              messageId,
              status: 'read',
              timestamp: new Date()
            });
          }
        }
      } catch (error) {
        console.error('Error updating message read status:', error);
      }
    });
    
    // Handle getting online users in a chat
    socket.on('get_online_users', async (data) => {
      try {
        const { chatId } = data;
        
        const chat = await Chat.findOne({
          chat_id: chatId,
          'participants.user_id': socket.userId
        });
        
        if (chat) {
          const onlineUsers = [];
          
          for (const participant of chat.participants) {
            const connection = activeConnections.get(participant.user_id.toString());
            if (connection) {
              onlineUsers.push({
                userId: connection.userId,
                userName: connection.userName,
                role: connection.role,
                connectedAt: connection.connectedAt
              });
            }
          }
          
          socket.emit('online_users', {
            chatId,
            onlineUsers
          });
        }
      } catch (error) {
        console.error('Error getting online users:', error);
      }
    });
    
    // Handle connection errors
    socket.on('error', (error) => {
      console.error(`Socket error for user ${socket.userName}:`, error);
    });
    
    // Handle disconnection
    socket.on('disconnect', (reason) => {
      console.log(`User ${socket.userName} disconnected (${reason})`);
      
      // Remove from active connections
      activeConnections.delete(socket.userId);
      
      // Notify all chat rooms that user went offline
      const rooms = Array.from(socket.rooms);
      rooms.forEach(room => {
        if (room.startsWith('chat_')) {
          socket.to(room).emit('user_offline', {
            userId: socket.userId,
            userName: socket.userName,
            timestamp: new Date()
          });
        }
      });
    });
  });
  
  // Return helper functions
  return {
    // Send notification to specific user
    sendToUser: (userId, event, data) => {
      io.to(`user_${userId}`).emit(event, data);
    },
    
    // Send notification to chat room
    sendToChat: (chatId, event, data) => {
      io.to(`chat_${chatId}`).emit(event, data);
    },
    
    // Get online users
    getOnlineUsers: () => {
      return Array.from(activeConnections.values());
    },
    
    // Check if user is online
    isUserOnline: (userId) => {
      return activeConnections.has(userId);
    }
  };
};

/**
 * Send push notification (placeholder for actual implementation)
 */
export const sendPushNotification = async (userId, data) => {
  try {
    // Implement your push notification logic here
    // This could integrate with Firebase, APNs, or other push services
    
    console.log(`Sending push notification to user ${userId}:`, data);
    
    // Example notification data structure:
    // {
    //   title: 'New Message',
    //   body: 'You have a new message from John Doe',
    //   data: {
    //     chatId: 'chat_123',
    //     messageId: 'msg_456',
    //     senderId: 'user_789'
    //   }
    // }
    
  } catch (error) {
    console.error('Error sending push notification:', error);
  }
};

export default {
  initializeSocket,
  sendPushNotification
};