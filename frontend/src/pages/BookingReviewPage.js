import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import useAuthenticatedApi from '../hooks/useAuthenticatedApi';
import toast, { Toaster } from 'react-hot-toast';
import { getSessionStatus, formatTimeUntilSession, getStatusColor } from '../utils/sessionTime';

const BookingReviewPage = () => {
  const { bookingId } = useParams();
  const navigate = useNavigate();
  const { apiService, isAuthenticated } = useAuthenticatedApi();
  
  const [booking, setBooking] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [rating, setRating] = useState(0);
  const [review, setReview] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [sessionStatus, setSessionStatus] = useState(null);

  useEffect(() => {
    if (isAuthenticated && bookingId) {
      fetchBookingDetails();
    }
  }, [isAuthenticated, bookingId]);

  // Update session status every minute for online sessions
  useEffect(() => {
    if (booking && booking.isOnlineSession) {
      const updateStatus = () => {
        const status = getSessionStatus(new Date(booking.sessionDate + 'T00:00:00'), booking.sessionTime);
        setSessionStatus(status);
      };
      
      // Update immediately
      updateStatus();
      
      // Update every minute
      const interval = setInterval(updateStatus, 60000);
      
      return () => clearInterval(interval);
    }
  }, [booking]);

  const fetchBookingDetails = async () => {
    try {
      setLoading(true);
      const response = await apiService.getBookingById(bookingId);
      
      if (response.success) {
        const bookingData = response.data;
        
        // Format the booking data for the UI
        const formattedBooking = {
          id: bookingData._id,
          trainer: {
            name: bookingData.trainerId?.name || 'Unknown Trainer',
            photo: bookingData.trainerId?.profileImage || 'https://images.unsplash.com/photo-1571019613454-1cb2f99b2d8b?ixlib=rb-4.0.3&auto=format&fit=crop&w=500&q=80',
            specialization: bookingData.trainerId?.title || bookingData.trainerId?.specializations?.[0] || 'Personal Trainer',
            bio: bookingData.trainerId?.bio || 'Professional fitness trainer'
          },
          sessionDate: new Date(bookingData.sessionDate).toLocaleDateString('en-IN', {
            year: 'numeric',
            month: 'long',
            day: 'numeric'
          }),
          sessionTime: bookingData.timeSlot || bookingData.sessionTime,
          duration: bookingData.duration || 60,
          amount: bookingData.amount,
          status: bookingData.status,
          location: bookingData.location,
          sessionType: bookingData.sessionType,
          service: bookingData.service,
          notes: bookingData.notes,
          rating: bookingData.rating,
          review: bookingData.review,
          zoomMeeting: bookingData.zoomMeeting,
          isOnlineSession: bookingData.service === 'online' || bookingData.sessionType === 'Online'
        };
        
        setBooking(formattedBooking);
        if (formattedBooking.rating) {
          setRating(formattedBooking.rating);
          setReview(formattedBooking.review || '');
          setSubmitted(true);
        }
      } else {
        throw new Error(response.message || 'Failed to fetch booking details');
      }
    } catch (error) {
      console.error('Error fetching booking details:', error);
      toast.error('Failed to load session details. Please try again.', {
        duration: 4000,
        position: 'top-right',
      });
    } finally {
      setLoading(false);
    }
  };

  const handleSubmitReview = async () => {
    if (rating === 0) {
      toast.error('Please select a rating', {
        duration: 4000,
        position: 'top-right',
      });
      return;
    }

    try {
      setSubmitting(true);
      
      
      const response = await apiService.submitBookingReview(bookingId, { 
        rating, 
        review: review.trim() 
      });
      
      
      if (response.success) {
        // Update local state with the response data
        const updatedBookingData = response.data;
        setBooking(prev => ({ 
          ...prev, 
          rating: updatedBookingData.rating, 
          review: updatedBookingData.review 
        }));
        setSubmitted(true);
        
        // Show success message
        toast.success('Review submitted successfully!', {
          duration: 4000,
          position: 'top-right',
        });
        
        setTimeout(() => {
          navigate('/user-details', { state: { activeTab: 'history' } });
        }, 2000);
      } else {
        throw new Error(response.message || 'Failed to submit review');
      }
    } catch (error) {
      console.error('Error submitting review:', error);
      const errorMessage = error.message || 'Failed to submit review. Please try again.';
      toast.error(errorMessage, {
        duration: 4000,
        position: 'top-right',
      });
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-green-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading session details...</p>
        </div>
      </div>
    );
  }

  if (!booking) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <p className="text-xl text-gray-600 mb-4">Session not found</p>
          <button 
            className="bg-green-600 text-white px-6 py-3 rounded-lg hover:bg-green-700 transition-colors"
            onClick={() => navigate('/user-details')}
          >
            Back to Details
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Toaster />
      {/* Header */}
      <div className="bg-white shadow-sm">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="py-6">
            <button 
              onClick={() => navigate('/user-details')}
              className="text-green-600 hover:text-green-700 flex items-center mb-4"
            >
              <svg className="w-5 h-5 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
              </svg>
              Back to My Details
            </button>
            <h1 className="text-3xl font-bold text-gray-900">
              {submitted ? 'Review Submitted' : 'Rate Your Session'}
            </h1>
            <p className="text-gray-600 mt-1">
              {submitted ? 'Thank you for your feedback!' : 'Share your experience with this training session'}
            </p>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Session Details Card */}
        <div className="bg-white rounded-xl shadow-sm p-6 mb-8">
          <div className="flex items-start space-x-6">
            <img
              src={booking.trainer.photo}
              alt={booking.trainer.name}
              className="w-24 h-24 rounded-full object-cover"
            />
            <div className="flex-1">
              <h2 className="text-2xl font-bold text-gray-900 mb-2">{booking.trainer.name}</h2>
              <p className="text-lg text-green-600 mb-3">{booking.trainer.specialization}</p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm text-gray-600">
                <div className="flex items-center">
                  <svg className="w-5 h-5 mr-2 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                  </svg>
                  {booking.sessionDate} at {booking.sessionTime}
                </div>
                <div className="flex items-center">
                  <svg className="w-5 h-5 mr-2 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  {booking.duration} minutes
                </div>
                <div className="flex items-center">
                  <svg className="w-5 h-5 mr-2 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                  </svg>
                  {booking.location}
                </div>
                <div className="flex items-center">
                  <svg className="w-5 h-5 mr-2 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1" />
                  </svg>
                  ₹{booking.amount}
                </div>
              </div>
              
              {/* Zoom Meeting Details for Online Sessions */}
              {booking.isOnlineSession && booking.zoomMeeting && (
                <div className="mt-4 p-4 bg-blue-50 border border-blue-200 rounded-lg">
                  <div className="flex items-center mb-3">
                    <svg className="w-6 h-6 mr-2 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
                    </svg>
                    <h4 className="text-lg font-semibold text-blue-900">Online Session - Zoom Meeting</h4>
                  </div>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                    <div>
                      <p className="text-sm font-medium text-blue-800 mb-1">Meeting ID</p>
                      <p className="text-sm text-blue-700 font-mono">{booking.zoomMeeting.meetingId}</p>
                    </div>
                    {booking.zoomMeeting.meetingPassword && (
                      <div>
                        <p className="text-sm font-medium text-blue-800 mb-1">Password</p>
                        <p className="text-sm text-blue-700 font-mono">{booking.zoomMeeting.meetingPassword}</p>
                      </div>
                    )}
                  </div>
                  
                  <div className="flex flex-col sm:flex-row gap-3">
                    {sessionStatus?.canJoin ? (
                      <a
                        href={booking.zoomMeeting.joinUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center px-4 py-2 bg-blue-600 text-white text-sm font-medium rounded-lg hover:bg-blue-700 transition-colors"
                      >
                        <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
                        </svg>
                        Join Meeting
                      </a>
                    ) : (
                      <button
                        disabled
                        className="inline-flex items-center px-4 py-2 bg-gray-300 text-gray-500 text-sm font-medium rounded-lg cursor-not-allowed"
                      >
                        <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                        </svg>
                        Session Not Started
                      </button>
                    )}
                    <button
                      onClick={() => navigator.clipboard.writeText(booking.zoomMeeting.joinUrl)}
                      className="inline-flex items-center px-4 py-2 bg-gray-100 text-gray-700 text-sm font-medium rounded-lg hover:bg-gray-200 transition-colors"
                    >
                      <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
                      </svg>
                      Copy Link
                    </button>
                  </div>
                  
                  {sessionStatus && (
                    <div className={`mt-3 p-3 border rounded-lg ${
                      sessionStatus.canJoin 
                        ? 'bg-green-50 border-green-200' 
                        : 'bg-yellow-50 border-yellow-200'
                    }`}>
                      <div className="flex items-start">
                        <svg className={`w-5 h-5 mr-2 mt-0.5 ${
                          sessionStatus.canJoin ? 'text-green-600' : 'text-yellow-600'
                        }`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                        </svg>
                        <div className={`text-sm ${
                          sessionStatus.canJoin ? 'text-green-800' : 'text-yellow-800'
                        }`}>
                          <p className="font-medium">
                            {sessionStatus.status === 'active' && '🟢 Session Active'}
                            {sessionStatus.status === 'starting_soon' && '🟡 Starting Soon'}
                            {sessionStatus.status === 'upcoming' && '⏰ Session Scheduled'}
                            {sessionStatus.status === 'ended' && '🔴 Session Ended'}
                          </p>
                          <p className="mt-1">{sessionStatus.message}</p>
                          {sessionStatus.status === 'upcoming' && (
                            <p className="mt-1">• You can join 10 minutes before your session time</p>
                          )}
                          <p>• Your trainer will host the session and has full meeting controls</p>
                          <p>• The meeting is secure and private for just you and your trainer</p>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              )}
              
              {booking.notes && (
                <div className="mt-4 p-3 bg-gray-50 rounded-lg">
                  <p className="text-sm text-gray-700">
                    <span className="font-medium">Session Notes:</span> {booking.notes}
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Review Form or Display */}
        <div className="bg-white rounded-xl shadow-sm p-6">
          {submitted ? (
            /* Review Display */
            <div className="text-center">
              <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <svg className="w-8 h-8 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                </svg>
              </div>
              <h3 className="text-xl font-semibold text-gray-900 mb-4">Review Submitted Successfully!</h3>
              
              <div className="max-w-md mx-auto">
                <div className="flex justify-center space-x-1 mb-4">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <svg
                      key={star}
                      className={`w-6 h-6 ${star <= rating ? 'text-yellow-400' : 'text-gray-300'}`}
                      fill="currentColor"
                      viewBox="0 0 20 20"
                    >
                      <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                    </svg>
                  ))}
                </div>
                
                {review && (
                  <div className="bg-gray-50 p-4 rounded-lg mb-6">
                    <p className="text-gray-700 text-left">{review}</p>
                  </div>
                )}
                
                <p className="text-gray-600 mb-6">
                  Your review will help other users find great trainers and help {booking.trainer.name} improve their services.
                </p>
                
                <button
                  onClick={() => navigate('/user-details')}
                  className="bg-green-600 text-white px-6 py-3 rounded-lg hover:bg-green-700 transition-colors"
                >
                  Back to My Details
                </button>
              </div>
            </div>
          ) : (
            /* Review Form */
            <div>
              <h3 className="text-xl font-semibold text-gray-900 mb-6">How was your session with {booking.trainer.name}?</h3>
              
              {/* Rating */}
              <div className="mb-6">
                <label className="block text-sm font-medium text-gray-700 mb-3">Your Rating</label>
                <div className="flex items-center space-x-2">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      onClick={() => setRating(star)}
                      className={`w-10 h-10 ${star <= rating ? 'text-yellow-400' : 'text-gray-300'} hover:text-yellow-400 transition-colors`}
                    >
                      <svg fill="currentColor" viewBox="0 0 20 20">
                        <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                      </svg>
                    </button>
                  ))}
                  {rating > 0 && (
                    <span className="ml-3 text-sm text-gray-600">
                      {rating === 1 ? 'Poor' : rating === 2 ? 'Fair' : rating === 3 ? 'Good' : rating === 4 ? 'Very Good' : 'Excellent'}
                    </span>
                  )}
                </div>
              </div>
              
              {/* Review Text */}
              <div className="mb-6">
                <label className="block text-sm font-medium text-gray-700 mb-3">
                  Share Your Experience (Optional)
                </label>
                <textarea
                  value={review}
                  onChange={(e) => setReview(e.target.value)}
                  placeholder="Tell others about your session. What did you like? What could be improved?"
                  className="w-full p-4 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent resize-none"
                  rows={4}
                  maxLength={1000}
                />
                <p className="text-xs text-gray-500 mt-1">{review.length}/1000 characters</p>
              </div>
              
              {/* Submit Button */}
              <div className="flex items-center justify-between">
                <button
                  onClick={() => navigate('/user-details')}
                  className="px-6 py-3 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
                >
                  Skip Review
                </button>
                <button
                  onClick={handleSubmitReview}
                  disabled={rating === 0 || submitting}
                  className="px-6 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                >
                  {submitting ? 'Submitting...' : 'Submit Review'}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default BookingReviewPage;