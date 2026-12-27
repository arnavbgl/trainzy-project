import AIChat from '../models/AIChat.js';
import User from '../models/User.js';

// OpenAI import - will need to install this package
let OpenAI;
try {
  const openaiModule = await import('openai');
  OpenAI = openaiModule.default;
} catch (error) {
  console.warn('OpenAI package not installed. Install with: npm install openai');
}

// Initialize OpenAI client
const getOpenAIClient = () => {
  if (!OpenAI || !process.env.OPENAI_API_KEY) {
    return null;
  }
  
  return new OpenAI({
    apiKey: process.env.OPENAI_API_KEY,
  });
};

// Initialize DeepSeek client (uses OpenAI-compatible API)
const getDeepSeekClient = () => {
  if (!OpenAI) {
    return null;
  }
  
  // DeepSeek API key provided by user
  const deepSeekApiKey = process.env.DEEPSEEK_API_KEY || '';
  
  if (!deepSeekApiKey) {
    return null;
  }
  
  return new OpenAI({
    apiKey: deepSeekApiKey,
    baseURL: 'https://api.deepseek.com',
  });
};

/**
 * Get user's AI chats
 */
export const getUserAIChats = async (req, res) => {
  try {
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

    // Get user's AI chats
    const aiChats = await AIChat.findUserAIChats(user._id);

    res.json({
      success: true,
      data: aiChats,
      message: 'AI chats retrieved successfully'
    });
  } catch (error) {
    console.error('Error getting user AI chats:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve AI chats',
      error: error.message
    });
  }
};

/**
 * Get specific AI chat by ID or handle special "ai-trainer" identifier
 */
export const getAIChatById = async (req, res) => {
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

    let aiChat;

    // Handle special "ai-trainer" identifier
    if (chatId === 'ai-trainer') {
      // Try to find the most recent AI chat for this user
      aiChat = await AIChat.findOne({
        user_id: user._id,
        status: 'active'
      }).sort({ created_at: -1 });

      // If no AI chat exists, create a new one
      if (!aiChat) {
        aiChat = await AIChat.createAIChat({
          userId: user._id,
          clerkId: clerkUserId
        });

        // Add welcome message
        const welcomeText = `Hi ${user.firstName || 'there'}! I'm Trainzy Trainer, your AI fitness assistant. I can help you with workout tips, nutrition advice, form corrections, and answer any fitness-related questions! How can I help you today?`;
        
        await aiChat.addMessage({
          sender: 'ai',
          text: welcomeText,
          tokens_used: 0
        });
      }
    } else {
      // Handle regular chat ID lookup
      aiChat = await AIChat.findOne({
        chat_id: chatId,
        user_id: user._id
      });

      if (!aiChat) {
        return res.status(404).json({
          success: false,
          message: 'AI chat not found or access denied'
        });
      }
    }

    res.json({
      success: true,
      data: aiChat,
      message: 'AI chat retrieved successfully'
    });
  } catch (error) {
    console.error('Error getting AI chat:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve AI chat',
      error: error.message
    });
  }
};

/**
 * Create new AI chat
 */
export const createAIChat = async (req, res) => {
  try {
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

    // Create new AI chat
    const aiChat = await AIChat.createAIChat({
      userId: user._id,
      clerkId: clerkUserId
    });

    // Add welcome message
    const welcomeText = `Hi ${user.firstName || 'there'}! I'm Trainzy Trainer, your AI fitness assistant. I can help you with workout tips, nutrition advice, form corrections, and answer any fitness-related questions! How can I help you today?`;
    
    await aiChat.addMessage({
      sender: 'ai',
      text: welcomeText,
      tokens_used: 0
    });

    res.json({
      success: true,
      data: aiChat,
      message: 'AI chat created successfully'
    });
  } catch (error) {
    console.error('Error creating AI chat:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to create AI chat',
      error: error.message
    });
  }
};

/**
 * Send message to AI and get response
 */
export const sendAIMessage = async (req, res) => {
  try {
    const { chatId } = req.params;
    const { message } = req.body;
    const clerkUserId = req.user?.id;

    if (!clerkUserId) {
      return res.status(401).json({
        success: false,
        message: 'User not authenticated'
      });
    }

    if (!message || message.trim().length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Message content is required'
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

    let aiChat;

    // Handle special "ai-trainer" identifier
    if (chatId === 'ai-trainer') {
      // Try to find the most recent AI chat for this user
      aiChat = await AIChat.findOne({
        user_id: user._id,
        status: 'active'
      }).sort({ created_at: -1 });

      // If no AI chat exists, create a new one
      if (!aiChat) {
        aiChat = await AIChat.createAIChat({
          userId: user._id,
          clerkId: clerkUserId
        });

        // Add welcome message
        const welcomeText = `Hi ${user.firstName || 'there'}! I'm Trainzy Trainer, your AI fitness assistant. I can help you with workout tips, nutrition advice, form corrections, and answer any fitness-related questions! How can I help you today?`;
        
        await aiChat.addMessage({
          sender: 'ai',
          text: welcomeText,
          tokens_used: 0
        });
      }
    } else {
      // Handle regular chat ID lookup
      aiChat = await AIChat.findOne({
        chat_id: chatId,
        user_id: user._id
      });

      if (!aiChat) {
        return res.status(404).json({
          success: false,
          message: 'AI chat not found or access denied'
        });
      }
    }

    // Add user message
    const userMessage = await aiChat.addMessage({
      sender: 'user',
      text: message.trim(),
      tokens_used: 0
    });

    // Generate AI response
    const aiResponse = await generateAIResponse(message, aiChat.messages, user);
    
    // Add AI message
    const aiMessage = await aiChat.addMessage({
      sender: 'ai',
      text: aiResponse.text,
      tokens_used: aiResponse.tokens_used || 0
    });

    res.json({
      success: true,
      data: {
        userMessage,
        aiMessage,
        chat_info: {
          total_messages: aiChat.total_messages,
          total_tokens_used: aiChat.total_tokens_used
        }
      },
      message: 'Message sent and response generated successfully'
    });
  } catch (error) {
    console.error('Error sending AI message:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to send message',
      error: error.message
    });
  }
};

