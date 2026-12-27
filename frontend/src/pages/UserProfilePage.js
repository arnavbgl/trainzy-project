import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useUser } from '../contexts/UserContext';
import useAuthenticatedApi from '../hooks/useAuthenticatedApi';
import TrainerTermsModal from '../components/TrainerTermsModal';

const UserProfilePage = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, isSignedIn, loading: userLoading, refreshDbData } = useUser(); // Use centralized user context
  const { apiService } = useAuthenticatedApi();
  const [activeTab, setActiveTab] = useState('profile');
  const [loading, setLoading] = useState(true);
  const [userProfile, setUserProfile] = useState({
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    dateOfBirth: '',
    city: '',
    gender: '',
    profileImage: null
  });

  const [upcomingSessions, setUpcomingSessions] = useState([]);
  const [pastSessions, setPastSessions] = useState([]);
  const [successMessage, setSuccessMessage] = useState('');
  const [showTrainerModal, setShowTrainerModal] = useState(false);

  useEffect(() => {
    if (location.state?.message) {
      setSuccessMessage(location.state.message);
      setTimeout(() => setSuccessMessage(''), 5000);
    }
    
    // Check URL parameters for tab
    const urlParams = new URLSearchParams(location.search);
    const tabParam = urlParams.get('tab');
    if (tabParam && ['profile', 'sessions', 'trainer-profile'].includes(tabParam)) {
      setActiveTab(tabParam);
    }
    
    // Initialize user data from User Context
    if (user) {
      setUserProfile({
        firstName: user.firstName || '',
        lastName: user.lastName || '',
        email: user.email || '',
        phone: user.phone || '',
        dateOfBirth: user.dateOfBirth ? user.dateOfBirth.split('T')[0] : '',
        city: user.city || '',
        gender: user.gender || '',
        profileImage: user.profileImageUrl || null
      });
    }
    
    loadUserData();
  }, [user, location]);

  // Check if user is a trainer from centralized data
  const isTrainer = user?.isTrainer || user?.userType === 'trainer';

  const loadUserData = async () => {
    try {
      setLoading(true);
      
      // Only load bookings data - profile data comes from UserContext
      const bookingsResponse = await apiService.getUserBookings();
      
      if (bookingsResponse.success) {
        const bookings = bookingsResponse.data || [];
        
        // Separate upcoming and past sessions
        const currentDate = new Date();
        const upcoming = [];
        const past = [];
        
        bookings.forEach(booking => {
          const sessionDate = new Date(booking.sessionDate);
          const sessionData = {
            id: booking._id,
            trainer: booking.trainerId?.name || 'Unknown Trainer',
            service: booking.service === 'personal' ? 'Personal Training' : 
                    booking.service === 'group' ? 'Group Training' : 'Online Training',
            date: sessionDate.toLocaleDateString('en-US', {
              year: 'numeric',
              month: 'short',
              day: 'numeric'
            }),
            time: booking.timeSlot || '10:00 AM',
            duration: '60 min',
            location: booking.location || 'Location TBD',
            status: booking.status,
            amount: booking.amount || 0,
            booking: booking
          };
          
          // Compare only dates (not time) and check for appropriate statuses
          const sessionDateOnly = new Date(sessionDate.getFullYear(), sessionDate.getMonth(), sessionDate.getDate());
          const currentDateOnly = new Date(currentDate.getFullYear(), currentDate.getMonth(), currentDate.getDate());
          
          if (sessionDateOnly >= currentDateOnly && (booking.status === 'confirmed' || booking.status === 'pending')) {
            upcoming.push(sessionData);
          } else {
            past.push(sessionData);
          }
        });
        
        // Sort sessions by date
        upcoming.sort((a, b) => new Date(a.booking.sessionDate) - new Date(b.booking.sessionDate));
        past.sort((a, b) => new Date(b.booking.sessionDate) - new Date(a.booking.sessionDate));
        
        setUpcomingSessions(upcoming);
        setPastSessions(past);
      }
      
    } catch (error) {
      console.error('Error loading user data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleBecomeTrainer = async () => {
    // Show the trainer terms modal
    setShowTrainerModal(true);
  };

  const handleAcceptTrainerTerms = async () => {
    try {
      setLoading(true);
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
    } finally {
      setLoading(false);
    }
  };

  const handleProfileUpdate = (field, value) => {
    setUserProfile(prev => ({ ...prev, [field]: value }));
  };

  const handleSaveProfile = async () => {
          try {
        // No need to set token getter - it's handled by UserContext
        
        const profileData = {
        firstName: userProfile.firstName,
        lastName: userProfile.lastName,
        phone: userProfile.phone,
        dateOfBirth: userProfile.dateOfBirth,
        city: userProfile.city,
        gender: userProfile.gender,
        profileImageUrl: userProfile.profileImage
      };
      
      const response = await apiService.updateCurrentUserProfile(profileData);
      
      if (response.success) {
        // Refresh the user data in context to reflect the changes
        await refreshDbData();
        setSuccessMessage('Profile updated successfully!');
        setTimeout(() => setSuccessMessage(''), 3000);
      } else {
        throw new Error(response.message || 'Failed to update profile');
      }
    } catch (error) {
      console.error('Error saving profile:', error);
      setSuccessMessage('Failed to update profile. Please try again.');
      setTimeout(() => setSuccessMessage(''), 3000);
    }
  };

  const handleRateSession = async (sessionId, rating, review) => {
    try {
              // Submit rating and review to API
        // No need to set token getter - it's handled by UserContext
        const response = await apiService.submitBookingReview(sessionId, { rating, review });
      
      if (response.success) {
        // Update local state with the response
        setPastSessions(prev => 
          prev.map(session => 
            session.id === sessionId 
              ? { ...session, rating, review }
              : session
          )
        );
        setSuccessMessage('Rating submitted successfully!');
        setTimeout(() => setSuccessMessage(''), 3000);
      } else {
        throw new Error(response.message || 'Failed to submit rating');
      }
    } catch (error) {
      console.error('Error submitting rating:', error);
      setSuccessMessage('Failed to submit rating. Please try again.');
      setTimeout(() => setSuccessMessage(''), 3000);
    }
  };

  const handleNavigateToReview = (sessionId) => {
    navigate(`/booking/${sessionId}/review`);
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'confirmed': return 'bg-green-100 text-green-800';
      case 'pending': return 'bg-yellow-100 text-yellow-800';
      case 'cancelled': return 'bg-red-100 text-red-800';
      case 'completed': return 'bg-blue-100 text-blue-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-green-600 mx-auto mb-4"></div>
          <p className="text-xl text-gray-600">Loading profile...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">

      {/* Success Message */}
      {successMessage && (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="bg-green-50 border border-green-200 text-green-700 px-6 py-4 rounded-lg">
            {successMessage}
          </div>
        </div>
      )}

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
          {/* Sidebar */}
          <div className="lg:col-span-1">
            <div className="bg-white rounded-lg shadow-lg p-6">
              <div className="text-center mb-6">
                <img
                  src={userProfile.profileImage || user?.imageUrl || 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?ixlib=rb-1.2.1&auto=format&fit=facearea&facepad=2&w=256&h=256&q=80'}
                  alt="Profile"
                  className="w-24 h-24 rounded-full mx-auto mb-4 object-cover"
                />
                <h2 className="text-xl font-bold text-gray-900">
                  {userProfile.firstName} {userProfile.lastName}
                </h2>
                <p className="text-gray-600">{userProfile.email}</p>
                {isTrainer ? (
                  <button
                    onClick={() => navigate('/trainer-dashboard')}
                    className="mt-4 w-full bg-blue-600 hover:bg-blue-700 text-white py-2 px-4 rounded-lg font-semibold transition duration-300"
                  >
                    Go to Dashboard
                  </button>
                ) : (
                  <button
                    onClick={handleBecomeTrainer}
                    className="mt-4 w-full bg-green-600 hover:bg-green-700 text-white py-2 px-4 rounded-lg font-semibold transition duration-300"
                  >
                    Become a Trainer
                  </button>
                )}
              </div>

              {/* Navigation Tabs */}
              <nav className="space-y-2">
                <button
                  onClick={() => setActiveTab('profile')}
                  className={`w-full text-left px-4 py-2 rounded-lg transition duration-300 ${
                    activeTab === 'profile'
                      ? 'bg-green-50 text-green-700 font-medium'
                      : 'text-gray-700 hover:bg-gray-50'
                  }`}
                >
                  Profile Information
                </button>
                <button
                  onClick={() => setActiveTab('sessions')}
                  className={`w-full text-left px-4 py-2 rounded-lg transition duration-300 ${
                    activeTab === 'sessions'
                      ? 'bg-green-50 text-green-700 font-medium'
                      : 'text-gray-700 hover:bg-gray-50'
                  }`}
                >
                  My Sessions
                </button>
              </nav>
            </div>
          </div>

          {/* Main Content */}
          <div className="lg:col-span-3">
            {activeTab === 'profile' && (
              <div className="bg-white rounded-lg shadow-lg p-8">
                <h3 className="text-2xl font-bold text-gray-900 mb-6">Profile Information</h3>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      First Name
                    </label>
                    <input
                      type="text"
                      value={userProfile.firstName}
                      onChange={(e) => handleProfileUpdate('firstName', e.target.value)}
                      className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Last Name
                    </label>
                    <input
                      type="text"
                      value={userProfile.lastName}
                      onChange={(e) => handleProfileUpdate('lastName', e.target.value)}
                      className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Email
                    </label>
                    <input
                      type="email"
                      value={userProfile.email}
                      onChange={(e) => handleProfileUpdate('email', e.target.value)}
                      className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Phone
                    </label>
                    <input
                      type="tel"
                      value={userProfile.phone}
                      onChange={(e) => handleProfileUpdate('phone', e.target.value)}
                      className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Date of Birth
                    </label>
                    <input
                      type="date"
                      value={userProfile.dateOfBirth}
                      onChange={(e) => handleProfileUpdate('dateOfBirth', e.target.value)}
                      className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      City
                    </label>
                    <input
                      type="text"
                      value={userProfile.city}
                      onChange={(e) => handleProfileUpdate('city', e.target.value)}
                      className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Gender
                    </label>
                    <select
                      value={userProfile.gender}
                      onChange={(e) => handleProfileUpdate('gender', e.target.value)}
                      className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500 bg-white"
                    >
                      <option value="">Select Gender</option>
                      <option value="male">Male</option>
                      <option value="female">Female</option>
                      <option value="other">Other</option>
                      <option value="prefer-not-to-say">Prefer not to say</option>
                    </select>
                  </div>
                </div>


                <div className="mt-8">
                  <button
                    onClick={handleSaveProfile}
                    className="bg-green-600 hover:bg-green-700 text-white py-3 px-6 rounded-lg font-semibold transition duration-300"
                  >
                    Save Changes
                  </button>
                </div>
              </div>
            )}

            {activeTab === 'sessions' && (
              <div className="space-y-8">
                {/* Upcoming Sessions */}
                <div className="bg-white rounded-lg shadow-lg p-8">
                  <h3 className="text-2xl font-bold text-gray-900 mb-6">Upcoming Sessions</h3>
                  
                  {upcomingSessions.length > 0 ? (
                    <div className="space-y-4">
                      {upcomingSessions.map((session) => (
                        <div key={session.id} className="border border-gray-200 rounded-lg p-6">
                          <div className="flex flex-col md:flex-row md:items-center md:justify-between">
                            <div className="flex-1">
                              <h4 className="text-lg font-semibold text-gray-900">{session.trainer}</h4>
                              <p className="text-green-600 font-medium">{session.service}</p>
                              <div className="flex flex-wrap items-center gap-4 mt-2 text-sm text-gray-600">
                                <span className="flex items-center">
                                  <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                                  </svg>
                                  {session.date}
                                </span>
                                <span className="flex items-center">
                                  <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                                  </svg>
                                  {session.time}
                                </span>
                                <span className="flex items-center">
                                  <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                                  </svg>
                                  {session.location}
                                </span>
                                {session.service && (
                                  <span className="flex items-center">
                                    <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                                    </svg>
                                    {session.service === 'Personal Training' ? 'Personal' : 
                                     session.service === 'Group Training' ? 'Group' : 
                                     session.service === 'Online Training' ? 'Online' : 'Personal'} Training
                                  </span>
                                )}
                                {/* COMMENTED OUT: Cash payment display disabled */}
                                {/*
                                {session.booking.paymentMethod === 'cash' && (
                                  <span className="inline-block px-2 py-1 bg-orange-100 text-orange-800 text-xs font-medium rounded-full">
                                    Cash Payment
                                  </span>
                                )}
                                */}
                              </div>
                            </div>
                            <div className="mt-4 md:mt-0 md:ml-6 flex flex-col items-end">
                              <span className={`px-3 py-1 rounded-full text-sm font-medium ${getStatusColor(session.booking.status)}`}>
                                {session.booking.status.charAt(0).toUpperCase() + session.booking.status.slice(1)}
                              </span>
                              <span className="text-lg font-bold text-gray-900 mt-2">₹{session.booking.amount}</span>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="text-center py-8">
                      <svg className="w-16 h-16 text-gray-400 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                      </svg>
                      <h3 className="text-lg font-medium text-gray-900 mb-2">No upcoming sessions</h3>
                      <p className="text-gray-600 mb-4">Book a session with a trainer to get started</p>
                      <button
                        onClick={() => navigate('/trainers')}
                        className="bg-green-600 hover:bg-green-700 text-white py-2 px-4 rounded-lg font-semibold transition duration-300"
                      >
                        Browse Trainers
                      </button>
                    </div>
                  )}
                </div>

                {/* Past Sessions */}
                <div className="bg-white rounded-lg shadow-lg p-8">
                  <h3 className="text-2xl font-bold text-gray-900 mb-6">Past Sessions</h3>
                  
                  {pastSessions.length > 0 ? (
                    <div className="space-y-4">
                      {pastSessions.map((session) => (
                        <SessionCard
                          key={session.id}
                          session={session}
                          onRate={handleRateSession}
                          onNavigateToReview={handleNavigateToReview}
                        />
                      ))}
                    </div>
                  ) : (
                    <div className="text-center py-8">
                      <svg className="w-16 h-16 text-gray-400 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M9 5H7a2 2 0 00-2 2v10a2 2 0 002 2h8a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                      </svg>
                      <h3 className="text-lg font-medium text-gray-900 mb-2">No past sessions</h3>
                      <p className="text-gray-600">Your completed sessions will appear here</p>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Trainer Terms Modal */}
      <TrainerTermsModal
        isOpen={showTrainerModal}
        onClose={() => setShowTrainerModal(false)}
        onAccept={handleAcceptTrainerTerms}
      />
    </div>
  );
};

// Session Card Component with Rating
const SessionCard = ({ session, onRate, onNavigateToReview }) => {
  const [showRating, setShowRating] = useState(false);
  const [rating, setRating] = useState(session.rating);
  const [review, setReview] = useState(session.review);

  const handleSubmitRating = () => {
    onRate(session.id, rating, review);
    setShowRating(false);
  };

  return (
    <div className="border border-gray-200 rounded-lg p-6">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between mb-4">
        <div className="flex-1">
          <h4 className="text-lg font-semibold text-gray-900">{session.trainer}</h4>
          <p className="text-green-600 font-medium">{session.service}</p>
          <div className="flex flex-wrap items-center gap-4 mt-2 text-sm text-gray-600">
            <span className="flex items-center">
              <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
              </svg>
              {session.date}
            </span>
            <span className="flex items-center">
              <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              {session.time}
            </span>
            <span className="flex items-center">
              <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
              </svg>
              {session.location}
            </span>
          </div>
        </div>
        <div className="mt-4 md:mt-0 md:ml-6 flex flex-col items-end">
          <span className="px-3 py-1 rounded-full text-sm font-medium bg-blue-100 text-blue-800">
            Completed
          </span>
          <span className="text-lg font-bold text-gray-900 mt-2">₹{session.booking.amount}</span>
        </div>
      </div>

      {/* Rating Display or Form */}
      {session.rating > 0 ? (
        <div className="mt-4 p-4 bg-gray-50 rounded-lg">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center">
              <span className="text-sm font-medium text-gray-700 mr-2">Your Rating:</span>
              <div className="flex text-yellow-400">
                {'★'.repeat(session.rating)}
                {'☆'.repeat(5 - session.rating)}
              </div>
            </div>
            <button
              onClick={() => onNavigateToReview(session.id)}
              className="text-sm text-green-600 hover:text-green-700 font-medium"
            >
              Edit Review
            </button>
          </div>
          {session.review && (
            <p className="text-sm text-gray-700 italic">"{session.review}"</p>
          )}
        </div>
      ) : (
        <div className="mt-4">
          {!showRating ? (
            <div className="flex gap-3">
              <button
                onClick={() => setShowRating(true)}
                className="text-green-600 hover:text-green-700 font-medium"
              >
                Quick Rate
              </button>
              <span className="text-gray-400">•</span>
              <button
                onClick={() => onNavigateToReview(session.id)}
                className="text-green-600 hover:text-green-700 font-medium"
              >
                Write Detailed Review
              </button>
            </div>
          ) : (
            <div className="p-4 bg-gray-50 rounded-lg">
              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-2">Quick Rating</label>
                <div className="flex items-center gap-2">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      onClick={() => setRating(star)}
                      className={`text-2xl ${
                        star <= rating ? 'text-yellow-400' : 'text-gray-300'
                      } hover:text-yellow-400 transition-colors`}
                    >
                      ★
                    </button>
                  ))}
                  <span className="ml-2 text-sm text-gray-600">
                    {rating > 0 && (
                      rating === 1 ? 'Poor' : rating === 2 ? 'Fair' : rating === 3 ? 'Good' : rating === 4 ? 'Very Good' : 'Excellent'
                    )}
                  </span>
                </div>
              </div>
              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-2">Quick Comment (Optional)</label>
                <textarea
                  value={review}
                  onChange={(e) => setReview(e.target.value)}
                  rows={2}
                  maxLength={200}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500"
                  placeholder="Brief thoughts about the session..."
                />
                <p className="text-xs text-gray-500 mt-1">{review.length}/200 characters</p>
              </div>
              <div className="flex gap-2">
                <button
                  onClick={handleSubmitRating}
                  disabled={rating === 0}
                  className="bg-green-600 hover:bg-green-700 disabled:bg-gray-400 disabled:cursor-not-allowed text-white py-2 px-4 rounded-lg font-semibold transition duration-300"
                >
                  Submit Rating
                </button>
                <button
                  onClick={() => onNavigateToReview(session.id)}
                  className="border border-green-600 text-green-600 py-2 px-4 rounded-lg hover:bg-green-50 transition duration-300"
                >
                  Detailed Review
                </button>
                <button
                  onClick={() => setShowRating(false)}
                  className="border border-gray-300 text-gray-700 py-2 px-4 rounded-lg hover:bg-gray-50 transition duration-300"
                >
                  Cancel
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default UserProfilePage;