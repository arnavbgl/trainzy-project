import mongoose from 'mongoose';

const messageSchema = new mongoose.Schema({
  sender_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  receiver_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  message: {
    type: String,
    required: true,
    maxLength: 1000
  },
  timestamp: {
    type: Date,
    default: Date.now
  },
  status: {
    type: String,
    enum: ['sent', 'delivered', 'read'],
    default: 'sent'
  },
  message_type: {
    type: String,
    enum: ['text', 'image', 'file'],
    default: 'text'
  },
  edited: {
    type: Boolean,
    default: false
  },
  edited_at: {
    type: Date
  }
}, {
  timestamps: true
});

const chatSchema = new mongoose.Schema({
  chat_id: {
    type: String,
    unique: true,
    required: true
  },
  participants: [{
    user_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    role: {
      type: String,
      enum: ['user', 'trainer'],
      required: true
    },
    joined_at: {
      type: Date,
      default: Date.now
    },
    last_read_at: {
      type: Date,
      default: Date.now
    }
  }],
  session_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Booking',
    required: true
  },
  start_time: {
    type: Date,
    required: true,
    default: Date.now
  },
  status: {
    type: String,
    enum: ['active', 'archived'],
    default: 'active'
  },
  messages: [messageSchema],
  last_message: {
    content: String,
    timestamp: Date,
    sender_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    }
  },
  total_messages: {
    type: Number,
    default: 0
  },
  unread_count: {
    user: { type: Number, default: 0 },
    trainer: { type: Number, default: 0 }
  },
  metadata: {
    session_date: Date,
    session_type: String,
    trainer_name: String,
    user_name: String
  }
}, {
  timestamps: true
});

// Indexes for performance
chatSchema.index({ chat_id: 1 });
chatSchema.index({ session_id: 1 });
chatSchema.index({ 'participants.user_id': 1 });
chatSchema.index({ status: 1 });
chatSchema.index({ 'messages.timestamp': -1 });

// Virtual for checking if chat is active
chatSchema.virtual('isActive').get(function() {
  return this.status === 'active';
});

// Static method to find user's active chats
chatSchema.statics.findUserActiveChats = function(user) {
  return this.find({
    'participants.user_id': user._id,
    status: 'active'
  }).populate('session_id', 'sessionDate sessionTime status')
    .sort({ 'last_message.timestamp': -1 });
};

// Static method to create or get chat for trainer-client relationship
chatSchema.statics.createChatForBooking = async function(booking, participants) {
  // Create chat_id based on trainer-client relationship, not booking
  const sortedParticipants = participants.sort((a, b) => a.user_id.toString().localeCompare(b.user_id.toString()));
  const chat_id = `${sortedParticipants[0].user_id}_${sortedParticipants[1].user_id}`;
  
  // Check if chat already exists for this trainer-client pair
  const existingChat = await this.findOne({ chat_id: chat_id });
  if (existingChat) {
    // Chat already exists, just return it (no expiry to update)
    return existingChat;
  }
  
  // Create new chat for this trainer-client relationship
  const chatData = {
    chat_id: chat_id,
    participants: participants.map(p => ({
      user_id: p.user_id,
      role: p.role
    })),
    session_id: booking._id, // Keep reference to the booking that created this chat
    start_time: new Date(),
    metadata: {
      session_date: booking.sessionDate,
      session_type: booking.sessionType || 'personal',
      trainer_name: booking.trainer?.name || 'Trainer',
      user_name: booking.user?.firstName || 'User'
    }
  };
  
  return this.create(chatData);
};

// Instance method to add message
chatSchema.methods.addMessage = async function(messageData) {
  const message = {
    sender_id: messageData.sender_id,
    receiver_id: messageData.receiver_id,
    message: messageData.message,
    timestamp: new Date(),
    status: 'sent',
    message_type: messageData.message_type || 'text'
  };
  
  this.messages.push(message);
  this.last_message = {
    content: messageData.message,
    timestamp: message.timestamp,
    sender_id: messageData.sender_id
  };
  this.total_messages += 1;
  
  // Update unread count for receiver
  const receiverParticipant = this.participants.find(p => 
    p.user_id.toString() === messageData.receiver_id.toString()
  );
  
  if (receiverParticipant) {
    if (receiverParticipant.role === 'user') {
      this.unread_count.user += 1;
    } else {
      this.unread_count.trainer += 1;
    }
  }
  
  await this.save();
  return this.messages[this.messages.length - 1];
};

// Instance method to mark messages as delivered
chatSchema.methods.markMessagesAsDelivered = async function(receiverId) {
  let updatedCount = 0;
  
  // Update messages in memory
  this.messages.forEach(message => {
    if (message.receiver_id.toString() === receiverId.toString() && message.status === 'sent') {
      message.status = 'delivered';
      updatedCount++;
    }
  });
  
  // Save the document if there were updates
  if (updatedCount > 0) {
    await this.save();
  }
  
  return updatedCount;
};

// Instance method to mark messages as read
chatSchema.methods.markMessagesAsRead = async function(readerId) {
  const now = new Date();
  let updatedCount = 0;
  
  // Update message statuses
  this.messages.forEach(message => {
    if (message.receiver_id.toString() === readerId.toString() && 
        (message.status === 'sent' || message.status === 'delivered')) {
      message.status = 'read';
      updatedCount++;
    }
  });
  
  // Update participant's last read time
  const participant = this.participants.find(p => 
    p.user_id.toString() === readerId.toString()
  );
  
  if (participant) {
    participant.last_read_at = now;
    
    // Reset unread count for this user
    if (participant.role === 'user') {
      this.unread_count.user = 0;
    } else {
      this.unread_count.trainer = 0;
    }
  }
  
  if (updatedCount > 0) {
    await this.save();
  }
  
  return updatedCount;
};

// Instance method to mark specific message as delivered
chatSchema.methods.markMessageAsDelivered = async function(messageId) {
  const message = this.messages.id(messageId);
  if (message && message.status === 'sent') {
    message.status = 'delivered';
    await this.save();
    return true;
  }
  return false;
};

// Instance method to mark specific message as read
chatSchema.methods.markMessageAsRead = async function(messageId) {
  const message = this.messages.id(messageId);
  if (message && (message.status === 'sent' || message.status === 'delivered')) {
    message.status = 'read';
    await this.save();
    return true;
  }
  return false;
};

// Pre-save middleware to check expiry
chatSchema.pre('save', function(next) {
  if (this.status === 'active' && new Date() > this.expiry_time) {
    this.status = 'expired';
  }
  next();
});

const Chat = mongoose.model('Chat', chatSchema);

export default Chat;