/**
 * Generate AI response using OpenAI, DeepSeek, or fallback
 */
const generateAIResponse = async (userMessage, chatHistory, user) => {
  // Prepare conversation context (used for both OpenAI and DeepSeek)
  const messages = [
    {
      role: 'system',
      content: `You are Trainzy Trainer, a professional AI fitness assistant. You provide expert advice on workouts, nutrition, form corrections, and general fitness guidance. Keep responses helpful, encouraging, and informative. Always prioritize safety and recommend professional consultation for injuries or medical concerns. User name: ${user.firstName || 'User'}.`
    }
  ];

  // Add recent chat history (last 10 messages for context)
  const recentMessages = chatHistory.slice(-10);
  recentMessages.forEach(msg => {
    messages.push({
      role: msg.sender === 'user' ? 'user' : 'assistant',
      content: msg.text
    });
  });

  // Add current user message
  messages.push({
    role: 'user',
    content: userMessage
  });

  // Try OpenAI first
  const openai = getOpenAIClient();
  if (openai) {
    try {
      const completion = await openai.chat.completions.create({
        model: 'gpt-3.5-turbo',
        messages: messages,
        max_tokens: 500,
        temperature: 0.7,
      });

      return {
        text: completion.choices[0].message.content,
        tokens_used: completion.usage?.total_tokens || 0,
        provider: 'OpenAI'
      };
    } catch (error) {
      console.error('OpenAI API error:', error);
      
      // Check if it's a quota error (429) or other issues
      if (error.status === 429 || error.message?.includes('quota') || error.message?.includes('exceeded')) {
        console.log('OpenAI quota exceeded, trying DeepSeek...');
        
        // Try DeepSeek as fallback
        const deepSeek = getDeepSeekClient();
        if (deepSeek) {
          try {
            const completion = await deepSeek.chat.completions.create({
              model: 'deepseek-chat',
              messages: messages,
              max_tokens: 500,
              temperature: 0.7,
            });

            return {
              text: completion.choices[0].message.content,
              tokens_used: completion.usage?.total_tokens || 0,
              provider: 'DeepSeek'
            };
          } catch (deepSeekError) {
            console.error('DeepSeek API error:', deepSeekError);
          }
        }
      }
    }
  }

  // If both OpenAI and DeepSeek fail, try DeepSeek anyway (in case OpenAI isn't configured)
  const deepSeek = getDeepSeekClient();
  if (deepSeek) {
    try {
      console.log('Trying DeepSeek as primary provider...');
      const completion = await deepSeek.chat.completions.create({
        model: 'deepseek-chat',
        messages: messages,
        max_tokens: 500,
        temperature: 0.7,
      });

      return {
        text: completion.choices[0].message.content,
        tokens_used: completion.usage?.total_tokens || 0,
        provider: 'DeepSeek'
      };
    } catch (error) {
      console.error('DeepSeek API error:', error);
    }
  }

  // Final fallback - indicate service is temporarily unavailable
  console.log('Both AI providers failed - returning service unavailable message');
  return {
    text: `Sorry ${user.firstName || 'there'}, our AI trainer is temporarily unavailable due to server maintenance. Please try again in a few minutes. If the issue persists, feel free to contact our support team.`,
    tokens_used: 0,
    provider: 'ServiceUnavailable',
    error: true
  };
};



/**
 * Delete AI chat
 */
export const deleteAIChat = async (req, res) => {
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

    let result;

    // Handle special "ai-trainer" identifier
    if (chatId === 'ai-trainer') {
      // Archive the most recent AI chat for this user
      result = await AIChat.findOneAndUpdate(
        {
          user_id: user._id,
          status: 'active'
        },
        {
          status: 'archived'
        },
        { sort: { created_at: -1 } }
      );
    } else {
      // Handle regular chat ID lookup
      result = await AIChat.findOneAndUpdate(
        {
          chat_id: chatId,
          user_id: user._id
        },
        {
          status: 'archived'
        }
      );
    }

    if (!result) {
      return res.status(404).json({
        success: false,
        message: 'AI chat not found or access denied'
      });
    }

    res.json({
      success: true,
      message: 'AI chat archived successfully'
    });
  } catch (error) {
    console.error('Error archiving AI chat:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to archive AI chat',
      error: error.message
    });
  }
}; 