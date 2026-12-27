# AI Chat Setup Guide

This guide explains how to set up the AI chat functionality with OpenAI integration for Trainzy Trainer.

## Overview

The AI chat system allows users to chat with "Trainzy Trainer", an AI-powered fitness assistant that provides:
- Workout recommendations
- Nutrition advice 
- Form corrections
- General fitness guidance
- Injury prevention tips

## Features

✅ **Database Storage**: All AI chat messages are saved to MongoDB  
✅ **OpenAI Integration**: Powered by GPT-3.5-turbo for intelligent responses  
✅ **Fallback System**: Works without OpenAI using predefined responses  
✅ **User Context**: AI remembers conversation history and user preferences  
✅ **Token Tracking**: Monitors OpenAI API usage for cost management  

## Setup Instructions

### 1. Install Dependencies

The OpenAI package is already installed, but if needed:
```bash
cd backend
npm install openai
```

### 2. Configure AI API Keys

#### Primary: OpenAI API Key
1. Get your OpenAI API key from https://platform.openai.com/api-keys
2. Add it to your `.env` file:
```env
OPENAI_API_KEY=sk-your-openai-api-key-here
```

#### Fallback: DeepSeek API Key (Optional but Recommended)
1. Get your DeepSeek API key from https://platform.deepseek.com
2. Add it to your `.env` file:
```env
DEEPSEEK_API_KEY=sk-your-deepseek-api-key-here
```

**Benefits of DeepSeek Fallback:**
- Automatic fallback when OpenAI quota is exceeded
- Cost-effective alternative AI provider
- Maintains service continuity for users

### 3. Database Models

The system uses a separate `AIChat` model with the following structure:
- **chat_id**: Unique identifier for each AI chat session
- **user_id**: Reference to the user
- **messages**: Array of conversation messages
- **total_tokens_used**: Tracks OpenAI API usage
- **status**: active/archived

### 4. API Endpoints

The following endpoints are available:

```
GET    /api/ai-chat           # Get user's AI chats
POST   /api/ai-chat           # Create new AI chat
GET    /api/ai-chat/:chatId   # Get specific AI chat
POST   /api/ai-chat/:chatId/message  # Send message and get AI response
DELETE /api/ai-chat/:chatId   # Archive AI chat
```

## How It Works

### 1. Chat Creation
- Users click on "Trenzy Trainer" in the chat interface
- System creates a new AI chat session in the database
- AI sends a personalized welcome message

### 2. Message Flow with AI Provider Fallback
1. User sends a message
2. Message is saved to database
3. System attempts to get AI response in this order:
   - **Primary**: OpenAI (gpt-3.5-turbo)
   - **Fallback**: DeepSeek (deepseek-chat) if OpenAI quota exceeded
   - **Final Fallback**: "Service temporarily unavailable" error message
4. AI response is generated and saved with provider info
5. Response is returned to the frontend

### 3. Fallback System
If OpenAI is unavailable or not configured:
- System uses predefined fitness-related responses
- Responses are contextual based on keywords
- No degradation in user experience

## AI Prompting

The AI is configured with this system prompt:
```
You are Trenzy Trainer, a professional AI fitness assistant. You provide expert advice on workouts, nutrition, form corrections, and general fitness guidance. Keep responses helpful, encouraging, and informative. Always prioritize safety and recommend professional consultation for injuries or medical concerns.
```

## Token Management

- Each API call tracks tokens used
- Total usage is stored per chat session
- Responses are limited to 500 tokens max
- Conversation history is limited to last 10 messages for efficiency

## Security & Privacy

🔒 **Authentication**: All endpoints require valid Clerk JWT tokens  
🔒 **User Isolation**: Users can only access their own AI chats  
🔒 **Data Protection**: Conversation data is encrypted in transit  
🔒 **No PII Sharing**: User personal data is not sent to OpenAI  

## Cost Optimization

- **Model**: Uses GPT-3.5-turbo (cost-effective)
- **Token Limits**: Max 500 tokens per response
- **Context Management**: Only last 10 messages sent for context
- **Fallback System**: Reduces API calls when OpenAI is down

## Testing

1. Start the backend server
2. Ensure MongoDB is running
3. Open the frontend chat interface
4. Click on "Trenzy Trainer" 
5. Send a message about fitness

Without OpenAI key:
- System will use fallback responses
- Check console for "OpenAI package not installed" warning

With OpenAI key:
- AI will generate personalized responses
- Check database for token usage tracking

## Troubleshooting

**AI responses are generic:**
- Check if OPENAI_API_KEY or DEEPSEEK_API_KEY is set correctly
- Verify AI provider accounts have credits
- Check console logs for which provider is being used:
  - `provider: 'OpenAI'` - Primary provider working
  - `provider: 'DeepSeek'` - Fallback provider active
  - `provider: 'ServiceUnavailable'` - Both providers failed, showing error message
- Review API errors for both providers

**Chat not saving to database:**
- Verify MongoDB connection
- Check user authentication
- Review backend logs for errors

**Frontend errors:**
- Ensure aiChatService is imported correctly
- Check network tab for API call failures
- Verify JWT token is valid

## Future Enhancements

- 🔄 **Streaming Responses**: Real-time message generation
- 📊 **Analytics Dashboard**: Token usage and chat metrics  
- 🎯 **Personalization**: User fitness profile integration
- 🔌 **Plugin System**: Custom fitness tools and calculators
- 🌐 **Multi-language**: Support for multiple languages 