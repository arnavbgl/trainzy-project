import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useClerk, useUser as useClerkUser } from '@clerk/clerk-react';
import { useUser } from '../contexts/UserContext';
import ChatIcon from './chat/ChatIcon';
import useAuthenticatedApi from '../hooks/useAuthenticatedApi';
import TrainerTermsModal from './TrainerTermsModal';
import logo from '../assets/logo trainzy.png'; // Import your logo image

const Header = () => {
  const navigate = useNavigate();
  const clerk = useClerk();
  const { user: clerkUser } = useClerkUser();
  const { user, isSignedIn } = useUser(); // Use centralized user context
  const { apiService } = useAuthenticatedApi();
  const [showProfileDropdown, setShowProfileDropdown] = useState(false);
  const [showMobileMenu, setShowMobileMenu] = useState(false);
  const [showTrainerModal, setShowTrainerModal] = useState(false);
  
  // Refs for dropdowns to handle click outside
  const profileDropdownRef = useRef(null);
  const mobileMenuRef = useRef(null);

  // No need for separate API calls - user data comes from UserContext
  // UserContext already fetches and combines Clerk + database user data
  const isUserTrainer = user?.isTrainer || false;
  const userProfile = user || null;

  // Handle click outside dropdowns
  useEffect(() => {
    const handleClickOutside = (event) => {
      // Close profile dropdown if clicked outside
      if (profileDropdownRef.current && !profileDropdownRef.current.contains(event.target)) {
        setShowProfileDropdown(false);
      }
      
      // Close mobile menu if clicked outside
      if (mobileMenuRef.current && !mobileMenuRef.current.contains(event.target)) {
        setShowMobileMenu(false);
      }
    };

    // Add event listener when any dropdown is open
    if (showProfileDropdown || showMobileMenu) {
      document.addEventListener('mousedown', handleClickOutside);
    }

    // Cleanup event listener
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [showProfileDropdown, showMobileMenu]);

  const handleLogout = async () => {
    await clerk.signOut();
  };

  const handleProfileUpdate = () => {
    setShowProfileDropdown(false);
    setShowMobileMenu(false);
    navigate('/profile');
  };

  const handleViewSessions = () => {
    setShowProfileDropdown(false);
    setShowMobileMenu(false);
    navigate('/profile/sessions');
  };

  const handleBecomeTrainer = async () => {
    setShowProfileDropdown(false);
    setShowMobileMenu(false);
    // Show the trainer terms modal
    setShowTrainerModal(true);
  };

  const handleAcceptTrainerTerms = async () => {
    try {
      const response = await apiService.becomeTrainer();
      
      if (response.success) {
        setShowTrainerModal(false);
        // Redirect to portfolio screen (update-portfolio page)
        navigate('/update-portfolio');
      } else {
        alert('Error: ' + response.message);
      }
    } catch (error) {
      console.error('Error becoming trainer:', error);
      alert('Error becoming trainer. Please try again.');
    }
  };

  const handleSwitchToTrainerView = () => {
    setShowProfileDropdown(false);
    setShowMobileMenu(false);
    navigate('/trainer-dashboard');
  };

  const handleUpdatePortfolio = () => {
    setShowProfileDropdown(false);
    setShowMobileMenu(false);
    navigate('/update-portfolio');
  };

  const handleBrowseTrainers = () => {
    setShowProfileDropdown(false);
    setShowMobileMenu(false);
    navigate('/trainers');
  };

  if (!isSignedIn) {
    return (
      <nav className="bg-white shadow-sm border-b border-gray-200 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            {/* Logo */}
            <div className="flex-shrink-0">
              <button 
                onClick={() => navigate('/')}
                className="flex items-center hover:opacity-80 transition duration-200"
              >
                <img 
                  src={logo} 
                  alt="Trainzy Logo" 
                  className="w-20" 
                />
              </button>
            </div>

            {/* Navigation for non-signed-in users */}
            <div className="flex items-center space-x-4">
              <button
                onClick={() => navigate('/trainers')}
                className="text-gray-700 hover:text-green-600 px-3 py-2 text-sm font-medium transition duration-200"
              >
                Browse Trainers
              </button>
              <button
                onClick={() => navigate('/auth')}
                className="bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition duration-200"
              >
                Sign In
              </button>
            </div>
          </div>
        </div>
      </nav>
    );
  }

  return (
    <nav className="bg-white shadow-sm border-b border-gray-200 sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          {/* Logo */}
          <div className="flex-shrink-0">
            <button 
              onClick={() => navigate('/')}
              className="flex items-center hover:opacity-80 transition duration-200"
            >
              <img 
                src={logo} 
                alt="Trainzy Logo" 
                className="w-20  " // Adjust height as needed
              />
            </button>
          </div>

          {/* Desktop Navigation */}
          <div className="hidden md:flex items-center space-x-6">
            
            {/* Trainer Chat Icon for Desktop */}
            <ChatIcon />

            {/* User Profile Dropdown */}
            <div className="relative" ref={profileDropdownRef}>
              <button
                onClick={() => setShowProfileDropdown(!showProfileDropdown)}
                className="flex items-center space-x-3 bg-gray-50 hover:bg-gray-100 rounded-full px-4 py-2 transition duration-300"
              >
                <img
                  src={user?.imageUrl || 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?ixlib=rb-1.2.1&auto=format&fit=facearea&facepad=2&w=256&h=256&q=80'}
                  alt="Profile"
                  className="w-8 h-8 rounded-full object-cover"
                />
                <div className="text-left">
                  <div className="text-sm font-medium text-gray-900">
                    {user?.firstName || user?.emailAddresses[0]?.emailAddress.split('@')[0]}
                  </div>
                  <div className="text-xs text-gray-500">
                    {user?.emailAddresses[0]?.emailAddress}
                  </div>
                </div>
                <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                </svg>
              </button>

              {/* Desktop Dropdown Menu */}
              {showProfileDropdown && (
                <div className="absolute right-0 mt-2 w-56 bg-white rounded-lg shadow-lg border border-gray-200 py-2">
                  <div className="px-4 py-3 border-b border-gray-100">
                    <p className="text-sm font-medium text-gray-900">
                      {user?.firstName} {user?.lastName}
                    </p>
                    <p className="text-sm text-gray-500 truncate">
                      {user?.emailAddresses[0]?.emailAddress}
                    </p>
                  </div>
                  <button
                    onClick={handleProfileUpdate}
                    className="block w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-50 transition duration-300"
                  >
                    <div className="flex items-center">
                      <svg className="w-4 h-4 mr-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                      </svg>
                      View Profile
                    </div>
                  </button>
                  <button
                    onClick={handleViewSessions}
                    className="block w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-50 transition duration-300"
                  >
                    <div className="flex items-center">
                      <svg className="w-4 h-4 mr-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3a2 2 0 012-2h4a2 2 0 012 2v4m-6 4v10a2 2 0 002 2h4a2 2 0 002-2V11m-6 0a2 2 0 012-2h4a2 2 0 012 2v0" />
                      </svg>
                      My Sessions
                    </div>
                  </button>
                 {isUserTrainer ? (
                    <>
                      <button
                        onClick={handleSwitchToTrainerView}
                        className="block w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-50 transition duration-300"
                      >
                        <div className="flex items-center">
                          <svg className="w-4 h-4 mr-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7h12m0 0l-4-4m4 4l-4 4m0 6H4m0 0l4 4m-4-4l4-4" />
                          </svg>
                          Dashboard
                        </div>
                      </button>
                      <button
                        onClick={handleUpdatePortfolio}
                        className="block w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-50 transition duration-300"
                      >
                        <div className="flex items-center">
                          <svg className="w-4 h-4 mr-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                          </svg>
                          Update Portfolio
                        </div>
                      </button>
                    </>
                  ) : (
                    <button
                      onClick={handleBecomeTrainer}
                      className="block w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-50 transition duration-300"
                    >
                      <div className="flex items-center">
                        <svg className="w-4 h-4 mr-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                        </svg>
                        Become a Trainer
                      </div>
                    </button>
                  )}
                  <button
                    onClick={handleBrowseTrainers}
                    className="block w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-50 transition duration-300"
                  >
                    <div className="flex items-center">
                      <svg className="w-4 h-4 mr-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                      </svg>
                      Browse Trainers
                    </div>
                  </button>
                  <div className="border-t border-gray-100 mt-2 pt-2">
                    <button
                      onClick={handleLogout}
                      className="block w-full text-left px-4 py-2 text-sm text-red-600 hover:bg-red-50 transition duration-300"
                    >
                      <div className="flex items-center">
                        <svg className="w-4 h-4 mr-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013 3v1" />
                        </svg>
                        Sign Out
                      </div>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Mobile Navigation Icons */}
          <div className="md:hidden flex items-center space-x-3">
            
            {/* Trainer Chat Icon for Mobile */}
            <ChatIcon />
            
            {/* Mobile Menu Button */}
            <button
              onClick={() => setShowMobileMenu(!showMobileMenu)}
              className="text-gray-500 hover:text-gray-700 focus:outline-none focus:text-gray-700"
            >
              <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d={showMobileMenu ? "M6 18L18 6M6 6l12 12" : "M4 6h16M4 12h16M4 18h16"} />
              </svg>
            </button>
          </div>
        </div>

        {/* Mobile Menu */}
        {showMobileMenu && (
          <div className="md:hidden" ref={mobileMenuRef}>
            <div className="px-2 pt-2 pb-3 space-y-1 sm:px-3 bg-white border-t border-gray-200">
              {/* User Profile Section */}
              <div className="flex items-center px-3 py-3 border-b border-gray-200">
                <img
                  src={user?.imageUrl || 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?ixlib=rb-1.2.1&auto=format&fit=facearea&facepad=2&w=256&h=256&q=80'}
                  alt="Profile"
                  className="w-10 h-10 rounded-full object-cover"
                />
                <div className="ml-3">
                  <div className="text-base font-medium text-gray-900">
                    {user?.firstName} {user?.lastName}
                  </div>
                  <div className="text-sm text-gray-500 truncate">
                    {user?.emailAddresses[0]?.emailAddress}
                  </div>
                </div>
              </div>

              <button
                onClick={handleProfileUpdate}
                className="block w-full text-left px-3 py-2 text-base font-medium text-gray-700 hover:text-gray-900 hover:bg-gray-50"
              >
                <div className="flex items-center">
                  <svg className="w-5 h-5 mr-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                  </svg>
                  View Profile
                </div>
              </button>
              <button
                onClick={handleViewSessions}
                className="block w-full text-left px-3 py-2 text-base font-medium text-gray-700 hover:text-gray-900 hover:bg-gray-50"
              >
                <div className="flex items-center">
                  <svg className="w-5 h-5 mr-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3a2 2 0 012-2h4a2 2 0 012 2v4m-6 4v10a2 2 0 002 2h4a2 2 0 002-2V11m-6 0a2 2 0 012-2h4a2 2 0 012 2v0" />
                  </svg>
                  My Sessions
                </div>
              </button>

              {isUserTrainer ? (
                <>
                  <button
                    onClick={handleSwitchToTrainerView}
                    className="block w-full text-left px-3 py-2 text-base font-medium text-gray-700 hover:text-gray-900 hover:bg-gray-50"
                  >
                    <div className="flex items-center">
                      <svg className="w-5 h-5 mr-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7h12m0 0l-4-4m4 4l-4 4m0 6H4m0 0l4 4m-4-4l4-4" />
                      </svg>
                      Dashboard
                    </div>
                  </button>
                  <button
                    onClick={handleUpdatePortfolio}
                    className="block w-full text-left px-3 py-2 text-base font-medium text-gray-700 hover:text-gray-900 hover:bg-gray-50"
                  >
                    <div className="flex items-center">
                      <svg className="w-5 h-5 mr-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                      </svg>
                      Update Portfolio
                    </div>
                  </button>
                </>
              ) : (
                <button
                  onClick={handleBecomeTrainer}
                  className="block w-full text-left px-3 py-2 text-base font-medium text-gray-700 hover:text-gray-900 hover:bg-gray-50"
                >
                  <div className="flex items-center">
                    <svg className="w-5 h-5 mr-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                    </svg>
                    Become a Trainer
                  </div>
                </button>
              )}

              <button
                onClick={handleBrowseTrainers}
                className="block w-full text-left px-3 py-2 text-base font-medium text-gray-700 hover:text-gray-900 hover:bg-gray-50"
              >
                <div className="flex items-center">
                  <svg className="w-5 h-5 mr-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                  </svg>
                  Browse Trainers
                </div>
              </button>

              <div className="border-t border-gray-200 pt-2">
                <button
                  onClick={handleLogout}
                  className="block w-full text-left px-3 py-2 text-base font-medium text-red-600 hover:text-red-900 hover:bg-red-50"
                >
                  <div className="flex items-center">
                    <svg className="w-5 h-5 mr-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013 3v1" />
                    </svg>
                    Sign Out
                  </div>
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Trainer Terms Modal */}
      <TrainerTermsModal
        isOpen={showTrainerModal}
        onClose={() => setShowTrainerModal(false)}
        onAccept={handleAcceptTrainerTerms}
      />
    </nav>
  );
};

export default Header;