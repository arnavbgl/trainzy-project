import React, { createContext, useContext, useEffect, useState, useRef } from 'react';
import { useAuth } from '@clerk/clerk-react';
import socketService from '../../services/socketService';

const ChatContext = createContext();

export const useChat = () => {
  const context = useContext(ChatContext);
  if (!context) {
    throw new Error('useChat must be used within a ChatProvider');
  }
  return context;
};

export const ChatProvider = ({ children }) => {
  const { isSignedIn, getToken } = useAuth();
  const [isConnected, setIsConnected] = useState(false);
  const [connectionError, setConnectionError] = useState(null);
  const connectionAttemptRef = useRef(false);

  // Connect to WebSocket when user is authenticated (prevent duplicate attempts)
  useEffect(() => {
    if (isSignedIn && !isConnected && !connectionAttemptRef.current) {
      connectToSocket();
    } else if (!isSignedIn && isConnected) {
      disconnectFromSocket();
    }

    return () => {
      disconnectFromSocket();
    };
  }, [isSignedIn]);

  const connectToSocket = async () => {
    if (connectionAttemptRef.current) return; // Prevent duplicate connection attempts
    
    try {
      connectionAttemptRef.current = true;
      const token = await getToken();
      if (token) {
        await socketService.connect(token);
        setIsConnected(true);
        setConnectionError(null);
      }
    } catch (error) {
      console.error('Failed to connect to socket:', error);
      setConnectionError(error.message);
      setIsConnected(false);
    } finally {
      connectionAttemptRef.current = false;
    }
  };

  const disconnectFromSocket = () => {
    socketService.disconnect();
    setIsConnected(false);
    setConnectionError(null);
  };

  // Setup socket event listeners
  useEffect(() => {
    if (!isConnected) return;

    const handleConnect = () => {
      setIsConnected(true);
      setConnectionError(null);
    };

    const handleDisconnect = () => {
      setIsConnected(false);
    };

    const handleError = (data) => {
      setConnectionError(data.error);
    };

    const handleReconnected = () => {
      setIsConnected(true);
      setConnectionError(null);
    };

    const handleReconnectFailed = () => {
      setIsConnected(false);
      setConnectionError('Failed to reconnect to chat server');
    };

    socketService.on('socket_connected', handleConnect);
    socketService.on('socket_disconnected', handleDisconnect);
    socketService.on('socket_error', handleError);
    socketService.on('socket_reconnected', handleReconnected);
    socketService.on('socket_reconnect_failed', handleReconnectFailed);

    return () => {
      socketService.off('socket_connected', handleConnect);
      socketService.off('socket_disconnected', handleDisconnect);
      socketService.off('socket_error', handleError);
      socketService.off('socket_reconnected', handleReconnected);
      socketService.off('socket_reconnect_failed', handleReconnectFailed);
    };
  }, [isConnected]);

  const value = {
    isConnected,
    connectionError,
    connect: connectToSocket,
    disconnect: disconnectFromSocket,
    joinChat: socketService.joinChat.bind(socketService),
    leaveChat: socketService.leaveChat.bind(socketService),
    sendTypingStatus: socketService.sendTypingStatus?.bind(socketService) || socketService.startTyping?.bind(socketService),
    on: socketService.on.bind(socketService),
    off: socketService.off.bind(socketService),
    emit: socketService.emit?.bind(socketService)
  };

  return (
    <ChatContext.Provider value={value}>
      {children}
    </ChatContext.Provider>
  );
};

export default ChatProvider;