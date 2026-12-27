import React, { useState, useEffect } from 'react';
import { useClerk, useUser } from '@clerk/clerk-react';
import useAuthenticatedApi from '../hooks/useAuthenticatedApi';
import { Toaster } from 'react-hot-toast';

// Import dashboard components
import DashboardOverview from '../components/dashboard/DashboardOverview';
import Sessions from '../components/dashboard/Sessions';
import KYC from '../components/dashboard/KYC';
import ClientManagement from '../components/dashboard/ClientManagement';
import Earnings from '../components/dashboard/Earnings';
import TermsAndConditions from '../components/dashboard/TermsAndConditions';
import AvailabilitySettings from '../components/dashboard/AvailabilitySettings';

const TrainerDashboardPage = () => {
  const { signOut } = useClerk();
  const { user } = useUser();
  const { apiService, isAuthenticated } = useAuthenticatedApi();
  
  const [activeTab, setActiveTab] = useState('overview');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  
  // Dashboard data states
  const [dashboardData, setDashboardData] = useState(null);
  const [profileData, setProfileData] = useState(null);
  const [kycData, setKycData] = useState(null);

  useEffect(() => {
    if (isAuthenticated) {
      fetchDashboardData();
    }
  }, [isAuthenticated]);

  // Close sidebar on resize to desktop
  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth >= 1024) { // lg breakpoint
        setIsSidebarOpen(false);
      }
    };

    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const fetchDashboardData = async () => {
    setLoading(true);
    setError(null);
    
    try {
      
      const [dashboardResponse, profileResponse, kycResponse] = await Promise.allSettled([
        apiService.getTrainerDashboardData(),
        apiService.getTrainerProfileData(),
        apiService.getTrainerKYCDetails()
      ]);

      const responses = {
        dashboard: dashboardResponse,
        profile: profileResponse,
        kyc: kycResponse
      };

      if (dashboardResponse.status === 'fulfilled') {
        setDashboardData(dashboardResponse.value);
      } else {
        console.error('Dashboard data failed:', dashboardResponse.reason);
      }
      
      if (profileResponse.status === 'fulfilled') {
        setProfileData(profileResponse.value);
      } else {
        console.error('Profile data failed:', profileResponse.reason);
      }
      
      if (kycResponse.status === 'fulfilled') {
        setKycData(kycResponse.value);
      } else {
        console.error('KYC data failed:', kycResponse.reason);
      }
      
    } catch (error) {
      console.error('Error fetching dashboard data:', error);
      setError('Failed to load dashboard data: ' + error.message);
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = async () => {
    try {
      await signOut();
    } catch (error) {
      console.error('Error signing out:', error);
    }
  };


  const handleKYCUpdate = (updatedData) => {
    setKycData({ ...kycData, ...updatedData });
  };

  const handleMenuItemClick = (tabId) => {
    setActiveTab(tabId);
    setIsSidebarOpen(false); // Close sidebar on mobile after selection
  };

  const menuItems = [
    { id: 'overview', label: 'Overview', icon: '📊' },
    { id: 'sessions', label: 'Sessions', icon: '📅' },
    { id: 'clients', label: 'Clients', icon: '👥' },
    { id: 'earnings', label: 'Earnings', icon: '💰' },
    { id: 'availability', label: 'Availability', icon: '🗓️' },
    { id: 'kyc', label: 'KYC', icon: '📋' },
    { id: 'terms', label: 'T&C', icon: '📄' }
  ];

  const renderContent = () => {
    if (loading) {
      return (
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
        </div>
      );
    }

    if (error) {
      return (
        <div className="text-center py-12">
          <div className="text-red-500 text-lg mb-4">{error}</div>
          <button 
            onClick={fetchDashboardData}
            className="bg-blue-600 text-white px-6 py-2 rounded-lg hover:bg-blue-700"
          >
            Retry
          </button>
        </div>
      );
    }

    switch (activeTab) {
      case 'overview':
        return <DashboardOverview dashboardData={dashboardData} profileData={profileData} />;
      case 'sessions':
        return <Sessions />;
      case 'clients':
        return <ClientManagement />;
      case 'earnings':
        return <Earnings />;
      case 'availability':
        return <AvailabilitySettings />;
      case 'kyc':
        return <KYC kycData={kycData} onUpdate={handleKYCUpdate} />;
      case 'terms':
        return <TermsAndConditions />;
      default:
        return <DashboardOverview dashboardData={dashboardData} profileData={profileData} />;
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Mobile Header */}
      <div className="lg:hidden bg-white shadow-sm border-b border-gray-200 px-4 py-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="w-8 h-8 bg-blue-600 rounded-full flex items-center justify-center">
              <span className="text-white font-bold text-sm">{user?.firstName?.charAt(0)}</span>
            </div>
            <div>
              <h2 className="text-sm font-semibold text-gray-900">{user?.firstName || 'Trainer'}</h2>
              <p className="text-xs text-gray-600">Dashboard</p>
            </div>
          </div>
          <button
            onClick={() => setIsSidebarOpen(!isSidebarOpen)}
            className="p-2 rounded-lg bg-gray-100 hover:bg-gray-200 transition-colors"
            aria-label="Toggle menu"
          >
            <svg 
              className="w-5 h-5 text-gray-600" 
              fill="none" 
              stroke="currentColor" 
              viewBox="0 0 24 24"
            >
              {isSidebarOpen ? (
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              ) : (
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
              )}
            </svg>
          </button>
        </div>
      </div>

      <div className="flex">
        {/* Sidebar - Desktop */}
        <div className="hidden lg:block w-64 bg-white shadow-lg min-h-screen">
          <div className="p-6">
            <div className="flex items-center space-x-3 mb-8">
              <div className="w-10 h-10 bg-blue-600 rounded-full flex items-center justify-center">
                <span className="text-white font-bold">{user?.firstName?.charAt(0)}</span>
              </div>
              <div>
                <h2 className="text-lg font-semibold text-gray-900">{user?.firstName || 'Trainer'}</h2>
                <p className="text-sm text-gray-600">Dashboard</p>
              </div>
            </div>

            <nav className="space-y-2">
              {menuItems.map((item) => (
                <button
                  key={item.id}
                  onClick={() => handleMenuItemClick(item.id)}
                  className={`w-full flex items-center space-x-3 px-4 py-3 rounded-xl transition-all duration-200 ${
                    activeTab === item.id
                      ? 'bg-blue-50 text-blue-600 shadow-sm'
                      : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
                  }`}
                >
                  <span className="text-xl">{item.icon}</span>
                  <span className="font-medium">{item.label}</span>
                </button>
              ))}
            </nav>
          </div>
        </div>

        {/* Mobile Sidebar Overlay */}
        {isSidebarOpen && (
          <div className="lg:hidden fixed inset-0 z-50 flex">
            {/* Backdrop */}
            <div 
              className="fixed inset-0 bg-black bg-opacity-50" 
              onClick={() => setIsSidebarOpen(false)}
            ></div>
            
            {/* Sidebar */}
            <div className="relative flex flex-col w-64 bg-white shadow-xl">
              <div className="flex items-center justify-between p-4 border-b border-gray-200">
                <div className="flex items-center space-x-3">
                  <div className="w-8 h-8 bg-blue-600 rounded-full flex items-center justify-center">
                    <span className="text-white font-bold text-sm">{user?.firstName?.charAt(0)}</span>
                  </div>
                  <div>
                    <h2 className="text-sm font-semibold text-gray-900">{user?.firstName || 'Trainer'}</h2>
                    <p className="text-xs text-gray-600">Dashboard</p>
                  </div>
                </div>
                <button
                  onClick={() => setIsSidebarOpen(false)}
                  className="p-1 rounded-lg hover:bg-gray-100 transition-colors"
                >
                  <svg className="w-5 h-5 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
              
              <nav className="flex-1 p-4 space-y-2">
                {menuItems.map((item) => (
                  <button
                    key={item.id}
                    onClick={() => handleMenuItemClick(item.id)}
                    className={`w-full flex items-center space-x-3 px-4 py-3 rounded-xl transition-all duration-200 ${
                      activeTab === item.id
                        ? 'bg-blue-50 text-blue-600 shadow-sm'
                        : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
                    }`}
                  >
                    <span className="text-xl">{item.icon}</span>
                    <span className="font-medium">{item.label}</span>
                  </button>
                ))}
              </nav>
            </div>
          </div>
        )}

        {/* Main Content */}
        <div className="flex-1 p-4 lg:p-8">
          {renderContent()}
        </div>
      </div>
      
      {/* Toast notifications */}
      <Toaster />
    </div>
  );
};

export default TrainerDashboardPage;