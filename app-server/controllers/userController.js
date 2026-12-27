import User from '../models/User.js';
import Trainer from '../models/Trainer.js';

// Get all users (admin only)
export const getUsers = async (req, res) => {
  try {
    const users = await User.find({})
      .sort({ createdAt: -1 })
      .select('-__v');

    res.json({
      success: true,
      data: users
    });
  } catch (error) {
    console.error('Get users error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch users'
    });
  }
};

// Get user by ID
export const getUserById = async (req, res) => {
  try {
    const { id } = req.params;
    
    const user = await User.findById(id).select('-__v');

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    res.json({
      success: true,
      data: user
    });
  } catch (error) {
    console.error('Get user by ID error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch user'
    });
  }
};

// Create or update user
export const createOrUpdateUser = async (req, res) => {
  try {
    const { clerkId, email, firstName, lastName, profileImageUrl, userType } = req.body;

    const user = await User.findOneAndUpdate(
      { clerkId },
      {
        clerkId,
        email,
        firstName,
        lastName,
        profileImageUrl,
        userType: userType || 'user'
      },
      { upsert: true, new: true, runValidators: true }
    ).select('-__v');

    res.json({
      success: true,
      data: user
    });
  } catch (error) {
    console.error('Create/update user error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to create or update user'
    });
  }
};

// Get current user profile
export const getUserProfile = async (req, res) => {
  try {
    const clerkUserId = req.user?.id; // This is Clerk ID again
    
    if (!clerkUserId) {
      return res.status(401).json({
        success: false,
        message: 'User not authenticated'
      });
    }

    // Find user in MongoDB
    let user = await User.findOne({ clerkId: clerkUserId });
    
    if (!user) {
      // Create new user if doesn't exist
      user = new User({
        clerkId: clerkUserId,
        email: req.user.email,
        firstName: req.user.firstName,
        lastName: req.user.lastName,
        profileImageUrl: req.user.imageUrl,
        phone: null, // Phone number will be captured separately in profile
        lastLogin: new Date()
      });
      await user.save();
    }

    // Check if user is trainer by checking trainer collection
    const trainerProfile = await Trainer.findOne({ userId: user._id });
    const isTrainer = !!trainerProfile;

    // Return user data with MongoDB ID as primary ID
    res.json({
      success: true,
      data: {
        ...user.toObject(),
        id: user._id.toString(), // Use MongoDB ID as primary ID
        mongoId: user._id,
        clerkId: user.clerkId,
        isTrainer: isTrainer
      }
    });

  } catch (error) {
    console.error('Get user profile error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch user profile'
    });
  }
};

// Update current user profile
export const updateUserProfile = async (req, res) => {
  try {
    const clerkUserId = req.user?.id; // This is Clerk ID again
    
    console.log('🔍 Profile Update Request:', {
      clerkUserId,
      requestBody: req.body
    });
    
    if (!clerkUserId) {
      return res.status(401).json({
        success: false,
        message: 'User not authenticated'
      });
    }

    const {
      firstName,
      lastName,
      phone,
      dateOfBirth,
      city,
      gender,
      profileImageUrl
    } = req.body;

    // Find user in MongoDB
    let user = await User.findOne({ clerkId: clerkUserId });
    
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    // Update user fields (handle empty strings as null for optional fields)
    if (firstName !== undefined) user.firstName = firstName;
    if (lastName !== undefined) user.lastName = lastName;
    if (phone !== undefined) user.phone = phone.trim() || null;
    if (dateOfBirth !== undefined) user.dateOfBirth = dateOfBirth && dateOfBirth.trim() ? new Date(dateOfBirth) : null;
    if (city !== undefined) user.city = city.trim() || null;
    if (gender !== undefined) {
      const trimmedGender = gender.trim();
      // Only set gender if it's a valid enum value or null
      if (!trimmedGender || ['male', 'female', 'other', 'prefer-not-to-say'].includes(trimmedGender)) {
        user.gender = trimmedGender || null;
      }
    }
    if (profileImageUrl !== undefined) user.profileImageUrl = profileImageUrl;

    await user.save({ runValidators: true });

    console.log('✅ Profile updated successfully:', {
      clerkUserId,
      updatedFields: {
        firstName: user.firstName,
        lastName: user.lastName,
        phone: user.phone,
        dateOfBirth: user.dateOfBirth,
        city: user.city,
        gender: user.gender
      }
    });

    res.json({
      success: true,
      data: user,
      message: 'Profile updated successfully'
    });

  } catch (error) {
    console.error('Update user profile error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update user profile'
    });
  }
};