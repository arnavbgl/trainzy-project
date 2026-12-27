import React from 'react';
import { useAuth } from '@clerk/clerk-react';
import { useUser } from '../../contexts/UserContext';

const ChatList = ({ onChatSelect, selectedChat, userBookings }) => {
  const { user: authUser } = useAuth();
  const { user } = useUser();

  // AI Trainer chat is now handled by separate AIChatIcon in header

  const handlePersonSelect = (participant, latestBooking) => {
    // Generate chat_id based on user IDs (sorted for consistency)
    const currentUserId = user._id;
    const otherUserId = participant._id;
    const sortedIds = [currentUserId, otherUserId].sort();
    const chatId = `${sortedIds[0]}_${sortedIds[1]}`;
    
    if (participant.role === 'trainer') {
      // Current user is the client → show trainer info
      onChatSelect({
        id: chatId, // Use relationship-based chat ID
        type: 'trainer',
        name: participant.name,
        avatar: participant.name?.charAt(0) || 'T',
        description: `${participant.bookings.length} session${participant.bookings.length > 1 ? 's' : ''} - Latest: ${new Date(participant.lastSessionDate).toLocaleDateString()}`,
        booking: latestBooking,
        participant: participant,
        userId: currentUserId,
        trainerId: otherUserId
      });
    } else {
      // Current user is the trainer → show client info
      onChatSelect({
        id: chatId, // Use relationship-based chat ID
        type: 'client', 
        name: participant.name,
        avatar: participant.firstName?.charAt(0) || participant.name?.charAt(0) || 'C',
        description: `${participant.bookings.length} session${participant.bookings.length > 1 ? 's' : ''} - Latest: ${new Date(participant.lastSessionDate).toLocaleDateString()}`,
        booking: latestBooking,
        participant: participant,
        userId: otherUserId,
        trainerId: currentUserId
      });
    }
  };

  const isSelected = (participant) => {
    if (!selectedChat || !user) return false;
    
    // Generate chat_id for this participant to compare with selected chat
    const currentUserId = user._id;
    const otherUserId = participant._id;
    const sortedIds = [currentUserId, otherUserId].sort();
    const chatId = `${sortedIds[0]}_${sortedIds[1]}`;
    
    return selectedChat.id === chatId;
  };
  
  // Debug logging
  
  // Group participants by role
  const trainers = userBookings.filter(p => p.role === 'trainer');
  const clients = userBookings.filter(p => p.role === 'user');
  

  // Check if user is a trainer
  const isTrainer = user?.isTrainer || user?.userType === 'trainer';

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="p-4 border-b bg-gray-50">
        <h2 className="text-lg font-semibold text-gray-900">Trainer Chats</h2>
        <p className="text-sm text-gray-600">
          {isTrainer 
            ? "Chat with your clients or trainers you've booked"
            : "Chat with your booked trainers"
          }
        </p>
      </div>

      {/* Chat List */}
      <div className="flex-1 overflow-y-auto">

        {/* Client Chats (for trainers) */}
        {clients.length > 0 && (
          <>
            <div className="p-3 bg-gray-100">
              <h4 className="text-sm font-medium text-gray-700">Your Clients ({clients.length})</h4>
            </div>
            {clients.map((participant) => {
              const latestBooking = participant.bookings.reduce((latest, current) => 
                new Date(current.sessionDate) > new Date(latest.sessionDate) ? current : latest
              );
              
              return (
                <div
                  key={participant._id}
                  onClick={() => handlePersonSelect(participant, latestBooking)}
                  className={`p-4 border-b cursor-pointer hover:bg-gray-50 ${
                    isSelected(participant) ? 'bg-green-50 border-r-4 border-green-500' : ''
                  }`}
                >
                  <div className="flex items-center space-x-3">
                    <div className="w-12 h-12 bg-purple-600 rounded-full flex items-center justify-center">
                      <span className="text-white text-lg font-medium">
                        {participant.firstName?.charAt(0) || participant.name?.charAt(0) || 'C'}
                      </span>
                    </div>
                    <div className="flex-1">
                      <h3 className="font-medium text-gray-900">
                        {participant.name || `${participant.firstName || ''} ${participant.lastName || ''}`.trim() || 'Client'}
                      </h3>
                      <p className="text-sm text-gray-600">
                        {participant.bookings.length} session{participant.bookings.length > 1 ? 's' : ''} booked
                      </p>
                      <p className="text-xs text-gray-500 mt-1">
                        Latest: {new Date(participant.lastSessionDate).toLocaleDateString()}
                      </p>
                    </div>
                  </div>
                </div>
              );
            })}
          </>
        )}

        {/* Trainer Chats */}
        {trainers.length > 0 && (
          <>
            <div className="p-3 bg-gray-100">
              <h4 className="text-sm font-medium text-gray-700">
                {isTrainer ? 'Trainers You Booked' : 'Your Trainers'} ({trainers.length})
              </h4>
            </div>
            {trainers.map((participant) => {
              const latestBooking = participant.bookings.reduce((latest, current) => 
                new Date(current.sessionDate) > new Date(latest.sessionDate) ? current : latest
              );
              
              return (
                <div
                  key={participant._id}
                  onClick={() => handlePersonSelect(participant, latestBooking)}
                  className={`p-4 border-b cursor-pointer hover:bg-gray-50 ${
                    isSelected(participant) ? 'bg-green-50 border-r-4 border-green-500' : ''
                  }`}
                >
                  <div className="flex items-center space-x-3">
                    <div className="w-12 h-12 bg-blue-600 rounded-full flex items-center justify-center">
                      <span className="text-white text-lg font-medium">
                        {participant.name?.charAt(0) || 'T'}
                      </span>
                    </div>
                    <div className="flex-1">
                      <h3 className="font-medium text-gray-900">
                        {participant.name || 'Trainer'}
                      </h3>
                      <p className="text-sm text-gray-600">
                        {participant.bookings.length} session{participant.bookings.length > 1 ? 's' : ''} booked
                      </p>
                      <p className="text-xs text-gray-500 mt-1">
                        Latest: {new Date(participant.lastSessionDate).toLocaleDateString()}
                      </p>
                    </div>
                  </div>
                </div>
              );
            })}
          </>
        )}

        {/* Empty state only when both clients and trainers are empty */}
        {trainers.length === 0 && clients.length === 0 && (
          <div className="p-4 text-center">
            <div className="text-gray-400 mb-2">
              <svg className="w-12 h-12 mx-auto" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197m13.5-9a2.5 2.5 0 11-5 0 2.5 2.5 0 015 0z" />
              </svg>
            </div>
            <p className="text-sm text-gray-600 mb-2">No chats available</p>
            <p className="text-xs text-gray-500">
              {isTrainer ? 'Book sessions or wait for client bookings' : 'Book a session to chat with trainers'}
            </p>
          </div>
        )}
      </div>
    </div>
  );
};

export default ChatList;