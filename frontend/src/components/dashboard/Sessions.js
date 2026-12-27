import React, { useState, useEffect } from 'react';
import useAuthenticatedApi from '../../hooks/useAuthenticatedApi';

const Sessions = () => {
  const { apiService, isAuthenticated } = useAuthenticatedApi();
  const [activeTab, setActiveTab] = useState('upcoming');
  const [upcomingSessions, setUpcomingSessions] = useState([]);
  const [pastSessions, setPastSessions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [showReviewModal, setShowReviewModal] = useState(false);
  const [selectedReview, setSelectedReview] = useState(null);
  const [selectedFeedback, setSelectedFeedback] = useState(new Set());
  const [savingSelection, setSavingSelection] = useState(false);

  useEffect(() => {
    if (isAuthenticated) {
      fetchSessionsData();
    }
  }, [isAuthenticated]);

  const fetchSessionsData = async () => {
    try {
      setLoading(true);
      setError(null);

      // Fetch upcoming sessions and session history in parallel
      const [upcomingResponse, historyResponse] = await Promise.allSettled([
        apiService.getTrainerUpcomingSessions(),
        apiService.getTrainerSessionHistory({ limit: 20 })
      ]);

      // Process upcoming sessions
      if (upcomingResponse.status === 'fulfilled' && upcomingResponse.value.success) {
        const upcomingData = upcomingResponse.value.data.map(session => ({
          id: session._id,
          client: `${session.userId?.firstName || ''} ${session.userId?.lastName || ''}`.trim() || 'Unknown Client',
          service: getServiceDisplayName(session.service),
          date: new Date(session.sessionDate).toLocaleDateString('en-US', {
            year: 'numeric',
            month: 'short',
            day: 'numeric'
          }),
          time: session.timeSlot || '10:00 AM',
          duration: '60 min',
          location: session.location || 'Not specified',
          status: session.status,
          avatar: getClientAvatar(session.userId?.firstName)
        }));
        setUpcomingSessions(upcomingData);
      } else {
        console.error('Failed to fetch upcoming sessions:', upcomingResponse.reason);
        setUpcomingSessions([]);
      }

      // Process session history (completed/past sessions)
      if (historyResponse.status === 'fulfilled' && historyResponse.value.success) {
        const historyData = historyResponse.value.data.sessions
          // .filter(session => session.status === 'completed' || session.status === 'cancelled' ||')
          .map(session => ({
            id: session._id,
            client: `${session.userId?.firstName || ''} ${session.userId?.lastName || ''}`.trim() || 'Unknown Client',
            service: getServiceDisplayName(session.service),
            date: new Date(session.sessionDate).toLocaleDateString('en-US', {
              year: 'numeric',
              month: 'short',
              day: 'numeric'
            }),
            time: session.timeSlot || '10:00 AM',
            duration: '60 min',
            location: session.location || 'Not specified',
            status: session.status,
            rating: session.rating || 0,
            review: session.review || '',
            avatar: getClientAvatar(session.userId?.firstName)
          }));
        setPastSessions(historyData);
        
        // Load existing selected feedback
        loadSelectedFeedback();
      } else {
        console.error('Failed to fetch session history:', historyResponse.reason);
        setPastSessions([]);
      }

    } catch (error) {
      console.error('Error fetching sessions data:', error);
      setError('Failed to load sessions data');
      setUpcomingSessions([]);
      setPastSessions([]);
    } finally {
      setLoading(false);
    }
  };

  const getServiceDisplayName = (service) => {
    switch (service) {
      case 'personal': return '1-to-1 Session';
      case 'group': return 'Group Class';
      case 'online': return 'Online Session';
      default: return 'Personal Training';
    }
  };

  const getClientAvatar = (firstName) => {
    const avatars = ['👨‍💼', '👩‍💼', '👨‍💻', '👩‍🎓', '👨‍🎨', '👩‍🚀'];
    if (!firstName) return avatars[0];
    return avatars[firstName.charCodeAt(0) % avatars.length];
  };

  const openReviewModal = (session) => {
    setSelectedReview({
      client: session.client,
      date: session.date,
      service: session.service,
      rating: session.rating,
      review: session.review
    });
    setShowReviewModal(true);
  };

  const closeReviewModal = () => {
    setShowReviewModal(false);
    setSelectedReview(null);
  };

  const handleFeedbackSelection = (sessionId, isSelected) => {
    const newSelected = new Set(selectedFeedback);
    
    if (isSelected && newSelected.size >= 10) {
      // Show toast error for max limit
      return;
    }
    
    if (isSelected) {
      newSelected.add(sessionId);
    } else {
      newSelected.delete(sessionId);
    }
    
    setSelectedFeedback(newSelected);
    
    // Auto-save selection
    saveFeedbackSelection(newSelected);
  };

  const loadSelectedFeedback = async () => {
    try {
      // Get trainer profile data which includes selected feedback
      const response = await apiService.getTrainerProfileData();
      
      if (response.success && response.data) {
        const feedbackArray = response.data.selectedFeedback || [];
        const selectedSet = new Set(feedbackArray);
        setSelectedFeedback(selectedSet);
      }
    } catch (error) {
      console.error('Error loading selected feedback:', error);
    }
  };

  const saveFeedbackSelection = async (selectedSet) => {
    try {
      setSavingSelection(true);
      const selectedIds = Array.from(selectedSet);
      
      // Call API to save selection
      const response = await apiService.updateTrainerFeedbackSelection(selectedIds);
      
      if (!response.success) {
        console.error('Failed to save feedback selection:', response);
      }
    } catch (error) {
      console.error('Error saving feedback selection:', error);
    } finally {
      setSavingSelection(false);
    }
  };

  const currentSessions = activeTab === 'upcoming' ? upcomingSessions : pastSessions;

  const getStatusColor = (status) => {
    switch (status) {
      case 'confirmed': return 'bg-green-100 text-green-800';
      case 'pending': return 'bg-yellow-100 text-yellow-800';
      case 'completed': return 'bg-blue-100 text-blue-800';
      case 'cancelled': return 'bg-red-100 text-red-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="flex justify-between items-center">
          <h1 className="text-2xl font-bold text-gray-900">Sessions</h1>
        </div>
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="space-y-6">
        <div className="flex justify-between items-center">
          <h1 className="text-2xl font-bold text-gray-900">Sessions</h1>
        </div>
        <div className="text-center py-12">
          <div className="text-red-500 text-lg mb-4">{error}</div>
          <button 
            onClick={fetchSessionsData}
            className="bg-blue-600 text-white px-6 py-2 rounded-lg hover:bg-blue-700"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold text-gray-900">Sessions</h1>
      
      </div>

      {/* Session Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-6">
        <div className="bg-white p-6 rounded-2xl shadow-md">
          <div className="flex items-center space-x-3">
            <span className="text-2xl">📅</span>
            <div>
              <h3 className="text-2xl font-bold text-blue-600">{upcomingSessions.length}</h3>
              <p className="text-sm text-gray-600">Upcoming</p>
            </div>
          </div>
        </div>
        <div className="bg-white p-6 rounded-2xl shadow-md">
          <div className="flex items-center space-x-3">
            <span className="text-2xl">✅</span>
            <div>
              <h3 className="text-2xl font-bold text-green-600">
                {pastSessions.filter(s => s.status === 'completed').length}
              </h3>
              <p className="text-sm text-gray-600">Completed</p>
            </div>
          </div>
        </div>
        <div className="bg-white p-6 rounded-2xl shadow-md">
          <div className="flex items-center space-x-3">
            <span className="text-2xl">⏳</span>
            <div>
              <h3 className="text-2xl font-bold text-yellow-600">
                {upcomingSessions.filter(s => s.status === 'pending').length}
              </h3>
              <p className="text-sm text-gray-600">Pending</p>
            </div>
          </div>
        </div>
        <div className="bg-white p-6 rounded-2xl shadow-md">
          <div className="flex items-center space-x-3">
            <span className="text-2xl">❌</span>
            <div>
              <h3 className="text-2xl font-bold text-red-600">
                {pastSessions.filter(s => s.status === 'cancelled').length}
              </h3>
              <p className="text-sm text-gray-600">Cancelled</p>
            </div>
          </div>
        </div>
        <div className="bg-white p-6 rounded-2xl shadow-md border-l-4 border-purple-500">
          <div className="flex items-center space-x-3">
            <span className="text-2xl">👥</span>
            <div>
              <h3 className="text-2xl font-bold text-purple-600">
                {selectedFeedback.size}/10
              </h3>
              <p className="text-sm text-gray-600">On Profile</p>
            </div>
          </div>
        </div>
      </div>

      {/* Session Tabs */}
      <div className="bg-white rounded-2xl shadow-md overflow-hidden">
        <div className="border-b">
          <nav className="flex">
            <button
              onClick={() => setActiveTab('upcoming')}
              className={`px-6 py-4 font-medium ${
                activeTab === 'upcoming'
                  ? 'text-blue-600 border-b-2 border-blue-600'
                  : 'text-gray-600 hover:text-gray-800'
              }`}
            >
              Upcoming Sessions ({upcomingSessions.length})
            </button>
            <button
              onClick={() => setActiveTab('history')}
              className={`px-6 py-4 font-medium ${
                activeTab === 'history'
                  ? 'text-blue-600 border-b-2 border-blue-600'
                  : 'text-gray-600 hover:text-gray-800'
              }`}
            >
              Session History ({pastSessions.length})
            </button>
          </nav>
        </div>

        {/* Session List */}
        <div className="overflow-x-auto">
          <table className="w-full min-w-[800px]">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase whitespace-nowrap">Client</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase whitespace-nowrap">Service</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase whitespace-nowrap">Date & Time</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase whitespace-nowrap">Location</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase whitespace-nowrap">Status</th>
                {activeTab === 'history' && (
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase whitespace-nowrap">Review & Rating</th>
                )}
                {activeTab === 'history' && (
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase whitespace-nowrap">
                    Show on Profile
                    <div className="text-xs text-gray-400 mt-1">Max 10</div>
                  </th>
                )}
                {/* <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Actions</th> */}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {currentSessions.map((session) => (
                <tr key={session.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4">
                    <div className="flex items-center space-x-3">
                      <span className="text-2xl">{session.avatar}</span>
                      <div>
                        <div className="font-medium text-gray-900">{session.client}</div>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <div className="text-sm text-gray-900">{session.service}</div>
                    <div className="text-sm text-gray-500">{session.duration}</div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm text-gray-900">{session.date}</div>
                    <div className="text-sm text-gray-500">{session.time}</div>
                  </td>
                  <td className="px-6 py-4">
                    <span className="text-sm text-gray-900">{session.location}</span>
                  </td>
                  <td className="px-6 py-4">
                    <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${getStatusColor(session.status)}`}>
                      {session.status}
                    </span>
                  </td>
                  {activeTab === 'history' && (
                    <td className="px-6 py-4">
                      {(session.rating || session.review) ? (
                        <div 
                          className="cursor-pointer hover:bg-gray-100 p-2 rounded-lg transition-colors"
                          onClick={() => openReviewModal(session)}
                        >
                          {session.rating && (
                            <div className="flex items-center mb-1">
                              <span className="text-yellow-400 mr-1">⭐</span>
                              <span className="text-sm font-medium">{session.rating}/5</span>
                            </div>
                          )}
                          {session.review && (
                            <div className="flex items-center text-blue-600">
                              <span className="mr-1">💬</span>
                              <span className="text-xs">View Review</span>
                            </div>
                          )}
                          {!session.rating && !session.review && (
                            <span className="text-gray-400 text-sm">No feedback</span>
                          )}
                        </div>
                      ) : (
                        <span className="text-gray-400 text-sm">No feedback</span>
                      )}
                    </td>
                  )}
                  {activeTab === 'history' && (
                    <td className="px-6 py-4">
                      {(session.rating || session.review) ? (
                        <div className="flex items-center justify-center">
                          <input
                            type="checkbox"
                            checked={selectedFeedback.has(session.id)}
                            onChange={(e) => {
                              if (e.target.checked && selectedFeedback.size >= 10) {
                                alert('You can select maximum 10 feedback items for your profile');
                                return;
                              }
                              handleFeedbackSelection(session.id, e.target.checked);
                            }}
                            disabled={savingSelection}
                            className="w-4 h-4 text-green-600 bg-gray-100 border-gray-300 rounded focus:ring-green-500 focus:ring-2"
                          />
                        </div>
                      ) : (
                        <div className="flex items-center justify-center">
                          <span className="text-gray-400 text-xs">No feedback</span>
                        </div>
                      )}
                    </td>
                  )}
                  {/* <td className="px-6 py-4">
                    <div className="flex space-x-2">
                      {activeTab === 'upcoming' ? (
                        <>
                          <button className="text-blue-600 hover:text-blue-800 text-sm">Edit</button>
                          <button className="text-red-600 hover:text-red-800 text-sm">Cancel</button>
                        </>
                      ) : (
                        <>
                          <button className="text-blue-600 hover:text-blue-800 text-sm">View</button>
                          <button className="text-green-600 hover:text-green-800 text-sm">Repeat</button>
                        </>
                      )}
                    </div>
                  </td> */}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Review Modal */}
      {showReviewModal && selectedReview && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6">
              <div className="flex justify-between items-start mb-6">
                <h3 className="text-xl font-bold text-gray-900">Client Review</h3>
                <button 
                  onClick={closeReviewModal}
                  className="text-gray-400 hover:text-gray-600 p-1 rounded-full hover:bg-gray-100 transition-colors"
                >
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>

              <div className="space-y-4">
                {/* Client and Session Info */}
                <div className="bg-gray-50 p-4 rounded-lg">
                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <div>
                      <span className="text-gray-500">Client:</span>
                      <p className="font-medium text-gray-900">{selectedReview.client}</p>
                    </div>
                    <div>
                      <span className="text-gray-500">Date:</span>
                      <p className="font-medium text-gray-900">{selectedReview.date}</p>
                    </div>
                    <div className="col-span-2">
                      <span className="text-gray-500">Service:</span>
                      <p className="font-medium text-gray-900">{selectedReview.service}</p>
                    </div>
                  </div>
                </div>

                {/* Rating */}
                {selectedReview.rating && (
                  <div className="text-center">
                    <h4 className="text-lg font-semibold text-gray-900 mb-2">Rating</h4>
                    <div className="flex items-center justify-center space-x-1">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <span 
                          key={star}
                          className={`text-2xl ${
                            star <= selectedReview.rating ? 'text-yellow-400' : 'text-gray-300'
                          }`}
                        >
                          ⭐
                        </span>
                      ))}
                      <span className="ml-2 text-lg font-bold text-gray-700">
                        {selectedReview.rating}/5
                      </span>
                    </div>
                  </div>
                )}

                {/* Review Text */}
                {selectedReview.review && (
                  <div>
                    <h4 className="text-lg font-semibold text-gray-900 mb-3">Review</h4>
                    <div className="bg-blue-50 p-4 rounded-lg border-l-4 border-blue-400">
                      <p className="text-gray-700 leading-relaxed">"{selectedReview.review}"</p>
                    </div>
                  </div>
                )}

                {!selectedReview.rating && !selectedReview.review && (
                  <div className="text-center py-8">
                    <div className="text-gray-400 text-lg mb-2">📝</div>
                    <p className="text-gray-500">No feedback provided for this session</p>
                  </div>
                )}
              </div>

              <div className="mt-6 pt-4 border-t">
                <button
                  onClick={closeReviewModal}
                  className="w-full bg-gray-100 text-gray-700 py-2 px-4 rounded-lg hover:bg-gray-200 transition-colors font-medium"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Sessions;