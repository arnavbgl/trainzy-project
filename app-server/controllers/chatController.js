import Chat from '../models/Chat.js';
import User from '../models/User.js';
import Booking from '../models/Booking.js';
import socketManager from '../services/socketManager.js';

/**
 * Get user's chats and all trainers they can chat with
 */
export const getUserChats = async (req, res) => {
  try {
    const clerkUserId = req.user?.id; // This is Clerk ID again

    if (!clerkUserId) {
      return res.status(401).json({
        success: false,
        message: 'User not authenticated'
      });
    }

    // Find user in MongoDB
    const user = await User.findOne({ clerkId: clerkUserId });
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }
    
    // Get existing active chats
    const chats = await Chat.findUserActiveChats(user);
    
    // Get bookings from yesterday onwards (current and future sessions only)
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    yesterday.setHours(0, 0, 0, 0); // Start of yesterday
    
    const relevantBookings = await Booking.find({
      $or: [
        { userId: user._id },
        { trainerId: user._id }
      ],
      sessionDate: { $gt: yesterday }, // Greater than yesterday
      status: { $in: ['confirmed', 'pending', 'completed'] }
    }).populate('userId', 'firstName lastName email profileImage profileImageUrl')
     .populate('trainerId', 'name email profileImage profileImageUrl')
     .sort({ sessionDate: -1 }); // Most recent first
    
    // Create a map of unique participants the current user has booked with
    const participantsMap = new Map();
    
    relevantBookings.forEach(booking => {
      // Determine the other participant (not the current user)
      let otherParticipant;
      let otherRole;
      
      if (booking.userId._id.toString() === user._id.toString()) {
        // Current user is the client, other participant is the trainer
        otherParticipant = booking.trainerId;
        otherRole = 'trainer';
      } else {
        // Current user is the trainer, other participant is the client
        otherParticipant = booking.userId;
        otherRole = 'user';
      }
      
      const participantId = otherParticipant._id.toString();
      
      if (!participantsMap.has(participantId)) {
        participantsMap.set(participantId, {
          _id: otherParticipant._id,
          firstName: otherParticipant.firstName,
          lastName: otherParticipant.lastName,
          name: otherParticipant.name || `${otherParticipant.firstName} ${otherParticipant.lastName}`,
          email: otherParticipant.email,
          profileImage: otherParticipant.profileImage || otherParticipant.profileImageUrl,
          role: otherRole,
          bookings: [],
          hasActiveChat: false,
          lastSessionDate: null
        });
      }
      
      const participantData = participantsMap.get(participantId);
      participantData.bookings.push({
        _id: booking._id,
        sessionDate: booking.sessionDate,
        sessionTime: booking.sessionTime,
        status: booking.status
      });
      
      // Update last session date
      if (!participantData.lastSessionDate || booking.sessionDate > participantData.lastSessionDate) {
        participantData.lastSessionDate = booking.sessionDate;
      }
    });
    
    // Check which participants have active chats
    chats.forEach(chat => {
      const otherParticipant = chat.participants.find(p => 
        p.user_id._id.toString() !== user._id.toString()
      );
      if (otherParticipant) {
        const participantId = otherParticipant.user_id._id.toString();
        if (participantsMap.has(participantId)) {
          participantsMap.get(participantId).hasActiveChat = true;
        }
      }
    });
    
    // Convert map to array
    const allParticipants = Array.from(participantsMap.values());
    
    const response = {
      active_chats: chats,
      all_participants: allParticipants,
      total_participants: allParticipants.length
    };
    
    res.json({
      success: true,
      data: response,
      message: 'Chat participants retrieved successfully'
    });
  } catch (error) {
    console.error('Error getting user chats:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve chats',
      error: error.message
    });
  }
};

/**
 * Get specific chat by ID
 */
export const getChatById = async (req, res) => {
  try {
    const { chatId } = req.params;
    const clerkUserId = req.user?.id; // This is Clerk ID
    
    if (!clerkUserId) {
      return res.status(401).json({
        success: false,
        message: 'User not authenticated'
      });
    }

    // Find user in MongoDB
    const user = await User.findOne({ clerkId: clerkUserId });
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }
    
    const chat = await Chat.findOne({
      chat_id: chatId,
      'participants.user_id': user._id
    }).populate('participants.user_id', 'firstName lastName email role profileImage')
     .populate('session_id', 'sessionDate sessionTime status trainer user');
    
    if (!chat) {
      return res.status(404).json({
        success: false,
        message: 'Chat not found or access denied'
      });
    }
    
    // Check if chat is still active
    if (chat.status !== 'active') {
      return res.status(403).json({
        success: false,
        message: 'Chat is not active'
      });
    }
    
    // Mark messages as delivered for this user
    await chat.markMessagesAsDelivered(user._id);
    
    res.json({
      success: true,
      data: chat,
      message: 'Chat retrieved successfully'
    });
  } catch (error) {
    console.error('Error getting chat:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve chat',
      error: error.message
    });
  }
};

