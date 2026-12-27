# Trainer Chat System Setup Guide

This guide explains the trainer/user chat system implementation and database storage for Trenzy.

## Overview

The trainer chat system enables real-time communication between users and trainers for booked sessions, including:
- **Secure messaging** between users and trainers
- **Database storage** of all chat messages 
- **Real-time communication** via WebSocket
- **Message status tracking** (sent, delivered, read)
- **Chat expiration** based on session dates

## Features

✅ **Database Storage**: All messages saved to MongoDB Chat collection  
✅ **Real-time Messaging**: WebSocket integration for instant delivery  
✅ **Message Status**: Tracks sent/delivered/read status  
✅ **Session-based Chats**: Chats tied to specific bookings  
✅ **Automatic Expiry**: Chats expire 1 day after session ends  
✅ **User Authentication**: Secure access with Clerk JWT tokens  

## Database Schema

### Chat Model Structure
```javascript
{
  chat_id: "chat_bookingId_timestamp",
  participants: [
    { user_id: ObjectId, role: "user", joined_at: Date, last_read_at: Date },
    { user_id: ObjectId, role: "trainer", joined_at: Date, last_read_at: Date }
  ],
  session_id: ObjectId, // Reference to booking
  messages: [
    {
      sender_id: ObjectId,
      receiver_id: ObjectId, 
      message: String,
      timestamp: Date,
      status: "sent|delivered|read",
      message_type: "text|image|file"
    }
  ],
  total_messages: Number,
  unread_count: { user: Number, trainer: Number },
  status: "active|expired|archived",
  expiry_time: Date // 1 day after session ends
}
```

## API Endpoints

### Chat Management
```
GET    /api/chat                    # Get user's chats and participants
POST   /api/chat                    # Create chat for booking
GET    /api/chat/:chatId            # Get specific chat details
GET    /api/chat/:chatId/messages   # Get messages for chat
POST   /api/chat/:chatId/messages   # Send message
PUT    /api/chat/:chatId/read       # Mark messages as read
POST   /api/chat/:chatId/typing     # Update typing status
GET    /api/chat/summary            # Get chat summary for badges
```

## How It Works

### 1. Chat Creation
- **Automatic**: Chat created when booking is confirmed
- **Manual**: Via API call with booking ID
- **Participants**: User and trainer from the booking
- **Expiry**: Set to 1 day after session ends

### 2. Message Flow
1. User/trainer sends message via frontend
2. Message validated and saved to database
3. WebSocket broadcasts to other participant
4. Message status updated (sent → delivered → read)
5. Unread counters updated for recipients

### 3. Real-time Features
- **WebSocket Events**: `new_message`, `messages_read`, `typing_status`
- **Automatic Delivery**: Messages marked as delivered when chat opened
- **Read Receipts**: Messages marked as read when viewed
- **Typing Indicators**: Real-time typing status

### 4. Security & Access Control
- **Authentication**: All endpoints require valid Clerk JWT
- **Authorization**: Users can only access their own chats
- **Session Validation**: Chats tied to valid bookings
- **Expiry Check**: Expired chats return 403 error

## Frontend Integration

### ChatService Usage
```javascript
import chatService from '../services/chatService';

// Get user's chats
const chats = await chatService.getUserChats();

// Get messages for a specific chat
const messages = await chatService.getChatMessages(chatId);

// Send a message
await chatService.sendChatMessage(chatId, messageText);

// Mark messages as read
await chatService.markMessagesAsRead(chatId);
```

### Message Format
```javascript
{
  _id: "messageId",
  sender: "user|trainer", 
  text: "message content",
  timestamp: "2024-01-15T10:30:00Z",
  status: "sent|delivered|read"
}
```

## Database Storage Implementation

### Message Persistence
- **All messages** are automatically saved to MongoDB
- **No localStorage** dependency for trainer chats
- **Consistent format** across database and frontend
- **Automatic cleanup** when chats expire

### Storage Methods
```javascript
// Backend: Add message to chat
await chat.addMessage({
  sender_id: userId,
  receiver_id: receiverId,
  message: messageText,
  message_type: 'text'
});

// Frontend: Messages loaded from API
const response = await chatService.getChatMessages(chatId);
const messages = response.data; // Already formatted for display
```

## WebSocket Integration

### Connection Setup
```javascript
// Socket authentication with Clerk token
socket.handshake.auth.token = clerkJwtToken;

// Auto-join chat rooms
socket.join(`chat_${chatId}`);
```

### Event Handling
```javascript
// Send message
socket.emit('new_message', { chatId, message, sender });

// Receive message
socket.on('new_message', (data) => {
  // Update UI with new message
  addMessageToChat(data.message);
});

// Typing indicators
socket.on('typing_status', (data) => {
  // Show/hide typing indicator
  updateTypingStatus(data.userId, data.typing);
});
```

## Error Handling & Fallbacks

### API Failures
- **Network errors**: Display user-friendly messages
- **Authentication**: Redirect to login
- **Chat expired**: Show expiry notice
- **Message send failure**: Retry mechanism

### Offline Support
- **Connection loss**: Queue messages for retry
- **Background sync**: Send queued messages when online
- **Status indicators**: Show connection state

## Performance Optimizations

### Message Loading
- **Pagination**: Load recent messages first
- **Lazy loading**: Load older messages on scroll
- **Caching**: Store recent messages in memory

### Database Optimization
- **Indexes**: On chat_id, user_id, timestamp
- **Message limits**: Configurable per chat
- **Auto-archival**: Move old chats to archive collection

## Monitoring & Analytics

### Message Tracking
- **Delivery rates**: Track successful message delivery
- **Response times**: Measure chat engagement
- **Error rates**: Monitor API failures

### Usage Statistics
- **Active chats**: Count concurrent conversations
- **Message volume**: Track daily/monthly volumes
- **User engagement**: Measure response patterns

## Testing

### Unit Tests
```bash
# Backend API tests
npm test -- --grep "Chat Controller"

# Frontend component tests  
npm test ChatWindow.test.js
```

### Integration Tests
- **Message flow**: End-to-end message sending
- **WebSocket**: Real-time communication
- **Authentication**: Access control
- **Expiry**: Chat lifecycle management

## Troubleshooting

### Common Issues

**Messages not saving to database:**
- Check MongoDB connection
- Verify user authentication
- Review chat expiry status
- Check API endpoint responses

**Real-time not working:**
- Verify WebSocket connection
- Check authentication tokens
- Review socket event handlers
- Test network connectivity

**Chat not loading:**
- Confirm booking exists
- Check user permissions
- Verify chat hasn't expired
- Review API error logs

### Debug Commands
```bash
# Check chat in database
db.chats.findOne({chat_id: "chat_bookingId_timestamp"})

# View recent messages
db.chats.aggregate([
  {$unwind: "$messages"}, 
  {$sort: {"messages.timestamp": -1}}, 
  {$limit: 10}
])

# Check WebSocket connections
# Review server logs for socket connections
```

## Future Enhancements

- 🔔 **Push Notifications**: Mobile/desktop notifications
- 📎 **File Attachments**: Image and document sharing  
- 🔍 **Message Search**: Full-text search across chats
- 📱 **Mobile App**: React Native implementation
- 🤖 **Auto-responses**: Automated trainer responses
- 📊 **Analytics Dashboard**: Chat metrics and insights 