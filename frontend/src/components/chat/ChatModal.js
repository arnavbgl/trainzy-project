import React, { useState, useEffect } from 'react';
import ChatList from './ChatList';
import ChatWindow from './ChatWindow';
import { useAuth } from '@clerk/clerk-react';
import chatService from '../../services/chatService';

const ChatModal = ({ onClose, onRefreshSummary }) => {
  const { user } = useAuth();
  const [selectedChat, setSelectedChat] = useState(null);
  const [chatData, setChatData] = useState({
    active_chats: [],
    all_participants: []
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Load chats and upcoming sessions
  const loadData = async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await chatService.getUserChats();
      if (response.success) {
        setChatData(response.data);
      }
    } catch (error) {
      console.error('Error loading chat data:', error);
      setError('Failed to load conversations');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleChatSelect = async (chat) => {
    setSelectedChat(chat);
  };

  const handleChatUpdate = (updatedChat) => {
    setSelectedChat(updatedChat);
  };

  // Handle creating chat for participant
  const handleCreateChatForParticipant = async (participant) => {
    try {
      // Find the most recent booking with this participant
      const latestBooking = participant.bookings.sort((a, b) => new Date(b.sessionDate) - new Date(a.sessionDate))[0];
      
      if (latestBooking) {
        const response = await chatService.createChatForBooking(latestBooking._id);
        if (response.success) {
          // Refresh data and select the new chat
          await loadData();
          setSelectedChat(response.data);
          onRefreshSummary(); // Refresh header badge
        }
      } else {
        setError('No bookings found with this participant');
      }
    } catch (error) {
      console.error('Error creating chat for participant:', error);
      setError('Failed to start conversation');
    }
  };

  // Handle closing chat window (back to list)
  const handleCloseChatWindow = () => {
    setSelectedChat(null);
    loadData(); // Refresh list
    onRefreshSummary(); // Refresh header badge
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg shadow-xl w-full max-w-4xl h-[600px] mx-4 flex overflow-hidden">
        
        {/* Left Panel - Chat List */}
        <div className={`w-1/3 border-r border-gray-200 flex flex-col ${selectedChat ? 'hidden md:flex' : ''}`}>
          {/* Header */}
          <div className="p-4 border-b border-gray-200 bg-gray-50 flex items-center justify-between">
            <h2 className="text-lg font-semibold text-gray-900">Messages</h2>
            <button
              onClick={onClose}
              className="text-gray-400 hover:text-gray-600 transition-colors"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>

          {/* Loading State */}
          {loading && (
            <div className="flex-1 flex items-center justify-center">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-green-600"></div>
            </div>
          )}

          {/* Error State */}
          {error && (
            <div className="flex-1 flex items-center justify-center p-4">
              <div className="text-center">
                <div className="text-red-500 mb-2">
                  <svg className="w-8 h-8 mx-auto" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                </div>
                <p className="text-gray-600 text-sm">{error}</p>
                <button
                  onClick={loadData}
                  className="mt-2 text-green-600 hover:text-green-700 text-sm font-medium"
                >
                  Try again
                </button>
              </div>
            </div>
          )}

          {/* Chat List */}
          {!loading && !error && (
            <div className="flex-1 overflow-hidden">
              <ChatList
                chats={chatData.active_chats}
                allParticipants={chatData.all_participants}
                onChatSelect={handleChatSelect}
                onCreateChatForParticipant={handleCreateChatForParticipant}
                selectedChatId={selectedChat?.id}
              />
            </div>
          )}
        </div>

        {/* Right Panel - Chat Window */}
        <div className={`flex-1 flex bg-red-500 flex-col ${!selectedChat ? 'hidden md:flex' : ''}`}>
          {selectedChat ? (
            <ChatWindow
              chat={selectedChat}
              onClose={handleCloseChatWindow}
              onChatUpdate={handleChatUpdate}
              onMessageSent={() => {
                // Refresh summary when message is sent
                onRefreshSummary();
              }}
            />
          ) : (
            <div className="flex-1 flex items-center justify-center bg-gray-50">
              <div className="text-center px-4">
                <div className="w-16 h-16 bg-gray-200 rounded-full flex items-center justify-center mx-auto mb-4">
                  <svg className="w-8 h-8 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 10h8M8 14h6M5 21l2.5-2.5H19a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 002 2z" />
                  </svg>
                </div>
                <h3 className="text-lg font-medium text-gray-900 mb-2">Select a conversation</h3>
                <p className="text-gray-500 text-sm max-w-sm">
                  {chatData.active_chats.length > 0 
                    ? 'Choose a conversation from the list to start messaging.'
                    : chatData.all_participants.length > 0
                    ? 'Select a trainer to start a conversation.'
                    : 'No conversations available. Book a session to start chatting with a trainer.'
                  }
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Mobile Close Button (when chat is selected) */}
        {selectedChat && (
          <button
            onClick={onClose}
            className="absolute top-4 right-4 md:hidden text-gray-400 hover:text-gray-600 bg-white rounded-full p-2 shadow-lg"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        )}
      </div>
    </div>
  );
};

export default ChatModal;