/**
 * Send a message in chat
 */
export const sendMessage = async (req, res) => {
  try {
    const { chatId } = req.params;
    const { message, message_type = 'text' } = req.body;
    const clerkUserId = req.user?.id; // This is Clerk ID
    
    if (!clerkUserId) {
      return res.status(401).json({
        success: false,
        message: 'User not authenticated'
      });
    }

    // Find user in MongoDB
    const user = await User.findOne({ clerkId: clerkUserId });
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }
    
    const senderId = user._id;
    
    if (!message || message.trim().length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Message content is required'
      });
    }
    
    const chat = await Chat.findOne({
      chat_id: chatId,
      'participants.user_id': senderId
    });
    
    if (!chat) {
      return res.status(404).json({
        success: false,
        message: 'Chat not found or access denied'
      });
    }
    
    if (chat.status !== 'active') {
      return res.status(403).json({
        success: false,
        message: 'Chat is not active'
      });
    }
    
    // Find receiver
    const receiver = chat.participants.find(p => 
      p.user_id.toString() !== senderId.toString()
    );
    
    if (!receiver) {
      return res.status(400).json({
        success: false,
        message: 'Receiver not found'
      });
    }
    
    // Add message to chat
    const newMessage = await chat.addMessage({
      sender_id: senderId,
      receiver_id: receiver.user_id,
      message: message.trim(),
      message_type
    });
    
    // Populate sender info for real-time emission
    const populatedChat = await Chat.findById(chat._id)
      .populate('participants.user_id', 'firstName lastName profileImage');
    
    const senderInfo = populatedChat.participants.find(p => 
      p.user_id._id.toString() === senderId.toString()
    ).user_id;
    
    // Emit to both participants via WebSocket
    const messageData = {
      _id: newMessage._id,
      sender_id: senderId,
      receiver_id: receiver.user_id,
      message: newMessage.message,
      timestamp: newMessage.timestamp,
      status: newMessage.status,
      message_type: newMessage.message_type,
      sender_info: {
        firstName: senderInfo.firstName,
        lastName: senderInfo.lastName,
        profileImage: senderInfo.profileImage
      }
    };
    
    // Emit to chat room
    socketManager.to(`chat_${chatId}`).emit('new_message', {
      chatId,
      message: messageData,
      chat_info: {
        total_messages: chat.total_messages,
        last_message: chat.last_message,
        unread_count: chat.unread_count
      }
    });

    // Auto-mark as delivered when other participant is online
    // (In a real app, you'd check if the receiver is actually connected)
    setTimeout(async () => {
      try {
        await chat.markMessageAsDelivered(newMessage._id);
        
        // Emit delivery receipt
        socketManager.to(`chat_${chatId}`).emit('message_delivered', {
          chatId,
          messageId: newMessage._id,
          timestamp: new Date()
        });
      } catch (error) {
        console.error('Error marking message as delivered:', error);
      }
    }, 1000); // Simulate network delay
    
    // Send notification to offline users (you can implement push notifications here)
    
    res.json({
      success: true,
      data: messageData,
      message: 'Message sent successfully'
    });
  } catch (error) {
    console.error('Error sending message:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to send message',
      error: error.message
    });
  }
};

/**
 * Mark messages as read
 */
export const markMessagesAsRead = async (req, res) => {
  try {
    const { chatId } = req.params;
    const clerkUserId = req.user?.id;
    
    if (!clerkUserId) {
      return res.status(401).json({
        success: false,
        message: 'User not authenticated'
      });
    }

    // Find user in MongoDB
    const user = await User.findOne({ clerkId: clerkUserId });
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }
    
    const chat = await Chat.findOne({
      chat_id: chatId,
      'participants.user_id': user._id
    });
    
    if (!chat) {
      return res.status(404).json({
        success: false,
        message: 'Chat not found or access denied'
      });
    }
    
    const updatedCount = await chat.markMessagesAsRead(user._id);
    
    // Emit read status update to other participants
    socketManager.to(`chat_${chatId}`).emit('messages_read', {
      chatId,
      readBy: user._id,
      timestamp: new Date(),
      unread_count: chat.unread_count,
      updatedCount: updatedCount
    });

    // Also emit individual message read receipts
    if (updatedCount > 0) {
      chat.messages.forEach(message => {
        if (message.receiver_id.toString() === user._id.toString() && message.status === 'read') {
          socketManager.to(`chat_${chatId}`).emit('message_read', {
            chatId,
            messageId: message._id,
            readBy: user._id,
            timestamp: new Date()
          });
        }
      });
    }
    
    res.json({
      success: true,
      data: {
        updated_messages: updatedCount,
        unread_count: chat.unread_count
      },
      message: 'Messages marked as read'
    });
  } catch (error) {
    console.error('Error marking messages as read:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to mark messages as read',
      error: error.message
    });
  }
};

