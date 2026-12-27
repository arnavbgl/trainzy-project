import React, { useState } from 'react';
import { useUser, useSession } from '@clerk/clerk-react';

const TokenDebug = () => {
  const { user, isLoaded } = useUser();
  const { session, isLoaded: sessionLoaded } = useSession();
  const [token, setToken] = useState(null);
  const [error, setError] = useState(null);

  const testToken = async () => {
    setError(null);
    setToken(null);
    
    try {
      
      let retrievedToken = null;
      
      // Try session first
      if (session && session.getToken) {
        retrievedToken = await session.getToken();
      }
      
      // If session failed, try user
      if (!retrievedToken && user && user.getToken) {
        retrievedToken = await user.getToken();
      }
      
      if (retrievedToken) {
        setToken(retrievedToken);
      } else {
        setError('No token available from session or user');
      }
    } catch (err) {
      console.error('Token test error:', err);
      setError(err.message);
    }
  };

  if (!isLoaded || !sessionLoaded) {
    return <div>Loading user and session...</div>;
  }

  if (!user) {
    return <div>No user logged in</div>;
  }

  return (
    <div className="p-4 border rounded bg-yellow-50">
      <h3 className="font-bold mb-2">Token Debug</h3>
      <div className="space-y-2 text-sm">
        <div>User ID: {user.id}</div>
        <div>User Email: {user.primaryEmailAddress?.emailAddress}</div>
        <div>Session ID: {session?.id || 'No session'}</div>
        <div>User has getToken: {user.getToken ? 'Yes' : 'No'}</div>
        <div>Session has getToken: {session?.getToken ? 'Yes' : 'No'}</div>
        
        <button 
          onClick={testToken}
          className="bg-blue-500 text-white px-4 py-2 rounded"
        >
          Test Token
        </button>
        
        {token && (
          <div className="mt-2">
            <div>Token (first 50 chars): {token.substring(0, 50)}...</div>
          </div>
        )}
        
        {error && (
          <div className="text-red-600 mt-2">Error: {error}</div>
        )}
      </div>
    </div>
  );
};

export default TokenDebug;