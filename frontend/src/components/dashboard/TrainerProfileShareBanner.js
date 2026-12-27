import React, { useState } from 'react';

const TrainerProfileShareBanner = ({ trainerId, trainerName }) => {
  const [copied, setCopied] = useState(false);
  
  // Construct the public profile URL
  const profileUrl = `${window.location.origin}/trainer/${trainerId}`;
  
  // Share message template
  const shareMessage = "Check out my fitness training profile here!";
  
  // Handle copy to clipboard
  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(profileUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error('Failed to copy:', err);
    }
  };
  
  // Social media share functions
  const shareOnWhatsApp = () => {
    const text = encodeURIComponent(`${shareMessage} ${profileUrl}`);
    window.open(`https://wa.me/?text=${text}`, '_blank');
  };
  
  const shareOnFacebook = () => {
    const url = encodeURIComponent(profileUrl);
    window.open(`https://www.facebook.com/sharer/sharer.php?u=${url}`, '_blank');
  };
  
  const shareOnInstagram = () => {
    // Instagram doesn't have direct URL sharing, so we copy the URL and show instructions
    handleCopy();
    alert('Profile URL copied! Open Instagram and paste it in your story or post.');
  };
  
  const shareOnLinkedIn = () => {
    const url = encodeURIComponent(profileUrl);
    const text = encodeURIComponent(shareMessage);
    window.open(`https://www.linkedin.com/sharing/share-offsite/?url=${url}&summary=${text}`, '_blank');
  };
  
  const shareOnTwitter = () => {
    const text = encodeURIComponent(`${shareMessage} ${profileUrl}`);
    window.open(`https://twitter.com/intent/tweet?text=${text}`, '_blank');
  };
  
  // Social media buttons configuration
  const socialButtons = [
    {
      name: 'WhatsApp',
      icon: '💬',
      color: 'bg-green-500 hover:bg-green-600',
      onClick: shareOnWhatsApp
    },
    {
      name: 'Facebook',
      icon: '📘',
      color: 'bg-blue-600 hover:bg-blue-700',
      onClick: shareOnFacebook
    },
    {
      name: 'Instagram',
      icon: '📷',
      color: 'bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600',
      onClick: shareOnInstagram
    },
    {
      name: 'LinkedIn',
      icon: '💼',
      color: 'bg-blue-700 hover:bg-blue-800',
      onClick: shareOnLinkedIn
    },
    {
      name: 'Twitter',
      icon: '🐦',
      color: 'bg-black hover:bg-gray-800',
      onClick: shareOnTwitter
    }
  ];
  
  if (!trainerId) {
    return null;
  }
  
  return (
    <div className="bg-gradient-to-r from-blue-50 to-indigo-50 border border-blue-200 rounded-2xl p-6 mb-6">
      <div className="flex items-start justify-between mb-4">
        <div>
          <h3 className="text-lg font-semibold text-gray-900 mb-1">Share Your Profile</h3>
          <p className="text-sm text-gray-600">
            This is your public trainer profile. Share it with your network to get more visibility.
          </p>
        </div>
        <div className="text-2xl">🚀</div>
      </div>
      
      {/* Profile URL Input */}
      <div className="mb-4">
        <label className="block text-sm font-medium text-gray-700 mb-2">
          Your Public Profile URL
        </label>
        <div className="flex items-center space-x-2">
          <input
            type="text"
            value={profileUrl}
            readOnly
            className="flex-1 px-3 py-2 bg-white border border-gray-300 rounded-lg text-sm text-gray-600 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
          <button
            onClick={handleCopy}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200 ${
              copied 
                ? 'bg-green-500 text-white' 
                : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
            }`}
          >
            {copied ? (
              <div className="flex items-center space-x-1">
                <span>✓</span>
                <span>Copied!</span>
              </div>
            ) : (
              <div className="flex items-center space-x-1">
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
                </svg>
                <span>Copy</span>
              </div>
            )}
          </button>
        </div>
      </div>
      
      {/* Social Media Share Buttons */}
      <div>
        <p className="text-sm font-medium text-gray-700 mb-3">Share on social media:</p>
        <div className="flex flex-wrap gap-3">
          {socialButtons.map((button) => (
            <button
              key={button.name}
              onClick={button.onClick}
              className={`flex items-center space-x-2 px-4 py-2 rounded-lg text-white text-sm font-medium transition-all duration-200 hover:scale-105 hover:shadow-md ${button.color}`}
            >
              <span className="text-lg">{button.icon}</span>
              <span>{button.name}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};

export default TrainerProfileShareBanner; 