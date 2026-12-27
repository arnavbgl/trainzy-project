import React from 'react';
import TokenDebug from '../debug/TokenDebug';
import TrainerProfileShareBanner from './TrainerProfileShareBanner';

const DashboardOverview = ({ dashboardData, profileData }) => {
  // Check if data is still loading or if there's an error
  const isLoading = !dashboardData || !profileData;
  const hasError = dashboardData && !dashboardData.success;
  
  // Helper function to format numbers
  const formatNumber = (num) => {
    if (num === null || num === undefined) return 0;
    return typeof num === 'number' ? num : parseInt(num) || 0;
  };
  
  // Helper function to format rating
  const formatRating = (rating) => {
    if (!rating || rating === '0.0' || rating === 0) return '0.0';
    return typeof rating === 'string' ? rating : rating.toFixed(1);
  };
  
  // Format the metrics with proper data handling
  const totalRatings = formatNumber(dashboardData?.data?.totalRatings);
  const averageRating = formatRating(dashboardData?.data?.averageRating);
  
  const metrics = [
    {
      title: 'Total Sessions',
      value: formatNumber(dashboardData?.data?.totalSessions),
      icon: '📊'
    },
    {
      title: 'Active Clients',
      value: formatNumber(dashboardData?.data?.activeClients),
      icon: '👥'
    },
    {
      title: 'Upcoming Sessions',
      value: formatNumber(dashboardData?.data?.upcomingSessions),
      icon: '📅',
      subtitle: 'Next 7 days'
    },
    {
      title: 'Average Rating',
      value: averageRating,
      icon: '⭐',
      subtitle: totalRatings > 0 ? `Based on ${totalRatings} review${totalRatings === 1 ? '' : 's'}` : 'No reviews yet'
    }
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900 mb-2">Dashboard Overview</h1>
        <p className="text-gray-600">Welcome back! Here's your performance summary.</p>
      </div>

      {/* Trainer Profile Share Banner */}
      <TrainerProfileShareBanner 
        trainerId={profileData?.data?.trainer?._id}
        trainerName={`${profileData?.data?.user?.firstName || ''} ${profileData?.data?.user?.lastName || ''}`.trim()}
      />

      {/* Token Debug Component */}
      {/* <TokenDebug /> */}

      {/* Metrics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {metrics.map((metric, index) => (
          <div
            key={index}
            className="bg-white p-6 rounded-2xl shadow-md hover:shadow-lg transition-all duration-300 hover:-translate-y-1"
          >
            <div className="flex items-center justify-between mb-4">
              <span className="text-3xl">{metric.icon}</span>
            </div>
            <div>
              {isLoading ? (
                <div className="animate-pulse">
                  <div className="h-8 bg-gray-200 rounded mb-2"></div>
                  <div className="h-4 bg-gray-200 rounded w-3/4"></div>
                </div>
              ) : hasError ? (
                <div className="text-center">
                  <h3 className="text-2xl font-bold text-gray-400 mb-1">--</h3>
                  <p className="text-sm text-gray-600">{metric.title}</p>
                  <p className="text-xs text-red-500 mt-1">Failed to load</p>
                </div>
              ) : (
                <>
                  <h3 className="text-2xl font-bold text-gray-900 mb-1">{metric.value}</h3>
                  <p className="text-sm text-gray-600">{metric.title}</p>
                  {metric.subtitle && (
                    <p className="text-xs text-gray-500 mt-1">{metric.subtitle}</p>
                  )}
                </>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Trend Chart */}
      {/* <div className="bg-white p-6 rounded-2xl shadow-md">
        <h2 className="text-xl font-semibold text-gray-900 mb-4">Performance Trends</h2>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          
          {/* Sessions Trend */}
          {/* <div>
            <h3 className="text-sm font-medium text-gray-700 mb-3">Sessions This Month</h3>
            <div className="h-32 flex items-end space-x-2">
              {[12, 18, 15, 22, 28, 25, 30].map((value, index) => (
                <div key={index} className="flex-1 flex flex-col items-center">
                  <div 
                    className="w-full bg-blue-500 rounded-t"
                    style={{ height: `${(value / 30) * 100}%` }}
                  ></div>
                  <span className="text-xs text-gray-500 mt-1">
                    {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'][index]}
                  </span>
                </div>
              ))}
            </div>
          </div> */}

          {/* Revenue Trend */}
          {/* <div>
            <h3 className="text-sm font-medium text-gray-700 mb-3">Revenue Trend (₹)</h3>
            <div className="h-32 flex items-end space-x-2">
              {[1200, 1800, 1500, 2200, 2800, 2500, 3000].map((value, index) => (
                <div key={index} className="flex-1 flex flex-col items-center">
                  <div 
                    className="w-full bg-green-500 rounded-t"
                    style={{ height: `${(value / 3000) * 100}%` }}
                  ></div>
                  <span className="text-xs text-gray-500 mt-1">
                    {['W1', 'W2', 'W3', 'W4', 'W5', 'W6', 'W7'][index]}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div> */ }

      {/* Quick Actions */}
      {/* <div className="bg-white p-6 rounded-2xl shadow-md">
        <h2 className="text-xl font-semibold text-gray-900 mb-4">Quick Actions</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <button className="flex items-center justify-center p-4 border-2 border-dashed border-gray-300 rounded-xl hover:border-blue-400 hover:bg-blue-50 transition-colors duration-200">
            <div className="text-center">
              <span className="text-2xl mb-2 block">📅</span>
              <span className="text-sm font-medium text-gray-700">Schedule Session</span>
            </div>
          </button>
          <button className="flex items-center justify-center p-4 border-2 border-dashed border-gray-300 rounded-xl hover:border-green-400 hover:bg-green-50 transition-colors duration-200">
            <div className="text-center">
              <span className="text-2xl mb-2 block">👤</span>
              <span className="text-sm font-medium text-gray-700">Add Client</span>
            </div>
          </button>
          <button className="flex items-center justify-center p-4 border-2 border-dashed border-gray-300 rounded-xl hover:border-purple-400 hover:bg-purple-50 transition-colors duration-200">
            <div className="text-center">
              <span className="text-2xl mb-2 block">📊</span>
              <span className="text-sm font-medium text-gray-700">View Reports</span>
            </div>
          </button>
        </div>
      </div> */}
    </div>
  );
};

export default DashboardOverview;