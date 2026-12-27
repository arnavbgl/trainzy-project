import React from 'react';
import EmptyTrainerState from './EmptyTrainerState';

const EmptyTrainerStateDemo = () => {
  const handleBecomeTrainer = () => {
    alert('Would navigate to trainer registration page');
  };

  const handleReferFriend = () => {
    alert('Would open share dialog or copy referral link');
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <h1 className="text-2xl font-bold text-gray-900">Empty State Component Demo</h1>
          <p className="text-gray-600 mt-1">Preview of the "No Trainers Found" empty state component</p>
        </div>
      </div>

      {/* Demo Section */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Mock search header */}
        <div className="py-8">
          <div className="flex justify-between items-center mb-8">
            <div>
              <h2 className="text-3xl font-bold text-gray-900 mb-2">
                No trainers found
              </h2>
              <p className="text-gray-600">
                We searched within 20km of your location but couldn't find any trainers.
              </p>
              <p className="text-sm text-gray-500 mt-1">
                Showing 0 - 0 of 0 trainers
              </p>
            </div>
          </div>

          {/* Empty State Component */}
          <EmptyTrainerState 
            onBecomeTrainer={handleBecomeTrainer}
            onReferFriend={handleReferFriend}
          />
        </div>

        {/* Usage Instructions */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 mb-8">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Component Usage</h3>
          <div className="space-y-4">
            <div>
              <h4 className="font-medium text-gray-800 mb-2">Props:</h4>
              <ul className="text-sm text-gray-600 space-y-1 ml-4">
                <li><code className="bg-gray-100 px-2 py-1 rounded">onBecomeTrainer</code> - Function called when "Become a Trainer" is clicked</li>
                <li><code className="bg-gray-100 px-2 py-1 rounded">onReferFriend</code> - Function called when "Refer a Friend" is clicked</li>
              </ul>
            </div>
            
            <div>
              <h4 className="font-medium text-gray-800 mb-2">Features:</h4>
              <ul className="text-sm text-gray-600 space-y-1 ml-4">
                <li>• Animated illustration with dumbbells and search icon</li>
                <li>• Responsive design that works on mobile and desktop</li>
                <li>• Three call-to-action options with different priorities</li>
                <li>• Floating animation elements for visual interest</li>
                <li>• Positive, opportunity-driven messaging</li>
                <li>• Built-in share functionality for referrals</li>
                <li>• Analytics tracking for user actions</li>
              </ul>
            </div>

            <div>
              <h4 className="font-medium text-gray-800 mb-2">Integration:</h4>
              <pre className="bg-gray-50 p-4 rounded-lg text-sm overflow-x-auto">
{`import EmptyTrainerState from '../components/EmptyTrainerState';

// In your component
{trainers.length === 0 ? (
  <EmptyTrainerState 
    onBecomeTrainer={handleBecomeTrainer}
    onReferFriend={handleReferFriend}
  />
) : (
  // Show trainers list
)}`}
              </pre>
            </div>
          </div>
        </div>

        {/* Design System Colors */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 mb-8">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Design System</h3>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="text-center">
              <div className="w-16 h-16 bg-gradient-to-r from-green-500 to-green-600 rounded-lg mx-auto mb-2"></div>
              <p className="text-sm font-medium text-gray-800">Primary Green</p>
              <p className="text-xs text-gray-500">Become Trainer</p>
            </div>
            <div className="text-center">
              <div className="w-16 h-16 bg-blue-500 rounded-lg mx-auto mb-2"></div>
              <p className="text-sm font-medium text-gray-800">Blue Accent</p>
              <p className="text-xs text-gray-500">Refer Friend</p>
            </div>
            <div className="text-center">
              <div className="w-16 h-16 bg-gradient-to-br from-blue-50 to-green-50 rounded-lg mx-auto mb-2 border"></div>
              <p className="text-sm font-medium text-gray-800">Background</p>
              <p className="text-xs text-gray-500">Illustration</p>
            </div>
            <div className="text-center">
              <div className="w-16 h-16 bg-gray-100 rounded-lg mx-auto mb-2 border"></div>
              <p className="text-sm font-medium text-gray-800">Neutral</p>
              <p className="text-xs text-gray-500">Cards & Text</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default EmptyTrainerStateDemo;
