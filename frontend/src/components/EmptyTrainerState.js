import React from 'react';
import { useNavigate } from 'react-router-dom';

const EmptyTrainerState = ({ onBecomeTrainer, onReferFriend }) => {
  const navigate = useNavigate();

  const handleBecomeTrainer = () => {
    if (onBecomeTrainer) {
      onBecomeTrainer();
    } else {
      // Default behavior - navigate to trainer registration
      navigate('/update-portfolio');
    }
  };

  const handleReferFriend = () => {
    if (onReferFriend) {
      onReferFriend();
    } else {
      // Default behavior - open share dialog or referral page
      const message = `🏋️ Join Trenzy - the best fitness trainer platform! Find amazing trainers or become one yourself. Check it out: ${window.location.origin}`;
      if (navigator.share) {
        navigator.share({
          title: 'Join Trenzy - Fitness Training Platform',
          text: message,
          url: window.location.origin
        });
      } else {
        // Fallback - copy to clipboard
        navigator.clipboard.writeText(message).then(() => {
          alert('Referral link copied to clipboard!');
        });
      }
    }
  };

  const handleExploreOnline = () => {
    // Track analytics for exploring online training
    if (typeof window !== 'undefined' && window.gtag) {
      window.gtag('event', 'explore_online_training', {
        event_category: 'navigation',
        event_label: 'empty_state'
      });
    }
    
    // Navigate to online trainers or filter for online training
    navigate('/trainers?service=online', { replace: true });
  };

  return (
    <div className="flex flex-col items-center justify-center py-16 px-4 sm:px-6 lg:px-8">
      <div className="max-w-md w-full text-center">
        
        {/* Illustration Container */}
        <div className="mb-8">
          <div className="relative mx-auto w-32 h-32 sm:w-40 sm:h-40 bg-gradient-to-br from-blue-50 to-green-50 rounded-full flex items-center justify-center shadow-lg">
            {/* Animated Illustration */}
            <div className="relative">
              {/* Dumbbells */}
              <div className="flex items-center space-x-2">
                <div className="w-6 h-6 bg-blue-500 rounded-full shadow-md transform rotate-45"></div>
                <div className="w-8 h-2 bg-gray-400 rounded-full"></div>
                <div className="w-6 h-6 bg-blue-500 rounded-full shadow-md transform rotate-45"></div>
              </div>
              
              {/* Search Icon Overlay */}
              <div className="absolute -top-2 -right-2 w-8 h-8 bg-white rounded-full shadow-lg flex items-center justify-center">
                <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                </svg>
              </div>
            </div>
            
            {/* Floating Elements */}
            <div className="absolute top-4 left-4 w-3 h-3 bg-green-400 rounded-full opacity-60 animate-pulse"></div>
            <div className="absolute bottom-6 right-6 w-2 h-2 bg-blue-400 rounded-full opacity-60 animate-pulse delay-1000"></div>
            <div className="absolute top-8 right-2 w-2 h-2 bg-yellow-400 rounded-full opacity-60 animate-pulse delay-500"></div>
          </div>
        </div>

        {/* Headline */}
        <h2 className="text-2xl sm:text-3xl font-bold text-gray-900 mb-4">
          No Trainers Found Nearby
        </h2>

        {/* Subtext */}
        <p className="text-lg text-gray-600 mb-8 leading-relaxed">
          Looks like there aren't any trainers in your area yet. But this is a great opportunity — 
          <span className="text-green-600 font-medium"> become a trainer yourself</span>, or 
          <span className="text-blue-600 font-medium"> refer a friend</span>!
        </p>

        {/* Action Buttons */}
        <div className="space-y-4 sm:space-y-0 sm:space-x-4 sm:flex sm:justify-center">
          {/* Primary CTA - Become a Trainer */}
          <button
            onClick={handleBecomeTrainer}
            className="w-full sm:w-auto px-8 py-3 bg-gradient-to-r from-green-500 to-green-600 hover:from-green-600 hover:to-green-700 text-white font-semibold rounded-xl shadow-lg hover:shadow-xl transform hover:-translate-y-0.5 transition-all duration-200 flex items-center justify-center space-x-2"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
            </svg>
            <span>Become a Trainer</span>
          </button>

          {/* Secondary CTA - Refer a Friend */}
          <button
            onClick={handleReferFriend}
            className="w-full sm:w-auto px-8 py-3 bg-white border-2 border-blue-200 hover:border-blue-300 text-blue-600 hover:text-blue-700 font-semibold rounded-xl shadow-md hover:shadow-lg transform hover:-translate-y-0.5 transition-all duration-200 flex items-center justify-center space-x-2"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197m13.5-9a2.5 2.5 0 11-5 0 2.5 2.5 0 015 0z" />
            </svg>
            <span>Refer a Friend</span>
          </button>
        </div>

        {/* Tertiary Link - Explore Online */}
        <div className="mt-6">
          <button
            onClick={handleExploreOnline}
            className="text-gray-500 hover:text-gray-700 font-medium underline decoration-2 underline-offset-4 hover:decoration-blue-400 transition-colors duration-200 flex items-center justify-center space-x-1"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 12a9 9 0 01-9 9m9-9a9 9 0 00-9-9m9 9H3m9 9v-9m0-9v9" />
            </svg>
            <span>Explore Online Training</span>
          </button>
        </div>

        {/* Additional Info Cards */}
        <div className="mt-12 grid grid-cols-1 sm:grid-cols-2 gap-4">
          {/* Opportunity Card */}
          <div className="bg-gradient-to-br from-green-50 to-green-100 p-4 rounded-xl border border-green-200">
            <div className="w-8 h-8 bg-green-500 rounded-lg flex items-center justify-center mx-auto mb-2">
              <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
              </svg>
            </div>
            <h3 className="font-semibold text-green-900 text-sm mb-1">Be the First!</h3>
            <p className="text-green-700 text-xs">Start your fitness journey and help build the community in your area.</p>
          </div>

          {/* Community Card */}
          <div className="bg-gradient-to-br from-blue-50 to-blue-100 p-4 rounded-xl border border-blue-200">
            <div className="w-8 h-8 bg-blue-500 rounded-lg flex items-center justify-center mx-auto mb-2">
              <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
              </svg>
            </div>
            <h3 className="font-semibold text-blue-900 text-sm mb-1">Grow Together</h3>
            <p className="text-blue-700 text-xs">Invite friends and build a strong fitness community together.</p>
          </div>
        </div>

      </div>
    </div>
  );
};

export default EmptyTrainerState;
