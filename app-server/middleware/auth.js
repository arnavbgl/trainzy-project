import { clerkClient } from '@clerk/clerk-sdk-node';
import User from '../models/User.js';

// Middleware to verify Clerk JWT token
export const requireAuth = async (req, res, next) => {
  try {
    const token = req.headers.authorization?.replace('Bearer ', '');
    
    if (!token) {
      return res.status(401).json({
        success: false,
        message: 'No token provided'
      });
    }
    // Verify the token with Clerk
    const sessionToken = await clerkClient.verifyToken(token);
    
          if (!sessionToken) {
        return res.status(401).json({
          success: false,
          message: 'Invalid token'
        });
      }

      // Get user details from Clerk
      const clerkUser = await clerkClient.users.getUser(sessionToken.sub);
    // Attach Clerk user info to request (use Clerk ID for now)
    req.user = {
      id: clerkUser.id, // Use Clerk ID for compatibility
      clerkId: clerkUser.id,
      email: clerkUser.emailAddresses[0]?.emailAddress,
      firstName: clerkUser.firstName,
      lastName: clerkUser.lastName,
      imageUrl: clerkUser.imageUrl
    };

    next();
        } catch (error) {
    console.error('Auth middleware error:', error.message);
    
    // Provide more specific error messages for JWT issues
    let message = 'Authentication failed';
    if (error.message.includes('expired')) {
      message = 'Token has expired. Please refresh and try again.';
    } else if (error.message.includes('invalid')) {
      message = 'Invalid token provided.';
    }
    
    res.status(401).json({
      success: false,
      message: message,
      tokenExpired: error.message.includes('expired')
    });
  }
};

// Optional auth middleware (doesn't require token)
export const optionalAuth = async (req, res, next) => {
  try {
    const token = req.headers.authorization?.replace('Bearer ', '');
    
    if (token) {
      const sessionToken = await clerkClient.verifyToken(token);
      
      if (sessionToken) {
        const clerkUser = await clerkClient.users.getUser(sessionToken.sub);
        req.user = {
          id: clerkUser.id, // Use Clerk ID for compatibility
          clerkId: clerkUser.id,
          email: clerkUser.emailAddresses[0]?.emailAddress,
          firstName: clerkUser.firstName,
          lastName: clerkUser.lastName,
          imageUrl: clerkUser.imageUrl
        };
      }
    }
    
    next();
  } catch (error) {
    // If optional auth fails, continue without user
    next();
  }
};