/**
 * Mark specific message as delivered
 */
export const markMessageAsDelivered = async (req, res) => {
  try {
    const { chatId, messageId } = req.params;
    const clerkUserId = req.user?.id;
    
    if (!clerkUserId) {
      return res.status(401).json({
        success: false,
        message: 'User not authenticated'
      });
    }

    // Find user in MongoDB
    const user = await User.findOne({ clerkId: clerkUserId });
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }
    
    const chat = await Chat.findOne({
      chat_id: chatId,
      'participants.user_id': user._id
    });
    
    if (!chat) {
      return res.status(404).json({
        success: false,
        message: 'Chat not found or access denied'
      });
    }
    
    const success = await chat.markMessageAsDelivered(messageId);
    
    if (success) {
      // Emit delivery receipt
      socketManager.to(`chat_${chatId}`).emit('message_delivered', {
        chatId,
        messageId,
        deliveredBy: user._id,
        timestamp: new Date()
      });
      
      res.json({
        success: true,
        message: 'Message marked as delivered'
      });
    } else {
      res.status(400).json({
        success: false,
        message: 'Message not found or already delivered'
      });
    }
  } catch (error) {
    console.error('Error marking message as delivered:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to mark message as delivered',
      error: error.message
    });
  }
};

/**
 * Mark specific message as read
 */
export const markMessageAsRead = async (req, res) => {
  try {
    const { chatId, messageId } = req.params;
    const clerkUserId = req.user?.id;
    
    if (!clerkUserId) {
      return res.status(401).json({
        success: false,
        message: 'User not authenticated'
      });
    }

    // Find user in MongoDB
    const user = await User.findOne({ clerkId: clerkUserId });
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }
    
    const chat = await Chat.findOne({
      chat_id: chatId,
      'participants.user_id': user._id
    });
    
    if (!chat) {
      return res.status(404).json({
        success: false,
        message: 'Chat not found or access denied'
      });
    }
    
    const success = await chat.markMessageAsRead(messageId);
    
    if (success) {
      // Emit read receipt
      socketManager.to(`chat_${chatId}`).emit('message_read', {
        chatId,
        messageId,
        readBy: user._id,
        timestamp: new Date()
      });
      
      res.json({
        success: true,
        message: 'Message marked as read'
      });
    } else {
      res.status(400).json({
        success: false,
        message: 'Message not found or already read'
      });
    }
  } catch (error) {
    console.error('Error marking message as read:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to mark message as read',
      error: error.message
    });
  }
};

/**
 * Get chat summary for header badge
 */
export const getChatSummary = async (req, res) => {
  try {
    const clerkUserId = req.user?.id; // This is Clerk ID
    
    if (!clerkUserId) {
      return res.status(401).json({
        success: false,
        message: 'User not authenticated'
      });
    }

    // Find user in MongoDB
    const user = await User.findOne({ clerkId: clerkUserId });
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }
    
    // Get active chats
    const chats = await Chat.find({
      'participants.user_id': user._id,
      status: 'active'
    });
    
    // Calculate total unread messages
    let totalUnread = 0;
    const userRole = user.role;
    
    chats.forEach(chat => {
      if (userRole === 'user') {
        totalUnread += chat.unread_count.user || 0;
      } else {
        totalUnread += chat.unread_count.trainer || 0;
      }
    });
    
    // Check for bookings from yesterday onwards - show chat icon only for recent/upcoming sessions
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    yesterday.setHours(0, 0, 0, 0); // Start of yesterday
    
    const relevantBookings = await Booking.find({
      $or: [
        { userId: user._id },
        { trainerId: user._id }
      ],
      sessionDate: { $gt: yesterday }, // Greater than yesterday
      status: { $in: ['confirmed', 'pending', 'completed'] }
    });
    
    // Show chat icon if user has recent/upcoming booked sessions
    const shouldShowChatIcon = relevantBookings.length > 0;
    
    res.json({
      success: true,
      data: {
        active_chats: chats.length,
        total_bookings: relevantBookings.length,
        total_unread: totalUnread,
        has_active_chats: chats.length > 0,
        should_show_chat_icon: shouldShowChatIcon
      }
    });
  } catch (error) {
    console.error('Error getting chat summary:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get chat summary',
      error: error.message
    });
  }
};

