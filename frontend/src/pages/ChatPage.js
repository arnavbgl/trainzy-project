import React, { useState, useEffect } from 'react';
import { useAuth } from '@clerk/clerk-react';
import useAuthenticatedApi from '../hooks/useAuthenticatedApi';
import ChatList from '../components/chat/ChatList';
import ChatWindow from '../components/chat/ChatWindow';

const ChatPage = () => {
  const { user, isSignedIn } = useAuth();
  const { apiService } = useAuthenticatedApi();
  const [selectedChat, setSelectedChat] = useState(null);
  const [chatParticipants, setChatParticipants] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (isSignedIn) {
      fetchChatParticipants();
    }
  }, [isSignedIn]);

  const fetchChatParticipants = async () => {
    try {
      setLoading(true);
      
      // Try to get chat participants first
      try {
        const chatResponse = await apiService.getUserChats();
        
        if (chatResponse.success && chatResponse.data.all_participants && chatResponse.data.all_participants.length > 0) {
          // Use the consolidated participants data that groups multiple bookings per person
          const participants = chatResponse.data.all_participants;
          setChatParticipants(participants);
          return;
        }
      } catch (chatError) {
        console.warn('Chat API failed, falling back to bookings:', chatError);
      }
      
      // Fallback: get bookings and deduplicate by trainer/client
      const bookingsResponse = await apiService.getUserBookings();
      
      if (bookingsResponse.success) {
        // Deduplicate bookings by trainer/client
        const participantsMap = new Map();
        
        bookingsResponse.data.forEach(booking => {
          let participantKey, participant;
          
          // Determine if current user is client or trainer in this booking
          if (booking.userId?._id) {
            // User is client, other participant is trainer
            participantKey = booking.trainerId?._id || booking.trainerId;
            participant = {
              _id: participantKey,
              name: booking.trainerId?.name || 'Trainer',
              role: 'trainer',
              bookings: [],
              lastSessionDate: booking.sessionDate
            };
          } else {
            // User is trainer, other participant is client  
            participantKey = booking.userId?._id;
            participant = {
              _id: participantKey,
              name: `${booking.userId?.firstName || ''} ${booking.userId?.lastName || ''}`.trim() || 'Client',
              firstName: booking.userId?.firstName,
              lastName: booking.userId?.lastName,
              role: 'user',
              bookings: [],
              lastSessionDate: booking.sessionDate
            };
          }
          
          if (participantKey && !participantsMap.has(participantKey)) {
            participantsMap.set(participantKey, participant);
          }
          
          // Add this booking to the participant
          if (participantKey && participantsMap.has(participantKey)) {
            const existingParticipant = participantsMap.get(participantKey);
            existingParticipant.bookings.push(booking);
            
            // Update last session date if this booking is more recent
            if (new Date(booking.sessionDate) > new Date(existingParticipant.lastSessionDate)) {
              existingParticipant.lastSessionDate = booking.sessionDate;
            }
          }
        });
        
        const deduplicatedParticipants = Array.from(participantsMap.values());
        setChatParticipants(deduplicatedParticipants);
      }
    } catch (error) {
      console.error('Error fetching chat participants:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleChatSelect = (chatData) => {
    setSelectedChat(chatData);
  };

  const handleCloseChat = () => {
    setSelectedChat(null);
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-green-500"></div>
      </div>
    );
  }

  if (!isSignedIn) {
    return (
      <div className="flex justify-center items-center h-screen">
        <div className="text-center">
          <p className="text-gray-500">Please log in to access chat</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-screen bg-gray-50">
      {/* Left Panel - Chat List */}
      <div className={`w-1/3 bg-white border-r border-gray-200 ${selectedChat ? 'hidden md:block' : ''}`}>
        <ChatList
          onChatSelect={handleChatSelect}
          selectedChat={selectedChat}
          userBookings={chatParticipants}
        />
      </div>

      {/* Right Panel - Chat Window */}
      <div className={`flex-1 ${!selectedChat ? 'hidden md:flex' : 'flex'}`}>
        {selectedChat ? (
          <ChatWindow
            chat={selectedChat}
            onClose={handleCloseChat}
          />
        ) : (
          <div className="flex-1 flex items-center justify-center">
            <div className="text-center px-4">
              <div className="w-16 h-16 bg-gray-200 rounded-full flex items-center justify-center mx-auto mb-4">
                <svg className="w-8 h-8 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 10h8M8 14h6M5 21l2.5-2.5H19a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 002 2z" />
                </svg>
              </div>
              <h3 className="text-lg font-medium text-gray-900 mb-2">Select a trainer conversation</h3>
              <p className="text-gray-500 text-sm max-w-sm">
                Choose a trainer conversation from the list to start messaging. For AI assistance, use the AI coach icon in the header.
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default ChatPage;