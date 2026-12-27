import React from 'react';
import { useAuth } from '@clerk/clerk-react';
import { useNavigate } from 'react-router-dom';

const ChatIcon = () => {
  const { isSignedIn } = useAuth();
  const navigate = useNavigate();

  // Don't show icon if user is not signed in
  if (!isSignedIn) {
    return null;
  }

  const handleChatClick = () => {
    navigate('/chat');
  };

  return (
    <>
      {/* Chat Icon Button */}
      <button
        onClick={handleChatClick}
        className="relative p-2 text-gray-600 hover:text-gray-900 focus:outline-none focus:ring-2 focus:ring-green-500 focus:ring-offset-2 rounded-lg transition-colors"
        title="Chat"
      >
        {/* Chat Icon */}
        <svg 
          className="w-6 h-6" 
          fill="none" 
          stroke="currentColor" 
          viewBox="0 0 24 24"
        >
                            <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M8 10h8M8 14h6M5 21l2.5-2.5H19a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v14a2 2 0 002 2z"
                  />
        </svg>
      </button>
    </>
  );
};

export default ChatIcon;