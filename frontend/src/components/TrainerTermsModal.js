import React, { useState } from 'react';

const TrainerTermsModal = ({ isOpen, onClose, onAccept }) => {
  const [isAccepted, setIsAccepted] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleAccept = async () => {
    if (!isAccepted) return;
    
    setLoading(true);
    try {
      await onAccept();
    } catch (error) {
      console.error('Error accepting terms:', error);
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-xl max-w-4xl w-full max-h-[90vh] overflow-hidden">
        {/* Header */}
        <div className="bg-gradient-to-r from-green-600 to-blue-600 text-white p-6">
          <div className="flex justify-between items-center">
            <h2 className="text-2xl font-bold">Trainer Terms & Conditions</h2>
            <button 
              onClick={onClose}
              className="text-white hover:text-gray-200 text-2xl"
            >
              ×
            </button>
          </div>
          <p className="mt-2 opacity-90">Please read and accept the terms below to become a trainer</p>
        </div>

        {/* Content */}
        <div className="p-6 overflow-y-auto max-h-[calc(90vh-200px)]">
          
          {/* Payment & Earnings Section */}
          <div className="mb-8">
            <div className="flex items-center mb-4">
              <span className="text-2xl mr-3">💰</span>
              <h3 className="text-xl font-semibold text-gray-900">Payment & Earnings</h3>
            </div>
            
            <div className="space-y-4">
              <div className="bg-red-50 border border-red-200 rounded-lg p-4">
                <h4 className="font-semibold text-red-800 mb-2">KYC Verification Required</h4>
                <p className="text-red-700 text-sm">Complete KYC verification is mandatory to receive payments. Ensure all documents are submitted and approved.</p>
              </div>

              <div className="bg-red-50 border border-red-200 rounded-lg p-4">
                <h4 className="font-semibold text-red-800 mb-2">Minimum Session Requirement</h4>
                <p className="text-red-700 text-sm">You must complete at least 5 successful sessions before your first payout is processed.</p>
              </div>

              <div className="bg-red-50 border border-red-200 rounded-lg p-4">
                <h4 className="font-semibold text-red-800 mb-2">Platform Fee Structure</h4>
                <div className="text-red-700 text-sm space-y-2">
                  <p><strong>Personal Training Sessions:</strong> 5% of your session earnings will be deducted as platform fee.</p>
                  <p><strong>Online Training Sessions:</strong> 10% of your session earnings will be deducted as platform fee.</p>
                  <p className="text-xs">This covers platform maintenance, support, marketing, and payment processing. Note: Clients pay no additional platform fees.</p>
                </div>
              </div>

              <div className="bg-gray-50 border border-gray-200 rounded-lg p-4">
                <h4 className="font-semibold text-gray-800 mb-2">Payment Schedule</h4>
                <p className="text-gray-700 text-sm">Payments are processed weekly on Fridays for completed sessions from the previous week (Monday to Sunday).</p>
              </div>

              <div className="bg-gray-50 border border-gray-200 rounded-lg p-4">
                <h4 className="font-semibold text-gray-800 mb-2">Session Completion</h4>
                <p className="text-gray-700 text-sm">Sessions are considered complete only when both trainer and client confirm attendance. Disputed sessions may delay payment.</p>
              </div>

              <div className="bg-gray-50 border border-gray-200 rounded-lg p-4">
                <h4 className="font-semibold text-gray-800 mb-2">Refund Policy</h4>
                <p className="text-gray-700 text-sm">If a client requests a refund for a valid reason, the trainer fee may be withheld until the matter is resolved.</p>
              </div>
            </div>
          </div>

          {/* Professional Conduct Section */}
          <div className="mb-8">
            <div className="flex items-center mb-4">
              <span className="text-2xl mr-3">🎯</span>
              <h3 className="text-xl font-semibold text-gray-900">Professional Conduct</h3>
            </div>
            
            <div className="space-y-4">
              <div className="bg-red-50 border border-red-200 rounded-lg p-4">
                <h4 className="font-semibold text-red-800 mb-2">Professional Behavior</h4>
                <p className="text-red-700 text-sm">Maintain professional conduct at all times. Be respectful, punctual, and focused during sessions.</p>
              </div>

              <div className="bg-gray-50 border border-gray-200 rounded-lg p-4">
                <h4 className="font-semibold text-gray-800 mb-2">Client Communication</h4>
                <p className="text-gray-700 text-sm">All communication with clients should happen through the platform. Maintain appropriate boundaries and professionalism.</p>
              </div>

              <div className="bg-gray-50 border border-gray-200 rounded-lg p-4">
                <h4 className="font-semibold text-gray-800 mb-2">Safety Standards</h4>
                <p className="text-gray-700 text-sm">Prioritize client safety. Ensure proper form, appropriate intensity, and consider any health conditions or limitations.</p>
              </div>
            </div>
          </div>

          {/* Account Management Section */}
          <div className="mb-8">
            <div className="flex items-center mb-4">
              <span className="text-2xl mr-3">⚙️</span>
              <h3 className="text-xl font-semibold text-gray-900">Account Management</h3>
            </div>
            
            <div className="space-y-4">
              <div className="bg-red-50 border border-red-200 rounded-lg p-4">
                <h4 className="font-semibold text-red-800 mb-2">Profile Accuracy</h4>
                <p className="text-red-700 text-sm">Keep your profile information, certifications, and availability up to date. False information may result in account suspension.</p>
              </div>

              <div className="bg-gray-50 border border-gray-200 rounded-lg p-4">
                <h4 className="font-semibold text-gray-800 mb-2">Account Suspension</h4>
                <p className="text-gray-700 text-sm">Accounts may be suspended for violations of terms, client complaints, or failure to maintain professional standards.</p>
              </div>

              <div className="bg-gray-50 border border-gray-200 rounded-lg p-4">
                <h4 className="font-semibold text-gray-800 mb-2">Data Privacy</h4>
                <p className="text-gray-700 text-sm">Respect client privacy and confidentiality. Do not share client information or use it for purposes outside the platform.</p>
              </div>
            </div>
          </div>

          {/* Platform Policies Section */}
          <div className="mb-8">
            <div className="flex items-center mb-4">
              <span className="text-2xl mr-3">📋</span>
              <h3 className="text-xl font-semibold text-gray-900">Platform Policies</h3>
            </div>
            
            <div className="space-y-4">
              <div className="bg-red-50 border border-red-200 rounded-lg p-4">
                <h4 className="font-semibold text-red-800 mb-2">No External Transactions</h4>
                <p className="text-red-700 text-sm">All bookings and payments must go through the platform. Direct transactions with clients are prohibited.</p>
              </div>

              <div className="bg-gray-50 border border-gray-200 rounded-lg p-4">
                <h4 className="font-semibold text-gray-800 mb-2">Content Guidelines</h4>
                <p className="text-gray-700 text-sm">Profile content, photos, and descriptions must be appropriate and professional. No misleading or inappropriate content.</p>
              </div>

              <div className="bg-gray-50 border border-gray-200 rounded-lg p-4">
                <h4 className="font-semibold text-gray-800 mb-2">Dispute Resolution</h4>
                <p className="text-gray-700 text-sm">Any disputes with clients should be reported to platform support. We provide mediation services when needed.</p>
              </div>
            </div>
          </div>

          {/* Agreement Section */}
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-6">
            <div className="flex items-center mb-4">
              <span className="text-2xl mr-3">✅</span>
              <h3 className="text-lg font-semibold text-blue-900">Agreement Acknowledgment</h3>
            </div>
            <p className="text-blue-800 mb-4 text-sm">
              By accepting these terms, you acknowledge that you have read, understood, 
              and agree to comply with all the terms and conditions outlined above.
            </p>
            <p className="text-blue-700 text-xs">
              <strong>Last Updated:</strong> January 2025 | <strong>Version:</strong> 2.0
            </p>
          </div>
        </div>

        {/* Footer */}
        <div className="bg-gray-50 p-6 border-t">
          <div className="flex items-center justify-between">
            <label className="flex items-center cursor-pointer">
              <input
                type="checkbox"
                checked={isAccepted}
                onChange={(e) => setIsAccepted(e.target.checked)}
                className="w-5 h-5 text-green-600 border-gray-300 rounded focus:ring-green-500"
              />
              <span className="ml-3 text-sm font-medium text-gray-900">
                I have read and agree to the Terms and Conditions
              </span>
            </label>
            
            <div className="flex space-x-4">
              <button
                onClick={onClose}
                className="px-6 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 transition duration-300"
              >
                Cancel
              </button>
              <button
                onClick={handleAccept}
                disabled={!isAccepted || loading}
                className={`px-6 py-2 rounded-lg font-semibold transition duration-300 ${
                  isAccepted && !loading
                    ? 'bg-green-600 hover:bg-green-700 text-white'
                    : 'bg-gray-300 text-gray-500 cursor-not-allowed'
                }`}
              >
                {loading ? 'Processing...' : 'Accept & Continue'}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default TrainerTermsModal;
