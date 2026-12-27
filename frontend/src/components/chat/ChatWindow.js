import React, { useState, useEffect, useRef } from 'react';
import { useAuth } from '@clerk/clerk-react';
import { useUser as useAppUser } from '../../contexts/UserContext';
import useAuthenticatedApi from '../../hooks/useAuthenticatedApi';
import socketService from '../../services/socketService';

const ChatWindow = ({ chat, onClose, onChatUpdate }) => {
  const { user } = useAuth();
  const { user: appUser } = useAppUser();
  const { apiService, isAuthenticated } = useAuthenticatedApi();
  const [messages, setMessages] = useState([]);
  const [inputMessage, setInputMessage] = useState('');
  const [otherUserTyping, setOtherUserTyping] = useState(false);
  const [typingTimeout, setTypingTimeout] = useState(null);
  const messagesEndRef = useRef(null);

  // Update actual chat ID when chat prop changes
  useEffect(() => {
    // no-op for non-AI chats
  }, [chat?.id]);

  useEffect(() => {
    if (chat && isAuthenticated) {
      setOtherUserTyping(false);
      loadMessages();
    }
  }, [chat, isAuthenticated]);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  // Fallback polling: if socket is not connected, refresh messages every 30s
  useEffect(() => {
    if (!chat?.id || !isAuthenticated) return;
    let intervalId;
    const startPolling = () => {
      intervalId = setInterval(async () => {
        try {
          const isConnected = typeof socketService.isSocketConnected === 'function'
            ? socketService.isSocketConnected()
            : false;
          if (!isConnected && document.visibilityState === 'visible') {
            await loadMessages();
          }
        } catch (e) {
          // swallow polling errors
        }
      }, 30000);
    };

    startPolling();
    return () => {
      if (intervalId) clearInterval(intervalId);
    };
  }, [chat?.id, isAuthenticated]);

  // Join/leave socket room for trainer chats so room-scoped events are received
  useEffect(() => {
    if (chat?.id) {
      const chatId = chat.booking._id;
      let isCancelled = false;

      const attemptJoin = (attempt = 0) => {
        if (isCancelled) return;
        const isConnected = typeof socketService.isSocketConnected === 'function'
          ? socketService.isSocketConnected()
          : false;
        if (isConnected) {
          socketService.joinChat(chatId);
          if (typeof socketService.getOnlineUsers === 'function') {
            socketService.getOnlineUsers(chatId);
          }
        } else if (attempt < 10) {
          setTimeout(() => attemptJoin(attempt + 1), 500);
        }
      };

      attemptJoin(0);

      return () => {
        isCancelled = true;
        socketService.leaveChat(chatId);
      };
    }
  }, [chat?.id, chat?.type]);

  // WebSocket events for trainer chats
  useEffect(() => {
    if (chat?.id) {
      const chatId = chat.booking.id;
      
      // const handleTypingStatus = (data) => {
      //   if (data.chatId === chatId && String(data.userId) !== String(appUser?.id)) {
      //     setOtherUserTyping(data.typing);
          
      //     // Auto-clear typing indicator after 3 seconds
      //     if (data.typing) {
      //       setTimeout(() => {
      //         setOtherUserTyping(false);
      //       }, 3000);
      //     }
      //   }
      // };

      const handleMessageDelivered = (data) => {
        if (data.chatId === chatId) {
          setMessages(prev => prev.map(msg => 
            msg.id === data.messageId 
              ? { ...msg, status: 'delivered' }
              : msg
          ));
        }
      };

      const handleMessageRead = (data) => {
        if (data.chatId === chatId) {
          setMessages(prev => prev.map(msg => 
            msg.id === data.messageId 
              ? { ...msg, status: 'read' }
              : msg
          ));
        }
      };

      const handleNewMessage = (data) => {
        if (data.chatId !== chatId || !data.message) return;
        const isFromCurrentUser = String(data.message.sender_id) === String(appUser?.id);

        // Append to UI if not already present
        setMessages(prev => {
          const exists = prev.some(m => m.id === data.message._id);
          if (exists) return prev;
          const formatted = {
            id: data.message._id,
            sender: isFromCurrentUser ? 'user' : 'other',
            text: data.message.message || data.message.text,
            timestamp: data.message.timestamp || new Date().toISOString(),
            status: data.message.status || 'sent'
          };
          return [...prev, formatted];
        });

        // Auto-mark as read for messages not from current user
        if (!isFromCurrentUser) {
          setTimeout(() => {
            debugger;
            apiService
              .put(`/api/chat/${chatId}/messages/${data.message._id}/read`)
              .catch(error => console.error('Error marking message as read:', error));
          }, 1500);
        }
      };

      // socketService.on('typing_status', handleTypingStatus);
      socketService.on('message_delivered', handleMessageDelivered);
      socketService.on('message_read', handleMessageRead);
      socketService.on('new_message', handleNewMessage);

      return () => {
        // socketService.off('typing_status', handleTypingStatus);
        socketService.off('message_delivered', handleMessageDelivered);
        socketService.off('message_read', handleMessageRead);
        socketService.off('new_message', handleNewMessage);
      };
    }
  }, [chat?.id, chat?.type, user?.id]);

  // Cleanup typing timeout on unmount
  useEffect(() => {
    return () => {
      if (typingTimeout) {
        clearTimeout(typingTimeout);
      }
    };
  }, [typingTimeout]);

  // Safety check: return early if chat is not provided
  if (!chat) {
    return (
      <div className="flex-1 flex items-center justify-center bg-gray-50">
        <div className="text-center text-gray-500">
          <p>No chat selected</p>
        </div>
      </div>
    );
  }

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const loadMessages = async () => {
    if (!isAuthenticated) {
      return;
    }
    
    try {
      if (chat?.id) {
        try {
          const bookingId = chat.booking._id;
          const chatId = chat.id;
          // Ensure chat exists
          await apiService.post('/api/chat', { bookingId: bookingId });
          // Fetch messages
          const response = await apiService.get(`/api/chat/${chatId}/messages`);
          if (response.success && Array.isArray(response.data)) {
            const formattedMessages = response.data.map(msg => {
              const senderLabel = typeof msg.sender === 'string'
                ? (msg.sender === 'user' ? 'user' : 'other')
                : (String(msg.sender_id) === String(appUser?.id) ? 'user' : 'other');
              return {
                id: msg._id,
                sender: senderLabel,
                text: msg.message || msg.text,
                timestamp: msg.timestamp || msg.createdAt,
                status: msg.status || 'sent'
              };
            });
            setMessages(formattedMessages);
            return;
          }
        } catch (error) {
          console.error('Error loading trainer chat:', error);
        }
        // Fallback welcome
        const welcomeMessage = getWelcomeMessage();
        setMessages([welcomeMessage]);
      }
    } catch (error) {
      console.error('Error loading messages:', error);
      // Fallback to welcome message
      const welcomeMessage = getWelcomeMessage();
      setMessages([welcomeMessage]);
      await recordMessage(welcomeMessage);
    }
  };

  const getWelcomeMessage = () => ({
    id: Date.now(),
    sender: 'trainer',
    text: `Hi ${user?.firstName || 'there'}! I'm looking forward to our session on ${new Date(chat.booking.sessionDate).toLocaleDateString()}. Feel free to ask me any questions about our upcoming workout!`,
    timestamp: new Date().toISOString()
  });

  const recordMessage = async () => {
    // No local storage persistence for trainer chats
  };

  // No AI response handling anymore

  const handleSendMessage = async () => {
    if (!inputMessage.trim() || !isAuthenticated) return;

    const userMessage = {
      id: Date.now(),
      sender: 'user',
      text: inputMessage,
      timestamp: new Date().toISOString(),
      status: 'sent'
    };

    setMessages(prev => [...prev, userMessage]);
    recordMessage(userMessage);
    setInputMessage('');

    if (chat?.id) {
      try {
         const chatId = chat.id;
         await apiService.post(`/api/chat/${chatId}/messages`, {
           message: inputMessage,
           message_type: 'text'
         });
         // Reload messages to get the updated conversation
         await loadMessages();
      } catch (error) {
        console.error('Error sending trainer message:', error);
        // Remove the message from UI if sending failed
        setMessages(prev => prev.filter(msg => msg.id !== userMessage.id));
      }
    }
  };

  const handleInputChange = (e) => {
    setInputMessage(e.target.value);
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter') {
      handleSendMessage();
    }
  };

  const getSenderName = (sender) => (sender === 'user' ? 'You' : chat.name);

  const getSenderAvatar = (sender) => (sender === 'user' ? (user?.firstName?.charAt(0) || 'U') : chat.avatar);

  const getSenderBgColor = (sender) => {
    if (sender === 'user') return 'bg-green-600';
    return 'bg-gray-600';
  };

  const getMessageBgColor = (sender) => {
    if (sender === 'user') return 'bg-green-600 text-white';
    return 'bg-gray-100 text-gray-800';
  };

  const getStatusIcon = (status, sender) => {
    // Only show status for user's own messages
    if (sender !== 'user') return null;
    
    switch (status) {
      case 'sent':
        return (
          <svg className="w-4 h-4 text-gray-400" fill="currentColor" viewBox="0 0 20 20">
            <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
          </svg>
        );
      case 'delivered':
        return (
          <div className="flex">
            <svg className="w-4 h-4 text-gray-400" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
            </svg>
            <svg className="w-4 h-4 text-gray-400 -ml-1" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
            </svg>
          </div>
        );
      case 'read':
        return (
          <div className="flex">
            <svg className="w-4 h-4 text-green-500" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
            </svg>
            <svg className="w-4 h-4 text-green-500 -ml-1" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
            </svg>
          </div>
        );
      default:
        return null;
    }
  };

  return (
    <div className="flex flex-col w-full h-full">
      {/* Header */}
      <div className="p-4 border-b bg-white">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className={`w-10 h-10 rounded-full flex items-center justify-center ${getSenderBgColor('trainer')}`}>
              <span className="text-white font-medium">
                {getSenderAvatar('trainer')}
              </span>
            </div>
            <div>
              <h3 className="font-medium text-gray-900">{chat.name}</h3>
              <p className="text-sm text-gray-600">{chat.description}</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 lg:hidden"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 w-full space-y-4">
        {messages.map((message) => (
          <div
            key={message.id}
            className={`flex w-full ${message.sender === 'user' ? 'justify-end' : 'justify-start'}`}
          >
                      <div className={`max-w-[70%] p-3 rounded-lg ${getMessageBgColor(message.sender)}`}>
            <div className="flex items-center space-x-2 mb-1">
              <span className="text-xs font-medium opacity-75">
                {getSenderName(message.sender)}
              </span>
              <span className="text-xs opacity-50">
                {new Date(message.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
              </span>
            </div>
            <div className="flex items-end justify-between">
              <p className="text-sm flex-1">{message.text}</p>
              {chat.type !== 'ai' && (
                <div className="ml-2 flex-shrink-0">
                  {getStatusIcon(message.status, message.sender)}
                </div>
              )}
            </div>
          </div>
          </div>
        ))}
        
        {otherUserTyping && (
          <div className="flex justify-start">
            <div className="bg-gray-100 p-3 rounded-lg">
              <div className="flex items-center space-x-2">
                <span className="text-xs text-gray-500">
                  {`${getSenderName('trainer')} is typing...`}
                </span>
                <div className="flex space-x-1">
                  <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce"></div>
                  <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0.1s' }}></div>
                  <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
                </div>
              </div>
            </div>
          </div>
        )}
        
        <div ref={messagesEndRef} />
      </div>

      {/* Input */}
      <div className="p-4 border-t bg-white">
        <div className="flex space-x-2">
          <input
            type="text"
            value={inputMessage}
            onChange={handleInputChange}
            onKeyPress={handleKeyPress}
            placeholder={`Message ${chat.name}...`}
            className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent"
          />
          <button
            onClick={handleSendMessage}
            disabled={!inputMessage.trim()}
            className="px-6 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            Send
          </button>
        </div>
      </div>
    </div>
  );
};

export default ChatWindow;