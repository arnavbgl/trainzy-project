import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useUser } from '../contexts/UserContext';
import useAuthenticatedApi from '../hooks/useAuthenticatedApi';
import TrainerTermsModal from './TrainerTermsModal';

const ProfileLayout = ({ children, activeSection }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, isSignedIn, loading: userLoading } = useUser(); // Use centralized user context
  const { apiService } = useAuthenticatedApi();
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
  const [successMessage, setSuccessMessage] = useState('');
  const [showTrainerModal, setShowTrainerModal] = useState(false);

  useEffect(() => {
    if (location.state?.message) {
      setSuccessMessage(location.state.message);
      setTimeout(() => setSuccessMessage(''), 5000);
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
    
    // Set loading to false once user data is available or loading is complete
    if (!userLoading) {
      setLoading(false);
    }
  }, [user, location, userLoading]);

  // Check if user is a trainer from centralized data
  const isTrainer = user?.isTrainer || user?.userType === 'trainer';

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
                  onClick={() => navigate('/profile')}
                  className={`w-full text-left px-4 py-2 rounded-lg transition duration-300 ${
                    activeSection === 'profile'
                      ? 'bg-green-50 text-green-700 font-medium'
                      : 'text-gray-700 hover:bg-gray-50'
                  }`}
                >
                  Profile Information
                </button>
                <button
                  onClick={() => navigate('/profile/sessions')}
                  className={`w-full text-left px-4 py-2 rounded-lg transition duration-300 ${
                    activeSection === 'sessions'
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
            {children}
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

export default ProfileLayout; 