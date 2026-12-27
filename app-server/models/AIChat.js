import mongoose from 'mongoose';

const aiMessageSchema = new mongoose.Schema({
  sender: {
    type: String,
    enum: ['user', 'ai'],
    required: true
  },
  text: {
    type: String,
    required: true,
    maxLength: 2000
  },
  timestamp: {
    type: Date,
    default: Date.now
  },
  tokens_used: {
    type: Number,
    default: 0
  }
}, {
  _id: true
});

const aiChatSchema = new mongoose.Schema({
  chat_id: {
    type: String,
    unique: true,
    required: true
  },
  user_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  user_clerk_id: {
    type: String,
    required: true
  },
  chat_type: {
    type: String,
    default: 'ai',
    enum: ['ai']
  },
  title: {
    type: String,
    default: 'AI Fitness Chat'
  },
  messages: [aiMessageSchema],
  total_messages: {
    type: Number,
    default: 0
  },
  total_tokens_used: {
    type: Number,
    default: 0
  },
  last_message: {
    content: String,
    timestamp: Date,
    sender: String
  },
  status: {
    type: String,
    enum: ['active', 'archived'],
    default: 'active'
  },
  created_at: {
    type: Date,
    default: Date.now
  },
  updated_at: {
    type: Date,
    default: Date.now
  }
}, {
  timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' }
});

// Indexes for performance
aiChatSchema.index({ chat_id: 1 });
aiChatSchema.index({ user_id: 1 });
aiChatSchema.index({ user_clerk_id: 1 });
aiChatSchema.index({ status: 1 });

// Static method to find user's AI chats
aiChatSchema.statics.findUserAIChats = function(userId) {
  return this.find({
    user_id: userId,
    status: 'active'
  }).sort({ updated_at: -1 });
};

// Static method to create AI chat for user
aiChatSchema.statics.createAIChat = async function(userData) {
  const chatData = {
    chat_id: `ai_chat_${userData.userId}_${Date.now()}`,
    user_id: userData.userId,
    user_clerk_id: userData.clerkId,
    title: `AI Chat with Trainzy Trainer`,
    messages: [],
    status: 'active'
  };
  
  return this.create(chatData);
};

// Instance method to add message
aiChatSchema.methods.addMessage = async function(messageData) {
  const message = {
    sender: messageData.sender,
    text: messageData.text,
    timestamp: new Date(),
    tokens_used: messageData.tokens_used || 0
  };
  
  this.messages.push(message);
  this.last_message = {
    content: messageData.text,
    timestamp: message.timestamp,
    sender: messageData.sender
  };
  this.total_messages += 1;
  this.total_tokens_used += messageData.tokens_used || 0;
  this.updated_at = new Date();
  
  await this.save();
  return this.messages[this.messages.length - 1];
};

// Instance method to get messages
aiChatSchema.methods.getMessages = function(limit = 50) {
  return this.messages
    .sort((a, b) => a.timestamp - b.timestamp)
    .slice(-limit);
};

const AIChat = mongoose.model('AIChat', aiChatSchema);

export default AIChat; 