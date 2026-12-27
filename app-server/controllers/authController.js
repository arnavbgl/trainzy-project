import { clerkClient } from '@clerk/clerk-sdk-node';
import User from '../models/User.js';
import Trainer from '../models/Trainer.js';
// Get current user profile
export const getProfile = async (req, res) => {
  try {
    const userId = req.user.id;
    
    // Get user from MongoDB
    let profile = await User.findOne({ clerkId: userId }).select('-__v');
    
    // If no profile exists, create one
    if (!profile) {
      profile = new User({
        clerkId: userId,
        email: req.user.email,
        firstName: req.user.firstName,
        lastName: req.user.lastName,
        profileImageUrl: req.user.imageUrl,
        lastLogin: new Date()
      });

      await profile.save();
      console.log('Created new user profile for:', req.user.email);
    } 

    // Check if user is trainer by checking trainer collection
    const trainerProfile = await Trainer.findOne({ userId: profile._id });
    const isTrainer = !!trainerProfile;

    res.json({
      success: true,
      data: {
        ...profile.toObject(),
        isTrainer: isTrainer
      }
    });
  } catch (error) {
    console.error('Get profile error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get user profile'
    });
  }
};

// Update user profile
export const updateProfile = async (req, res) => {
  try {
    const userId = req.user.id;
    const updates = req.body;

    // Update in MongoDB
    const profile = await User.findOneAndUpdate(
      { clerkId: userId },
      updates,
      { new: true, runValidators: true }
    ).select('-__v');

    if (!profile) {
      return res.status(404).json({
        success: false,
        message: 'User profile not found'
      });
    }

    res.json({
      success: true,
      data: profile,
      message: 'Profile updated successfully'
    });
  } catch (error) {
    console.error('Update profile error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update profile'
    });
  }
};

// Track user login
export const trackLogin = async (req, res) => {
  try {
    const userId = req.user.id;
    
    // Check if user exists, create if not
    let user = await User.findOne({ clerkId: userId });
    
    if (!user) {
      // Create new user record
      user = new User({
        clerkId: userId,
        email: req.user.email,
        firstName: req.user.firstName,
        lastName: req.user.lastName,
        profileImageUrl: req.user.imageUrl,
        lastLogin: new Date()
      });
      await user.save();
    } else {
      // Update existing user's last login
      await User.findOneAndUpdate(
        { clerkId: userId },
        { lastLogin: new Date() }
      );
    }

    res.json({
      success: true,
      message: 'Login tracked successfully'
    });
  } catch (error) {
    console.error('Track login error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to track login'
    });
  }
};

// Update user to trainer role
export const becomeTrainer = async (req, res) => {
  try {
    const userId = req.user.id;
    
    // Update user role to trainer
    const user = await User.findOneAndUpdate(
      { clerkId: userId },
      { userType: 'trainer' },
      { new: true, runValidators: true }
    ).select('-__v');

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    // Check if trainer already exists
    let trainer = await Trainer.findOne({ userId: user._id });
    
    if (trainer) {
      return res.status(409).json({
        success: false,
        message: 'User is already a trainer'
      });
    }

    trainer = new Trainer({
      userId: user._id,
      name: user.firstName + ' ' + user.lastName,
      email: user.email,
      portfolioStatus: 'pending', // Use the correct field name from schema
      isActive: true
    });

    await trainer.save();

    res.json({
      success: true,
      data: user,
      message: 'Successfully updated to trainer role'
    });
  } catch (error) {
    console.error('Become trainer error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update user role'
    });
  }
};