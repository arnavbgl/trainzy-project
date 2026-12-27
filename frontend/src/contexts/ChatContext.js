import React, { createContext, useContext, useReducer, useEffect, useCallback } from 'react';
import { useAuth } from '@clerk/clerk-react';
import chatService from '../services/chatService';
import socketService from '../services/socketService';

// Initial state
const initialState = {
  chats: [],
  activeChat: null,
  messages: {},
  unreadCount: 0,
  onlineUsers: {},
  typingUsers: {},
  loading: false,
  error: null,
  isSocketConnected: false
};

// Actions
const ACTIONS = {
  SET_LOADING: 'SET_LOADING',
  SET_ERROR: 'SET_ERROR',
  SET_CHATS: 'SET_CHATS',
  SET_ACTIVE_CHAT: 'SET_ACTIVE_CHAT',
  SET_MESSAGES: 'SET_MESSAGES',
  ADD_MESSAGE: 'ADD_MESSAGE',
  UPDATE_MESSAGE_STATUS: 'UPDATE_MESSAGE_STATUS',
  SET_UNREAD_COUNT: 'SET_UNREAD_COUNT',
  SET_ONLINE_USERS: 'SET_ONLINE_USERS',
  SET_TYPING_USERS: 'SET_TYPING_USERS',
  SET_SOCKET_CONNECTED: 'SET_SOCKET_CONNECTED',
  MARK_MESSAGES_READ: 'MARK_MESSAGES_READ',
  UPDATE_CHAT_SUMMARY: 'UPDATE_CHAT_SUMMARY'
};

// Reducer
const chatReducer = (state, action) => {
  switch (action.type) {
    case ACTIONS.SET_LOADING:
      return { ...state, loading: action.payload };
    
    case ACTIONS.SET_ERROR:
      return { ...state, error: action.payload, loading: false };
    
    case ACTIONS.SET_CHATS:
      return { ...state, chats: action.payload, loading: false };
    
    case ACTIONS.SET_ACTIVE_CHAT:
      return { ...state, activeChat: action.payload };
    
    case ACTIONS.SET_MESSAGES:
      return {
        ...state,
        messages: {
          ...state.messages,
          [action.payload.chatId]: action.payload.messages
        }
      };
    
    case ACTIONS.ADD_MESSAGE:
      const { chatId, message } = action.payload;
      const currentMessages = state.messages[chatId] || [];
      return {
        ...state,
        messages: {
          ...state.messages,
          [chatId]: [...currentMessages, message]
        }
      };
    
    case ACTIONS.UPDATE_MESSAGE_STATUS:
      const { chatId: msgChatId, messageId, status } = action.payload;
      const messagesForChat = state.messages[msgChatId] || [];
      const updatedMessages = messagesForChat.map(msg =>
        msg._id === messageId ? { ...msg, status } : msg
      );
      return {
        ...state,
        messages: {
          ...state.messages,
          [msgChatId]: updatedMessages
        }
      };
    
    case ACTIONS.SET_UNREAD_COUNT:
      return { ...state, unreadCount: action.payload };
    
    case ACTIONS.SET_ONLINE_USERS:
      return {
        ...state,
        onlineUsers: {
          ...state.onlineUsers,
          [action.payload.chatId]: action.payload.users
        }
      };
    
    case ACTIONS.SET_TYPING_USERS:
      return {
        ...state,
        typingUsers: {
          ...state.typingUsers,
          [action.payload.chatId]: action.payload.users
        }
      };
    
    case ACTIONS.SET_SOCKET_CONNECTED:
      return { ...state, isSocketConnected: action.payload };
    
    case ACTIONS.MARK_MESSAGES_READ:
      const readChatId = action.payload.chatId;
      const readMessages = state.messages[readChatId] || [];
      const markedReadMessages = readMessages.map(msg =>
        msg.status !== 'read' ? { ...msg, status: 'read' } : msg
      );
      return {
        ...state,
        messages: {
          ...state.messages,
          [readChatId]: markedReadMessages
        }
      };
    
    case ACTIONS.UPDATE_CHAT_SUMMARY:
      return {
        ...state,
        chats: state.chats.map(chat =>
          chat.chat_id === action.payload.chatId
            ? { ...chat, ...action.payload.updates }
            : chat
        )
      };
    
    default:
      return state;
  }
};

