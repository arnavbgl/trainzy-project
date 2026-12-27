import React, { useEffect } from 'react';
import { Routes, Route, useLocation } from 'react-router-dom';
import { ClerkProvider, SignedIn, SignedOut } from '@clerk/clerk-react';
import { HelmetProvider } from 'react-helmet-async';
import Header from './components/Header';
import { ChatProvider } from './contexts/ChatContext';
import { UserProvider } from './contexts/UserContext';
import TrainerListingPage from './pages/TrainerListingPage';
import TrainerProfilePage from './pages/TrainerProfilePage';
import PaymentPage from './pages/PaymentPage';
import ClerkAuthPage from './pages/ClerkAuthPage';
import UserProfilePage from './pages/UserProfilePage';
import UserProfileInformationPage from './pages/UserProfileInformationPage';
import UserSessionsPage from './pages/UserSessionsPage';
import BookingReviewPage from './pages/BookingReviewPage';
import UpdatePortfolioPage from './pages/UpdatePortfolioPage';
import TrainerDashboardPage from './pages/TrainerDashboardPage';
import ServicesManagementPage from './pages/ServicesManagementPage';
import ChatPage from './pages/ChatPage';
import CityLandingPage from './pages/CityLandingPage';
import analyticsService from './services/analytics';

const clerkPubKey = process.env.REACT_APP_CLERK_PUBLISHABLE_KEY;

if (!clerkPubKey) {
  throw new Error("Missing Publishable Key")
}

// Component to track page views
function AnalyticsTracker() {
  const location = useLocation();

  useEffect(() => {
    // Initialize Google Analytics on app load
    analyticsService.initialize();
  }, []);

  useEffect(() => {
    // Track page views on route changes
    analyticsService.trackPageView(location.pathname + location.search);
  }, [location]);

  return null;
}

function App() {
  return (
    <HelmetProvider>
      <ClerkProvider publishableKey={clerkPubKey}>
        <div className="App">
          <AnalyticsTracker />
          <UserProvider>
            <ChatProvider>
            <Header />
            <Routes>
              {/* Public routes - accessible without login */}
              <Route path="/" element={<TrainerListingPage />} />
              <Route path="/trainers" element={<TrainerListingPage />} />
              <Route path="/trainer/:id" element={<TrainerProfilePage />} />
              <Route path="/auth" element={<ClerkAuthPage />} />
              
              {/* City-specific landing pages for local SEO */}
              <Route path="/city/:city" element={<CityLandingPage />} />
              <Route path="/city/:city/:specialization" element={<CityLandingPage />} />
              
              {/* Protected routes - require authentication */}
              <Route path="/payment" element={
                <SignedIn>
                  <PaymentPage />
                </SignedIn>
              } />
              <Route path="/profile" element={
                <SignedIn>
                  <UserProfileInformationPage />
                </SignedIn>
              } />
              <Route path="/profile/sessions" element={
                <SignedIn>
                  <UserSessionsPage />
                </SignedIn>
              } />
              <Route path="/booking/:bookingId/review" element={
                <SignedIn>
                  <BookingReviewPage />
                </SignedIn>
              } />
              <Route path="/update-portfolio" element={
                <SignedIn>
                  <UpdatePortfolioPage />
                </SignedIn>
              } />
              <Route path="/trainer-dashboard" element={
                <SignedIn>
                  <TrainerDashboardPage />
                </SignedIn>
              } />
              <Route path="/services-management" element={
                <SignedIn>
                  <ServicesManagementPage />
                </SignedIn>
              } />
              <Route path="/chat" element={
                <SignedIn>
                  <ChatPage />
                </SignedIn>
              } />
            </Routes>
          </ChatProvider>
        </UserProvider>
      </div>
    </ClerkProvider>
    </HelmetProvider>
  );
}

export default App;