/**
 * Create chat for a booking (called after successful booking)
 */
export const createChatForBooking = async (req, res) => {
  try {
    const { bookingId } = req.body;
    
    const booking = await Booking.findById(bookingId)
      .populate('userId', 'firstName lastName email role')
      .populate('trainerId', 'firstName lastName email role');
    
    if (!booking) {
      return res.status(404).json({
        success: false,
        message: 'Booking not found'
      });
    }
    
    // Create participants array to check for existing chat
    const participants = [
      { user_id: booking.userId._id, role: 'user' },
      { user_id: booking.trainerId._id, role: 'trainer' }
    ];
    
    // Generate chat_id based on trainer-client relationship
    const sortedParticipants = participants.sort((a, b) => a.user_id.toString().localeCompare(b.user_id.toString()));
    const chat_id = `${sortedParticipants[0].user_id}_${sortedParticipants[1].user_id}`;
    
    // Check if chat already exists for this trainer-client pair
    const existingChat = await Chat.findOne({ chat_id: chat_id });
    if (existingChat) {
      return res.json({
        success: true,
        data: existingChat,
        message: 'Chat already exists for this trainer-client relationship'
      });
    }
    
    const chat = await Chat.createChatForBooking(booking, participants);
    
    res.json({
      success: true,
      data: chat,
      message: 'Chat created successfully'
    });
  } catch (error) {
    console.error('Error creating chat for booking:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to create chat',
      error: error.message
    });
  }
};



/**
 * Get typing status (for real-time typing indicators)
 */
export const handleTyping = async (req, res) => {
  try {
    const { chatId } = req.params;
    const { typing } = req.body;
    const clerkUserId = req.user?.id;
    
    if (!clerkUserId) {
      return res.status(401).json({
        success: false,
        message: 'User not authenticated'
      });
    }

    // Find user in MongoDB
    const user = await User.findOne({ clerkId: clerkUserId });
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }
    
    // Verify user has access to chat
    const chat = await Chat.findOne({
      chat_id: chatId,
      'participants.user_id': user._id
    });
    
    if (!chat) {
      return res.status(404).json({
        success: false,
        message: 'Chat not found or access denied'
      });
    }
    
    // Emit typing status to other participants
    socketManager.to(`chat_${chatId}`).emit('typing_status', {
      chatId,
      userId: user._id,
      typing,
      timestamp: new Date()
    });
    
    res.json({
      success: true,
      message: 'Typing status updated'
    });
  } catch (error) {
    console.error('Error handling typing status:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update typing status',
      error: error.message
    });
  }
};

/**
 * Get messages for a specific chat
 */
export const getChatMessages = async (req, res) => {
  try {
    const { chatId } = req.params;
    const clerkUserId = req.user?.id;

    if (!clerkUserId) {
      return res.status(401).json({
        success: false,
        message: 'User not authenticated'
      });
    }

    // Find user in MongoDB
    const user = await User.findOne({ clerkId: clerkUserId });
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }
    console.log("chatId", chatId);
    console.log("user", user._id);
    const chat = await Chat.findOne({
      chat_id: chatId,
      'participants.user_id': user._id
    }).populate('participants.user_id', 'firstName lastName email role profileImage');

    if (!chat) {
      return res.status(404).json({
        success: false,
        message: 'Chat not found or access denied'
      });
    }

    // Check if chat is still active
    if (chat.status !== 'active') {
      return res.status(403).json({
        success: false,
        message: 'Chat is not active'
      });
    }

    // Mark messages as delivered for this user
    await chat.markMessagesAsDelivered(user._id);

    // Format messages for frontend
    const formattedMessages = chat.messages.map(msg => ({
      _id: msg._id,
      sender: msg.sender_id.toString() === user._id.toString() ? 'user' : 'trainer',
      message: msg.message,
      text: msg.message, // Add both for compatibility
      timestamp: msg.timestamp,
      createdAt: msg.timestamp, // Add both for compatibility
      status: msg.status,
      message_type: msg.message_type
    }));

    res.json({
      success: true,
      data: formattedMessages,
      message: 'Messages retrieved successfully'
    });
  } catch (error) {
    console.error('Error getting chat messages:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve messages',
      error: error.message
    });
  }
};