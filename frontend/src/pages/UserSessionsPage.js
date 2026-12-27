import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useUser } from '../contexts/UserContext';
import ProfileLayout from '../components/ProfileLayout';
import ApiService from '../services/api';
import { getSessionStatus, formatTimeUntilSession, getStatusColor } from '../utils/sessionTime';

const UserSessionsPage = () => {
  const navigate = useNavigate();
  const { user, isSignedIn } = useUser(); // Use centralized user context
  const [upcomingSessions, setUpcomingSessions] = useState([]);
  const [pastSessions, setPastSessions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [successMessage, setSuccessMessage] = useState('');

  useEffect(() => {
    loadUserSessions();
  }, []);

  const loadUserSessions = async () => {
    try {
      setLoading(true);
      
      // No need to set token getter - it's handled by UserContext
      
      // Load user's bookings
      const bookingsResponse = await ApiService.getUserBookings();
      
      if (bookingsResponse.success) {
        const bookings = bookingsResponse.data || [];
        
        // Separate upcoming and past sessions
        const currentDate = new Date();
        const upcoming = [];
        const past = [];
        
        bookings.forEach(booking => {
    
          const sessionDate = new Date(booking.sessionDate);
          const transformedBooking = {
            id: booking._id,
            trainerName: booking.trainerId?.name || 'Unknown Trainer',
            trainerPhone: booking.trainerId?.phone || null,
            specialization: booking.trainerId?.specializations?.[0] || booking.trainerId?.title || 'Personal Trainer',
            date: sessionDate.toLocaleDateString('en-US', {
              year: 'numeric',
              month: 'short',
              day: 'numeric'
            }),
            time: booking.timeSlot,
            duration: '1 hour',
            location: booking.location,
            price: booking.amount,
            status: booking.status,
            service: booking.service,
            sessionType: booking.sessionType,
            paymentMethod: booking.paymentMethod,
            paymentStatus: booking.paymentStatus,
            rating: booking.rating || 0,
            review: booking.review || '',
            zoomMeeting: booking.zoomMeeting,
            isOnlineSession: booking.service === 'online' || booking.sessionType === 'Online'
          };
          
          
          // Compare only dates (not time) and check for appropriate statuses
          const sessionDateOnly = new Date(sessionDate.getFullYear(), sessionDate.getMonth(), sessionDate.getDate());
          const currentDateOnly = new Date(currentDate.getFullYear(), currentDate.getMonth(), currentDate.getDate());
          
          if (sessionDateOnly >= currentDateOnly && (booking.status === 'pending' || booking.status === 'confirmed')) {
            upcoming.push(transformedBooking);
          } else {
            past.push(transformedBooking);
          }
        });
        
        setUpcomingSessions(upcoming);
        setPastSessions(past);
      } else {
        console.error('Failed to load bookings:', bookingsResponse.message);
        // Set empty arrays if API call fails
        setUpcomingSessions([]);
        setPastSessions([]);
      }
      
    } catch (error) {
      console.error('Error loading user sessions:', error);
      // Set empty arrays on error
      setUpcomingSessions([]);
      setPastSessions([]);
    } finally {
      setLoading(false);
    }
  };

  const handleRateSession = async (sessionId, rating, review) => {
    try {
      // Submit rating and review to API
        
        // No need to set token getter - it's handled by UserContext
        const response = await ApiService.submitBookingReview(sessionId, { rating, review });
      
      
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
      <ProfileLayout activeSection="sessions">
        <div className="flex items-center justify-center py-12">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-green-600"></div>
          <span className="ml-3 text-gray-600">Loading sessions...</span>
        </div>
      </ProfileLayout>
    );
  }

  return (
    <ProfileLayout activeSection="sessions">
      {successMessage && (
        <div className="mb-6 bg-green-50 border border-green-200 text-green-700 px-6 py-4 rounded-lg">
          {successMessage}
        </div>
      )}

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
                      <h4 className="text-lg font-semibold text-gray-900">{session.trainerName}</h4>
                      <p className="text-green-600 font-medium">{session.specialization}</p>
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
                            {session.service === 'personal' ? 'Personal' : 
                             session.service === 'group' ? 'Group' : 
                             session.service === 'online' ? 'Online' : 'Personal'} Training
                          </span>
                        )}
                        {session.trainerPhone && (
                          <span className="flex items-center">
                            <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
                            </svg>
                            <a href={`tel:${session.trainerPhone}`} className="text-blue-600 hover:text-blue-800">
                              {session.trainerPhone}
                            </a>
                          </span>
                        )}
                        {/* COMMENTED OUT: Cash payment display disabled */}
                        {/*
                        {session.paymentMethod === 'cash' && (
                          <span className="inline-block px-2 py-1 bg-orange-100 text-orange-800 text-xs font-medium rounded-full">
                            Cash Payment
                          </span>
                        )}
                        */}
                      </div>
                      
                      {/* Zoom Meeting Details for Online Sessions */}
                      {session.isOnlineSession && session.zoomMeeting && (() => {
                        const sessionStatus = getSessionStatus(new Date(session.date), session.time);
                        return (
                          <div className={`mt-4 p-3 border rounded-lg ${
                            sessionStatus.canJoin 
                              ? 'bg-blue-50 border-blue-200' 
                              : 'bg-gray-50 border-gray-200'
                          }`}>
                            <div className="flex items-center justify-between">
                              <div className="flex items-center">
                                <svg className={`w-5 h-5 mr-2 ${
                                  sessionStatus.canJoin ? 'text-blue-600' : 'text-gray-400'
                                }`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
                                </svg>
                                <div>
                                  <p className={`text-sm font-medium ${
                                    sessionStatus.canJoin ? 'text-blue-900' : 'text-gray-600'
                                  }`}>
                                    Zoom Meeting
                                    {sessionStatus.status === 'active' && ' 🟢'}
                                    {sessionStatus.status === 'starting_soon' && ' 🟡'}
                                  </p>
                                  <p className={`text-xs ${
                                    sessionStatus.canJoin ? 'text-blue-700' : 'text-gray-500'
                                  }`}>
                                    ID: {session.zoomMeeting.meetingId}
                                    {sessionStatus.status === 'upcoming' && ` • ${sessionStatus.message}`}
                                  </p>
                                </div>
                              </div>
                              {sessionStatus.canJoin ? (
                                <a
                                  href={session.zoomMeeting.joinUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center px-3 py-1.5 bg-blue-600 text-white text-xs font-medium rounded-lg hover:bg-blue-700 transition-colors"
                                >
                                  <svg className="w-3 h-3 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
                                  </svg>
                                  Join
                                </a>
                              ) : (
                                <button
                                  disabled
                                  className="inline-flex items-center px-3 py-1.5 bg-gray-300 text-gray-500 text-xs font-medium rounded-lg cursor-not-allowed"
                                >
                                  <svg className="w-3 h-3 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                                  </svg>
                                  {sessionStatus.timeUntilSession > 60 ? 'Later' : 'Soon'}
                                </button>
                              )}
                            </div>
                          </div>
                        );
                      })()}
                    </div>
                    <div className="mt-4 md:mt-0 md:ml-6 flex flex-col items-end">
                      <span className={`px-3 py-1 rounded-full text-sm font-medium ${getStatusColor(session.status)}`}>
                        {session.status.charAt(0).toUpperCase() + session.status.slice(1)}
                      </span>
                      <span className="text-lg font-bold text-gray-900 mt-2">₹{session.price}</span>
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
    </ProfileLayout>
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
          <h4 className="text-lg font-semibold text-gray-900">{session.trainerName}</h4>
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
            <span className="flex items-center">
              <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
              </svg>
              {session.trainerPhone ? (
                <a href={`tel:${session.trainerPhone}`} className="text-blue-600 hover:text-blue-800 font-medium">
                  {session.trainerPhone}
                </a>
              ) : (
                <span className="text-gray-400 italic">Phone not available</span>
              )}
            </span>
          </div>
        </div>
        <div className="mt-4 md:mt-0 md:ml-6 flex flex-col items-end">
          <span className="px-3 py-1 rounded-full text-sm font-medium bg-blue-100 text-blue-800">
            Completed
          </span>
          <span className="text-lg font-bold text-gray-900 mt-2">₹{session.price}</span>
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

export default UserSessionsPage; 