// Context
const ChatContext = createContext();

// Provider component
export const ChatProvider = ({ children }) => {
  const [state, dispatch] = useReducer(chatReducer, initialState);
  const { getToken, isSignedIn, user } = useAuth();

  // Setup socket event listeners
  const setupSocketListeners = useCallback(() => {
    if (!user?.id) return;
    // Connection events
    socketService.on('socket_connected', () => {
      dispatch({ type: ACTIONS.SET_SOCKET_CONNECTED, payload: true });
    });

    socketService.on('socket_disconnected', () => {
      dispatch({ type: ACTIONS.SET_SOCKET_CONNECTED, payload: false });
    });

    // Chat events
    socketService.on('new_message', (data) => {
      const { chatId, message, chat_info } = data;
      dispatch({
        type: ACTIONS.ADD_MESSAGE,
        payload: { chatId, message }
      });
      
      // Update chat summary
      if (chat_info) {
        dispatch({
          type: ACTIONS.UPDATE_CHAT_SUMMARY,
          payload: {
            chatId,
            updates: {
              last_message: chat_info.last_message,
              total_messages: chat_info.total_messages,
              unread_count: chat_info.unread_count
            }
          }
        });
      }
    });

    socketService.on('message_status_update', (data) => {
      const { messageId, status } = data;
      // Find which chat this message belongs to
      Object.keys(state.messages).forEach(chatId => {
        const hasMessage = state.messages[chatId].find(msg => msg._id === messageId);
        if (hasMessage) {
          dispatch({
            type: ACTIONS.UPDATE_MESSAGE_STATUS,
            payload: { chatId, messageId, status }
          });
        }
      });
    });

    socketService.on('messages_read', (data) => {
      const { chatId, unread_count } = data;
      dispatch({
        type: ACTIONS.MARK_MESSAGES_READ,
        payload: { chatId }
      });
      
      // Update unread count
      if (unread_count !== undefined) {
        const userRole = user?.publicMetadata?.role || 'user';
        const newUnreadCount = userRole === 'user' ? unread_count.user : unread_count.trainer;
        dispatch({ type: ACTIONS.SET_UNREAD_COUNT, payload: newUnreadCount });
      }
    });

    socketService.on('user_typing', (data) => {
      const { chatId, userId, typing, userName } = data;
      const currentTyping = state.typingUsers[chatId] || [];
      
      if (typing) {
        if (!currentTyping.find(u => u.userId === userId)) {
          dispatch({
            type: ACTIONS.SET_TYPING_USERS,
            payload: {
              chatId,
              users: [...currentTyping, { userId, userName }]
            }
          });
        }
      } else {
        dispatch({
          type: ACTIONS.SET_TYPING_USERS,
          payload: {
            chatId,
            users: currentTyping.filter(u => u.userId !== userId)
          }
        });
      }
    });

    socketService.on('online_users', (data) => {
      const { chatId, onlineUsers } = data;
      dispatch({
        type: ACTIONS.SET_ONLINE_USERS,
        payload: { chatId, users: onlineUsers }
      });
    });

    socketService.on('user_online', (data) => {
      const { userId, userName } = data;
    });

    socketService.on('user_offline', (data) => {
      const { userId, userName } = data;
    });
  }, [user?.id]);

  // Initialize socket connection
  useEffect(() => {
    if (isSignedIn && user) {
      const initializeSocket = async () => {
        try {
          const token = await getToken();
          socketService.connect(token);
          
          // Setup socket event listeners
          setupSocketListeners();
          
        } catch (error) {
          console.error('Error initializing socket:', error);
          dispatch({ type: ACTIONS.SET_ERROR, payload: 'Failed to connect to chat server' });
        }
      };

      initializeSocket();
    }

    return () => {
      socketService.disconnect();
    };
  }, [isSignedIn, user, getToken, setupSocketListeners]);

  // Load chat summary for badge
  const loadChatSummary = useCallback(async () => {
    try {
      const response = await chatService.getChatSummary();
      if (response.success) {
        dispatch({ type: ACTIONS.SET_UNREAD_COUNT, payload: response.data.total_unread });
      } else {
      }
    } catch (error) {
      console.error('Error loading chat summary:', error);
    }
  }, []);

  // Load user chats
  const loadChats = useCallback(async () => {
    try {
      dispatch({ type: ACTIONS.SET_LOADING, payload: true });
      const response = await chatService.getUserChats(user?.id);
      if (response.success) {
        dispatch({ type: ACTIONS.SET_CHATS, payload: response.data });
      }
    } catch (error) {
      console.error('Error loading chats:', error);
      dispatch({ type: ACTIONS.SET_ERROR, payload: 'Failed to load chats' });
    } finally {
      dispatch({ type: ACTIONS.SET_LOADING, payload: false });
    }
  }, [user?.id]);

  // Load specific chat
  const loadChat = useCallback(async (chatId) => {
    try {
      dispatch({ type: ACTIONS.SET_LOADING, payload: true });
      const response = await chatService.getChatById(chatId, user?.id);
      if (response.success) {
        const chat = response.data;
        dispatch({ type: ACTIONS.SET_ACTIVE_CHAT, payload: chat });
        dispatch({
          type: ACTIONS.SET_MESSAGES,
          payload: { chatId: chat.chat_id, messages: chat.messages }
        });
        
        // Join socket room
        socketService.joinChat(chatId);
        
        // Mark messages as read
        await markMessagesAsRead(chatId);
      }
    } catch (error) {
      console.error('Error loading chat:', error);
      dispatch({ type: ACTIONS.SET_ERROR, payload: 'Failed to load chat' });
    } finally {
      dispatch({ type: ACTIONS.SET_LOADING, payload: false });
    }
  }, [user?.id]);

  // Send message
  const sendMessage = useCallback(async (chatId, messageContent, messageType = 'text') => {
    try {
      const messageData = {
        chatId,
        senderId: user?.id,
        content: messageContent,
        messageType
      };
      
      const response = await chatService.sendMessage(messageData);
      
      if (response.success) {
        // Message will be added via socket event
        return response.data;
      }
    } catch (error) {
      console.error('Error sending message:', error);
      dispatch({ type: ACTIONS.SET_ERROR, payload: 'Failed to send message' });
      throw error;
    }
  }, [user?.id]);

  // Mark messages as read
  const markMessagesAsRead = useCallback(async (chatId) => {
    try {
      const response = await chatService.markMessagesAsRead(chatId, user?.id);
      if (response.success) {
        dispatch({
          type: ACTIONS.MARK_MESSAGES_READ,
          payload: { chatId }
        });
      }
    } catch (error) {
      console.error('Error marking messages as read:', error);
    }
  }, [user?.id]);

  // Start typing
  const startTyping = useCallback((chatId) => {
    socketService.startTyping(chatId);
  }, []);

  // Stop typing
  const stopTyping = useCallback((chatId) => {
    socketService.stopTyping(chatId);
  }, []);

  // Join chat
  const joinChat = useCallback((chatId) => {
    socketService.joinChat(chatId);
  }, []);

  // Leave chat
  const leaveChat = useCallback((chatId) => {
    socketService.leaveChat(chatId);
  }, []);

  // Create chat for booking
  const createChatForBooking = useCallback(async (bookingId) => {
    try {
      const response = await chatService.createChatForBooking(bookingId);
      if (response.success) {
        // Don't refresh chat list immediately - socket will handle updates
        return response.data;
      }
    } catch (error) {
      console.error('Error creating chat for booking:', error);
      dispatch({ type: ACTIONS.SET_ERROR, payload: 'Failed to create chat' });
      throw error;
    }
  }, []);

  const value = {
    // State
    ...state,
    
    // Actions
    loadChatSummary,
    loadChats,
    loadChat,
    sendMessage,
    markMessagesAsRead,
    startTyping,
    stopTyping,
    joinChat,
    leaveChat,
    createChatForBooking,
    
    // Clear error
    clearError: () => dispatch({ type: ACTIONS.SET_ERROR, payload: null })
  };

  return (
    <ChatContext.Provider value={value}>
      {children}
    </ChatContext.Provider>
  );
};

// Hook to use chat context
export const useChat = () => {
  const context = useContext(ChatContext);
  if (!context) {
    throw new Error('useChat must be used within a ChatProvider');
  }
  return context;
};

export default ChatContext;