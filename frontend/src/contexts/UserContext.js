import React, { createContext, useContext, useState, useEffect, useMemo, useRef } from 'react';
import { useAuth, useUser as useClerkUser } from '@clerk/clerk-react';
import ApiService from '../services/api';
import analyticsService from '../services/analytics';

const UserContext = createContext();

export const UserProvider = ({ children }) => {
  const { isSignedIn, getToken } = useAuth();
  const { user: clerkUser } = useClerkUser();
  const [dbUserData, setDbUserData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const hasFetchedRef = useRef(false);

  // Initialize API service with token getter ONCE
  useEffect(() => {
    if (getToken && isSignedIn) {
      ApiService.setTokenGetter(getToken);
    }
    
    // Clear token cache when user signs out
    return () => {
      if (!isSignedIn) {
        ApiService.clearTokenCache();
      }
    };
  }, [getToken, isSignedIn]);

  // Fetch database user data once when user is signed in
  useEffect(() => {
    const fetchDbUserData = async () => {
      if (!isSignedIn || !clerkUser) {
        setDbUserData(null);
        setLoading(false);
        hasFetchedRef.current = false;
        // Clear token cache when user is not signed in
        ApiService.clearTokenCache();
        return;
      }

      // Prevent duplicate calls
      if (hasFetchedRef.current) {
        return;
      }
      hasFetchedRef.current = true;

      try {
        setLoading(true);
        setError(null);
        
        const response = await ApiService.getUserProfile();
        if (response.success) {
          setDbUserData(response.data);
          
          // Track successful login and set user ID for analytics
          if (clerkUser) {
            analyticsService.trackLogin('clerk');
            analyticsService.setUserId(clerkUser.id);
            
            // Set user properties for segmentation
            if (response.data?.userType) {
              analyticsService.setUserProperty('user_type', response.data.userType);
            }
          }
        } else {
          console.warn('Failed to fetch database user data, using Clerk data only');
        }
      } catch (err) {
        console.error('Error fetching database user data:', err);
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    fetchDbUserData();
  }, [isSignedIn, clerkUser]);

  // Create combined user object with memoization to prevent unnecessary re-renders
  const user = useMemo(() => {
    if (!clerkUser) return null;
    
    return {
      // Primary data from Clerk (always available)
      id: clerkUser.id,
      clerkId: clerkUser.id,
      firstName: clerkUser.firstName,
      lastName: clerkUser.lastName,
      email: clerkUser.emailAddresses[0]?.emailAddress,
      imageUrl: clerkUser.imageUrl,
      emailAddresses: clerkUser.emailAddresses,
      
      // Database-specific data (when available)
      ...dbUserData,
      
      // Use database ID as main ID if available, otherwise use Clerk ID
      id: dbUserData?._id?.toString() || clerkUser.id,
      dbId: dbUserData?._id,
      
      // User type from database or Clerk metadata
      userType: dbUserData?.userType || clerkUser.publicMetadata?.role || 'user',
      isTrainer: dbUserData?.isTrainer, // Backend now correctly checks trainer collection
      
      // Profile image preference (database first, then Clerk)
      profileImageUrl: dbUserData?.profileImageUrl || clerkUser.imageUrl,
    };
  }, [clerkUser, dbUserData]);

  // Memoize the context value to prevent unnecessary re-renders
  const value = useMemo(() => ({
    user,
    loading,
    error,
    isSignedIn,
    // Method to refresh database data
    refreshDbData: async () => {
      if (!isSignedIn || !clerkUser) return;
      try {
        hasFetchedRef.current = false; // Reset flag to allow refresh
        const response = await ApiService.getUserProfile();
        if (response.success) {
          setDbUserData(response.data);
        }
        hasFetchedRef.current = true; // Mark as fetched again
      } catch (err) {
        console.error('Error refreshing database user data:', err);
      }
    },
    // Method to clear auth data on logout
    clearAuthData: () => {
      setDbUserData(null);
      setError(null);
      hasFetchedRef.current = false;
      ApiService.clearTokenCache();
    }
  }), [user, loading, error, isSignedIn, clerkUser]);

  return (
    <UserContext.Provider value={value}>
      {children}
    </UserContext.Provider>
  );
};

export const useUser = () => {
  const context = useContext(UserContext);
  if (!context) {
    throw new Error('useUser must be used within a UserProvider');
  }
  return context;
};

export default UserContext; 