import User from '../models/User.js';
import Trainer from '../models/Trainer.js';
import Booking from '../models/Booking.js';
import TrainerKYC from '../models/TrainerKYC.js';

// Helper function to get trainer from Clerk user ID
const getTrainerFromClerkId = async (clerkUserId) => {
  const user = await User.findOne({ clerkId: clerkUserId });
  if (!user) {
    throw new Error('User not found');
  }
  console.log(user);
  const trainer = await Trainer.findOne({ userId: user._id });
  if (!trainer && user.userType == "trainer") {
    trainer = await Trainer.create({
      _id: user._id,
      userId: user._id
    });
    console.log(trainer);
  }
  if (!trainer) {
    throw new Error('User is not a trainer');
  }
  
  return { user, trainer };
};

// Get trainer dashboard data
export const getDashboardData = async (req, res) => {
  try {
    const clerkUserId = req.user.id;
    
    // First get the User record to get the MongoDB ObjectId
    const user = await User.findOne({ clerkId: clerkUserId });
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }
    
    // Check if user is a trainer (using MongoDB ObjectId)
    const trainer = await Trainer.findOne({ userId: user._id });
    if (!trainer) {
      return res.status(403).json({
        success: false,
        message: 'Access denied. User is not a trainer.'
      });
    }

    // Get total sessions conducted
    const totalSessions = await Booking.countDocuments({ 
      trainerId: trainer._id,
      status: { $in: ['confirmed', 'completed'] }
    });

    // Get active clients (unique users who have bookings)
    const activeClients = await Booking.distinct('userId', {
      trainerId: trainer._id,
      status: { $in: ['confirmed', 'completed'] }
    });

    // Get upcoming sessions (next 7 days)
    const nextWeek = new Date();
    nextWeek.setDate(nextWeek.getDate() + 7);
    
    const upcomingSessions = await Booking.countDocuments({
      trainerId: trainer._id,
      sessionDate: { 
        $gte: new Date(),
        $lte: nextWeek
      },
      status: 'confirmed'
    });

    // Calculate average rating
    const ratingsData = await Booking.aggregate([
      { $match: { trainerId: trainer._id, rating: { $exists: true } } },
      { $group: { _id: null, avgRating: { $avg: '$rating' }, totalRatings: { $sum: 1 } } }
    ]);

    const averageRating = ratingsData.length > 0 && ratingsData[0].avgRating !== null 
      ? ratingsData[0].avgRating.toFixed(1) 
      : '0.0';
    const totalRatings = ratingsData.length > 0 ? ratingsData[0].totalRatings : 0;

    // Get recent reviews
    const recentReviews = await Booking.find({
      trainerId: trainer._id,
      review: { $exists: true, $ne: '' }
    })
    .populate('userId', 'firstName lastName')
    .sort({ updatedAt: -1 })
    .limit(5)
    .select('review rating userId updatedAt');

    // Get weekly activity data for chart
    const weeklyData = await Booking.aggregate([
      {
        $match: {
          trainerId: trainer._id,
          sessionDate: {
            $gte: new Date(new Date().setDate(new Date().getDate() - 30))
          }
        }
      },
      {
        $group: {
          _id: {
            week: { $week: '$sessionDate' },
            year: { $year: '$sessionDate' }
          },
          count: { $sum: 1 }
        }
      },
      { $sort: { '_id.year': 1, '_id.week': 1 } }
    ]);

    res.json({
      success: true,
      data: {
        totalSessions,
        activeClients: activeClients.length,
        upcomingSessions,
        averageRating,
        totalRatings,
        recentReviews,
        weeklyActivity: weeklyData
      }
    });
  } catch (error) {
    console.error('Get dashboard data error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get dashboard data'
    });
  }
};

// Get trainer's upcoming sessions
export const getUpcomingSessions = async (req, res) => {
  try {
    const clerkUserId = req.user.id;
    
    const user = await User.findOne({ clerkId: clerkUserId });
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }
    
    const trainer = await Trainer.findOne({ userId: user._id });
    if (!trainer) {
      return res.status(403).json({
        success: false,
        message: 'Access denied. User is not a trainer.'
      });
    }

    const sessions = await Booking.find({
      trainerId: trainer._id,
      sessionDate: { $gte: new Date() },
      status: 'confirmed'
    })
    .populate('userId', 'firstName lastName email')
    .sort({ sessionDate: 1 })
    .limit(10);

    res.json({
      success: true,
      data: sessions
    });
  } catch (error) {
    console.error('Get upcoming sessions error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get upcoming sessions'
    });
  }
};

// Get trainer's session history
export const getSessionHistory = async (req, res) => {
  try {
    const clerkUserId = req.user.id;
    const { page = 1, limit = 10, status } = req.query;
    
    const { trainer } = await getTrainerFromClerkId(clerkUserId);

    const query = { trainerId: trainer._id };
    if (status) {
      query.status = status;
    }

    const sessions = await Booking.find(query)
      .populate('userId', 'firstName lastName email')
      .sort({ sessionDate: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);

    const total = await Booking.countDocuments(query);

    res.json({
      success: true,
      data: {
        sessions,
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total,
          pages: Math.ceil(total / limit)
        }
      }
    });
  } catch (error) {
    console.error('Get session history error:', error);
    
    if (error.message === 'User not found') {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }
    
    if (error.message === 'User is not a trainer') {
      return res.status(403).json({
        success: false,
        message: 'Access denied. User is not a trainer.'
      });
    }
    
    res.status(500).json({
      success: false,
      message: 'Failed to get session history'
    });
  }
};

// Update trainer basic details
export const updateBasicDetails = async (req, res) => {
  try {
    const clerkUserId = req.user.id; // This is the Clerk user ID (string)
    const { firstName, lastName, email, phone } = req.body;

    console.log('Updating basic details for Clerk user:', clerkUserId);
    console.log('Update data:', { firstName, lastName, email, phone });

    // Update user record using clerkId
    const user = await User.findOneAndUpdate(
      { clerkId: clerkUserId },
      { firstName, lastName, email },
      { new: true, runValidators: true }
    );

    if (!user) {
      console.log('User not found with clerkId:', clerkUserId);
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    console.log('User updated successfully:', user._id);

    // Update trainer record if exists (using the user's MongoDB ObjectId)
    const trainer = await Trainer.findOneAndUpdate(
      { userId: user._id }, // Use the MongoDB ObjectId, not the Clerk ID
      { phone },
      { new: true }
    );

    console.log('Trainer update result:', trainer ? 'Updated' : 'Not found');

    res.json({
      success: true,
      data: {
        user,
        trainer
      },
      message: 'Basic details updated successfully'
    });
  } catch (error) {
    console.error('Update basic details error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update basic details: ' + error.message
    });
  }
};

// Update trainer profile details
export const updateTrainerProfile = async (req, res) => {
  try {
    const clerkUserId = req.user.id;
    const { 
      specialization, 
      certifications, 
      experienceYears, 
      hourlyRate, 
      bio
    } = req.body;

    console.log('Updating trainer profile for user:', clerkUserId);
    console.log('Update data:', { specialization, certifications, experienceYears, hourlyRate, bio });

    // First get user record
    const user = await User.findOne({ clerkId: clerkUserId });
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    console.log('User found:', user._id);

    // Find or create trainer record
    let trainer = await Trainer.findOne({ userId: user._id });
    
    if (!trainer) {
      console.log('Creating new trainer profile');
      trainer = new Trainer({
        _id: user._id, // Use user's ID as trainer's ID to avoid confusion
        userId: user._id,
        specialization: specialization || ['General Fitness'],
        certifications: certifications || [],
        experienceYears: experienceYears || 1,
        hourlyRate: hourlyRate || 500,
        bio: bio || 'Professional fitness trainer'
      });
    } else {
      console.log('Updating existing trainer profile');
      // Update existing trainer - only update fields that are provided
      if (specialization !== undefined) trainer.specialization = specialization;
      if (certifications !== undefined) trainer.certifications = certifications;
      if (experienceYears !== undefined) trainer.experienceYears = experienceYears;
      if (hourlyRate !== undefined) trainer.hourlyRate = hourlyRate;
      if (bio !== undefined) trainer.bio = bio;
    }

    console.log('Saving trainer:', trainer);
    await trainer.save();
    console.log('Trainer saved successfully');

    res.json({
      success: true,
      data: trainer,
      message: 'Trainer profile updated successfully'
    });
  } catch (error) {
    console.error('Update trainer profile error:', error);
    
    // More detailed error handling
    if (error.name === 'ValidationError') {
      const validationErrors = Object.values(error.errors).map(err => err.message);
      return res.status(400).json({
        success: false,
        message: 'Validation failed: ' + validationErrors.join(', ')
      });
    }
    
    res.status(500).json({
      success: false,
      message: 'Failed to update trainer profile: ' + error.message
    });
  }
};

// Update trainer schedule/availability
export const updateTrainerSchedule = async (req, res) => {
  try {
    const clerkUserId = req.user.id;
    const { availability, serviceAreas, maxStudentsPerSession, equipmentProvided } = req.body;

    // Get user record first
    const user = await User.findOne({ clerkId: clerkUserId });
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    let trainer = await Trainer.findOne({ userId: user._id });
    
    if (!trainer) {
      trainer = new Trainer({
        userId: user._id,
        availability: availability || {},
        serviceAreas: serviceAreas || [],
        maxStudentsPerSession: maxStudentsPerSession || 1,
        equipmentProvided: equipmentProvided || []
      });
    } else {
      Object.assign(trainer, {
        availability: availability || trainer.availability,
        serviceAreas: serviceAreas || trainer.serviceAreas,
        maxStudentsPerSession: maxStudentsPerSession || trainer.maxStudentsPerSession,
        equipmentProvided: equipmentProvided || trainer.equipmentProvided
      });
    }

    await trainer.save();

    res.json({
      success: true,
      data: trainer,
      message: 'Trainer schedule updated successfully'
    });
  } catch (error) {
    console.error('Update trainer schedule error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update trainer schedule'
    });
  }
};

// Get KYC details
export const getKYCDetails = async (req, res) => {
  try {
    const clerkUserId = req.user.id;
    
    // First get the User record to get the MongoDB ObjectId
    const user = await User.findOne({ clerkId: clerkUserId });
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }
    
    let kyc = await TrainerKYC.findOne({ userId: user._id });
    
    if (!kyc) {
      // Create empty KYC record
      kyc = new TrainerKYC({ userId: user._id });
      await kyc.save();
    }

    res.json({
      success: true,
      data: kyc
    });
  } catch (error) {
    console.error('Get KYC details error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get KYC details'
    });
  }
};

// Update KYC details
export const updateKYCDetails = async (req, res) => {
  try {
    const clerkUserId = req.user.id;
    const kycData = req.body;

    // First get the User record to get the MongoDB ObjectId
    const user = await User.findOne({ clerkId: clerkUserId });
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    let kyc = await TrainerKYC.findOne({ userId: user._id });
    
    if (!kyc) {
      kyc = new TrainerKYC({
        userId: user._id,
        ...kycData
      });
    } else {
      Object.assign(kyc, kycData);
    }

    // Set submission date and status when submitting
    if (!kyc.kycSubmissionDate || kyc.kycStatus === 'pending' || kyc.kycStatus === 'rejected') {
      kyc.kycSubmissionDate = new Date();
      kyc.kycStatus = 'partial'; // Set to 'partial' (under review) when submitted
    }

    await kyc.save();

    res.json({
      success: true,
      data: kyc,
      message: 'KYC details updated successfully'
    });
  } catch (error) {
    console.error('Update KYC details error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update KYC details'
    });
  }
};

// Get trainer profile data (consolidated)
export const getTrainerProfileData = async (req, res) => {
  try {
    const clerkUserId = req.user.id;
    
    // Get user basic details
    const user = await User.findOne({ clerkId: clerkUserId }).select('-__v');
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }
    
    console.log(user);
    
    // Get trainer details (using MongoDB ObjectId)
    let trainer = await Trainer.findOne({ userId: user._id });
    console.log(trainer);
 
    if (!trainer) {
      trainer = {
        specialization: [],
        certifications: [],
        experienceYears: 0,
        hourlyRate: 0,
        bio: '',
        availability: {},
        serviceAreas: [],
        maxStudentsPerSession: 1,
        equipmentProvided: []
      };
    }
    
 

    res.json({
      success: true,
      data: {
        user,
        trainer,
        selectedFeedback: trainer.selectedFeedback || []
      }
    });
  } catch (error) {
    console.error('Get trainer profile data error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get trainer profile data' + error
    });
  }
};

// Get trainer's clients
export const getTrainerClients = async (req, res) => {
  try {
    const clerkUserId = req.user.id;
    
    const user = await User.findOne({ clerkId: clerkUserId });
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }
    
    const trainer = await Trainer.findOne({ userId: user._id });
    if (!trainer) {
      return res.status(403).json({
        success: false,
        message: 'Access denied. User is not a trainer.'
      });
    }

    // Get unique clients with their booking stats
    const clientsData = await Booking.aggregate([
      { $match: { trainerId: trainer._id } },
      {
        $group: {
          _id: '$userId',
          totalSessions: { $sum: 1 },
          completedSessions: {
            $sum: { $cond: [{ $eq: ['$status', 'completed'] }, 1, 0] }
          },
          lastSession: { $max: '$sessionDate' },
          firstSession: { $min: '$sessionDate' },
          totalSpent: { $sum: '$amount' },
          averageRating: { $avg: '$rating' }
        }
      },
      {
        $lookup: {
          from: 'users',
          localField: '_id',
          foreignField: '_id',
          as: 'userInfo'
        }
      },
      { $unwind: '$userInfo' },
      {
        $project: {
          _id: 1,
          name: {
            $concat: ['$userInfo.firstName', ' ', '$userInfo.lastName']
          },
          email: '$userInfo.email',
          phone: '$userInfo.phone',
          joinDate: '$firstSession',
          totalSessions: 1,
          completedSessions: 1,
          lastSession: 1,
          totalSpent: 1,
          averageRating: { $round: ['$averageRating', 1] },
          status: {
            $cond: [
              {
                $gte: [
                  '$lastSession',
                  { $dateSubtract: { startDate: new Date(), unit: 'day', amount: 30 } }
                ]
              },
              'active',
              'inactive'
            ]
          }
        }
      },
      { $sort: { lastSession: -1 } }
    ]);

    res.json({
      success: true,
      data: clientsData
    });
  } catch (error) {
    console.error('Get trainer clients error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get clients data'
    });
  }
};

// Get trainer's earnings data
export const getTrainerEarnings = async (req, res) => {
  try {
    const clerkUserId = req.user.id;
    const { period = 'thisMonth' } = req.query;
    
    const user = await User.findOne({ clerkId: clerkUserId });
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }
    
    const trainer = await Trainer.findOne({ userId: user._id });
    if (!trainer) {
      return res.status(403).json({
        success: false,
        message: 'Access denied. User is not a trainer.'
      });
    }

    // Calculate date ranges
    const now = new Date();
    let startDate, endDate;
    
    if (period === 'thisMonth') {
      startDate = new Date(now.getFullYear(), now.getMonth(), 1);
      endDate = new Date(now.getFullYear(), now.getMonth() + 1, 0);
    } else if (period === 'lastMonth') {
      startDate = new Date(now.getFullYear(), now.getMonth() - 1, 1);
      endDate = new Date(now.getFullYear(), now.getMonth(), 0);
    }

    // Get earnings data
    const earningsData = await Booking.aggregate([
      {
        $match: {
          trainerId: trainer._id,
          sessionDate: { $gte: startDate, $lte: endDate }
        }
      },
      {
        $group: {
          _id: null,
          total: { $sum: '$amount' },
          sessions: { $sum: 1 },
          pending: {
            $sum: {
              $cond: [{ $eq: ['$paymentStatus', 'pending'] }, '$amount', 0]
            }
          },
          paid: {
            $sum: {
              $cond: [{ $eq: ['$paymentStatus', 'completed'] }, '$amount', 0]
            }
          },
          // Trainer earnings calculations
          trainerEarningsTotal: {
            $sum: {
              $subtract: ['$amount', '$trainerPlatformFee']
            }
          },
          trainerPlatformFeeTotal: { $sum: '$trainerPlatformFee' },
          trainerPaymentPending: {
            $sum: {
              $cond: [
                { $eq: ['$trainerPaymentStatus', 'pending'] },
                { $subtract: ['$amount', '$trainerPlatformFee'] },
                0
              ]
            }
          },
          trainerPaymentPaid: {
            $sum: {
              $cond: [
                { $eq: ['$trainerPaymentStatus', 'paid'] },
                { $subtract: ['$amount', '$trainerPlatformFee'] },
                0
              ]
            }
          },
          trainerPaymentProcessing: {
            $sum: {
              $cond: [
                { $eq: ['$trainerPaymentStatus', 'processing'] },
                { $subtract: ['$amount', '$trainerPlatformFee'] },
                0
              ]
            }
          }
        }
      }
    ]);

    const earnings = earningsData.length > 0 ? earningsData[0] : {
      total: 0,
      sessions: 0,
      pending: 0,
      paid: 0,
      trainerEarningsTotal: 0,
      trainerPlatformFeeTotal: 0,
      trainerPaymentPending: 0,
      trainerPaymentPaid: 0,
      trainerPaymentProcessing: 0
    };

    const avgPerSession = earnings.sessions > 0 ? earnings.total / earnings.sessions : 0;

    // Get recent transactions
    const recentTransactions = await Booking.find({
      trainerId: trainer._id,
      sessionDate: { $gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000) }
    })
    .populate('userId', 'firstName lastName')
    .sort({ sessionDate: -1 })
    .limit(10)
    .select('userId service amount sessionDate paymentStatus trainerPaymentStatus trainerPlatformFee');

    const formattedTransactions = recentTransactions.map(booking => {
      const user = booking.userId || {};
      const firstName = user.firstName || '';
      const lastName = user.lastName || '';
      const clientName = `${firstName} ${lastName}`.trim() || 'Unknown';
      const dateStr = booking.sessionDate instanceof Date
        ? booking.sessionDate.toISOString().split('T')[0]
        : '';
      const trainerEarning = booking.amount - (booking.trainerPlatformFee || 0);
      return {
        id: booking._id,
        client: clientName,
        service: booking.service || 'Personal Training',
        amount: booking.amount,
        trainerEarning: trainerEarning,
        trainerPlatformFee: booking.trainerPlatformFee || 0,
        date: dateStr,
        status: booking.paymentStatus === 'completed' ? 'paid' : 'pending',
        trainerPaymentStatus: booking.trainerPaymentStatus || 'pending'
      };
    });

    res.json({
      success: true,
      data: {
        period,
        earnings: {
          total: earnings.total,
          sessions: earnings.sessions,
          avgPerSession: Math.round(avgPerSession),
          pending: earnings.pending,
          paid: earnings.paid,
          // Trainer specific earnings
          trainerEarningsTotal: earnings.trainerEarningsTotal,
          trainerPlatformFeeTotal: earnings.trainerPlatformFeeTotal,
          trainerPaymentPending: earnings.trainerPaymentPending,
          trainerPaymentPaid: earnings.trainerPaymentPaid,
          trainerPaymentProcessing: earnings.trainerPaymentProcessing
        },
        recentTransactions: formattedTransactions
      }
    });
  } catch (error) {
    console.error('Get trainer earnings error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get earnings data'
    });
  }
};

// Update trainer payment status (for admin use)
export const updateTrainerPaymentStatus = async (req, res) => {
  try {
    const { bookingId, trainerPaymentStatus } = req.body;
    
    if (!bookingId || !trainerPaymentStatus) {
      return res.status(400).json({
        success: false,
        message: 'Booking ID and trainer payment status are required'
      });
    }
    
    if (!['pending', 'processing', 'paid', 'failed'].includes(trainerPaymentStatus)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid trainer payment status'
      });
    }
    
    const booking = await Booking.findByIdAndUpdate(
      bookingId,
      { trainerPaymentStatus },
      { new: true }
    );
    
    if (!booking) {
      return res.status(404).json({
        success: false,
        message: 'Booking not found'
      });
    }
    
    res.json({
      success: true,
      message: 'Trainer payment status updated successfully',
      data: booking
    });
  } catch (error) {
    console.error('Update trainer payment status error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update trainer payment status'
    });
  }
};

// Update trainer availability settings (blocked days, working days, blocked dates)
export const updateTrainerAvailabilitySettings = async (req, res) => {
  try {
    const clerkUserId = req.user.id;
    const { blockedDays, workingDays, blockedDates } = req.body;
    
    // Get user record first
    const user = await User.findOne({ clerkId: clerkUserId });
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    // Find trainer record
    let trainer = await Trainer.findOne({ userId: user._id });
    if (!trainer) {
      return res.status(404).json({
        success: false,
        message: 'Trainer profile not found'
      });
    }

    // Validate input
    const validDays = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];
    
    if (blockedDays && !Array.isArray(blockedDays)) {
      return res.status(400).json({
        success: false,
        message: 'blockedDays must be an array'
      });
    }
    
    if (workingDays && !Array.isArray(workingDays)) {
      return res.status(400).json({
        success: false,
        message: 'workingDays must be an array'
      });
    }
    
    if (blockedDates && !Array.isArray(blockedDates)) {
      return res.status(400).json({
        success: false,
        message: 'blockedDates must be an array'
      });
    }

    // Validate days
    if (blockedDays) {
      const invalidDays = blockedDays.filter(day => !validDays.includes(day.toLowerCase()));
      if (invalidDays.length > 0) {
        return res.status(400).json({
          success: false,
          message: `Invalid blocked days: ${invalidDays.join(', ')}`
        });
      }
    }

    if (workingDays) {
      const invalidDays = workingDays.filter(day => !validDays.includes(day.toLowerCase()));
      if (invalidDays.length > 0) {
        return res.status(400).json({
          success: false,
          message: `Invalid working days: ${invalidDays.join(', ')}`
        });
      }
    }

    // Validate dates
    if (blockedDates) {
      const invalidDates = blockedDates.filter(date => isNaN(new Date(date).getTime()));
      if (invalidDates.length > 0) {
        return res.status(400).json({
          success: false,
          message: `Invalid blocked dates: ${invalidDates.join(', ')}`
        });
      }
    }

    // Update trainer availability settings
    const updateData = {};
    if (blockedDays !== undefined) updateData.blockedDays = blockedDays.map(day => day.toLowerCase());
    if (workingDays !== undefined) updateData.workingDays = workingDays.map(day => day.toLowerCase());
    if (blockedDates !== undefined) updateData.blockedDates = blockedDates.map(date => new Date(date));

    const updatedTrainer = await Trainer.findByIdAndUpdate(
      trainer._id,
      updateData,
      { new: true, runValidators: true }
    );

    res.json({
      success: true,
      message: 'Availability settings updated successfully',
      data: {
        blockedDays: updatedTrainer.blockedDays,
        workingDays: updatedTrainer.workingDays,
        blockedDates: updatedTrainer.blockedDates
      }
    });

  } catch (error) {
    console.error('Update trainer availability settings error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update availability settings'
    });
  }
};

// Get trainer availability settings
export const getTrainerAvailabilitySettings = async (req, res) => {
  try {
    const clerkUserId = req.user.id;
    
    // Get user record first
    const user = await User.findOne({ clerkId: clerkUserId });
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    // Find trainer record
    const trainer = await Trainer.findOne({ userId: user._id });
    if (!trainer) {
      return res.status(404).json({
        success: false,
        message: 'Trainer profile not found'
      });
    }

    res.json({
      success: true,
      data: {
        blockedDays: trainer.blockedDays || [],
        workingDays: trainer.workingDays || ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'],
        blockedDates: trainer.blockedDates || []
      }
    });

  } catch (error) {
    console.error('Get trainer availability settings error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get availability settings'
    });
  }
};

// Validation helper functions
const validatePortfolioData = (data) => {
  const errors = {};

  // Required field validation
  if (!data.name || data.name.trim().length < 2) {
    errors.name = 'Name must be at least 2 characters long';
  }

  if (!data.title || data.title.trim().length < 5) {
    errors.title = 'Professional title must be at least 5 characters long';
  }

  if (!data.bio || data.bio.trim().length < 50) {
    errors.bio = 'Bio must be at least 50 characters long';
  } else if (data.bio.length > 1000) {
    errors.bio = 'Bio must not exceed 1000 characters';
  }

  if (!data.city || data.city.trim().length < 2) {
    errors.city = 'City is required';
  }

  // Specializations validation
  if (!data.specializations || !Array.isArray(data.specializations) || data.specializations.length === 0) {
    errors.specializations = 'At least one specialization is required';
  }

  // Services validation
  if (!data.services || typeof data.services !== 'object') {
    errors.services = 'Services configuration is required';
  } else {
    const enabledServices = Object.values(data.services).filter(service => service && service.enabled);
    if (enabledServices.length === 0) {
      errors.services = 'At least one service must be enabled';
    } else {
      // Validate service pricing
      Object.keys(data.services).forEach(serviceId => {
        const service = data.services[serviceId];
        if (service && service.enabled) {
          const price = parseFloat(service.price);
          if (isNaN(price) || price < 50) {
            errors[`service_${serviceId}`] = `${serviceId} service price must be at least ₹50`;
          }
        }
      });
    }
  }

  // Required images validation
  if (!data.profileImage || data.profileImage.trim() === '') {
    errors.profileImage = 'Profile image is required';
  }

  if (!data.listingImage || data.listingImage.trim() === '') {
    errors.listingImage = 'Listing image is required';
  }

  // Contact validation (optional but must be valid if provided)
  if (data.phone && !/^[+]?[\d\s\-\(\)]{10,15}$/.test(data.phone)) {
    errors.phone = 'Please enter a valid phone number';
  }

  if (data.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email)) {
    errors.email = 'Please enter a valid email address';
  }

  if (data.website && !/^(https?:\/\/)?([\da-z\.-]+)\.([a-z\.]{2,6})([\/\w \.-]*)*\/?$/.test(data.website)) {
    errors.website = 'Please enter a valid website URL';
  }

  if (data.instagram && !data.instagram.startsWith('@') && !data.instagram.includes('instagram.com')) {
    errors.instagram = 'Instagram handle should start with @ or be a full URL';
  }

  if (data.youtube && !data.youtube.includes('youtube.com') && !data.youtube.includes('youtu.be')) {
    errors.youtube = 'Please enter a valid YouTube URL';
  }

  return errors;
};

// Update trainer portfolio
export const updatePortfolio = async (req, res) => {
  try {
    const clerkUserId = req.user.id;
    const portfolioData = req.body;
    
    // Validate portfolio data
    const validationErrors = validatePortfolioData(portfolioData);
    if (Object.keys(validationErrors).length > 0) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: validationErrors
      });
    }
    
    const { trainer } = await getTrainerFromClerkId(clerkUserId);

    // Extract portfolio fields from the request
    const portfolioFields = {
      // Basic Information
      name: portfolioData.name.trim(),
      title: portfolioData.title.trim(),
      heroHeadlineLine1: portfolioData.heroHeadlineLine1,
      heroHeadlineLine2: portfolioData.heroHeadlineLine2,
      heroDescription: portfolioData.heroDescription,
      bio: portfolioData.bio.trim(),
      city: portfolioData.city.trim(),
      experience: portfolioData.experience,
      happyClients: portfolioData.happyClients,
      
      // Specializations and Certifications
      specializations: portfolioData.specializations || [],
      certifications: portfolioData.certifications ? portfolioData.certifications.filter(cert => cert.trim() !== '') : [],
      achievements: portfolioData.achievements ? portfolioData.achievements.filter(ach => ach.trim() !== '') : [],
      
      // Media URLs
      heroImage1: portfolioData.heroImage1,
      heroImage2: portfolioData.heroImage2,
      profileImage: portfolioData.profileImage,
      listingImage: portfolioData.listingImage,
      
      // Services and Pricing
      services: portfolioData.services || {},
      
      // Contact Information
      phone: portfolioData.phone ? portfolioData.phone.trim() : '',
      email: portfolioData.email ? portfolioData.email.trim() : '',
      website: portfolioData.website ? portfolioData.website.trim() : '',
      instagram: portfolioData.instagram ? portfolioData.instagram.trim() : '',
      youtube: portfolioData.youtube ? portfolioData.youtube.trim() : '',
      
      // Additional Information
      availableTimes: portfolioData.availableTimes || [],
      sessionTypes: portfolioData.sessionTypes || [],
      
      // Training Locations - which locations trainer offers
      trainingLocations: portfolioData.trainingLocations || {
        myGym: true,
        clientHome: true
      },
      
      // Gym Information
      gymInfo: portfolioData.gymInfo || {},
      
      // Metadata
      portfolioUpdatedAt: new Date(),
      portfolioStatus: 'approved', //temp
      // //portfolioStatus: 'pending_review', // Set to pending review for admin approval
      // Location
      location: portfolioData.location || {}
    };

    // Update trainer profile
    const updatedTrainer = await Trainer.findByIdAndUpdate(
      trainer._id,
      { $set: portfolioFields },
      { new: true }
    );

    console.log(`Portfolio updated for trainer ${trainer._id} (User: ${clerkUserId})`);

    res.json({
      success: true,
      data: {
        trainerId: updatedTrainer._id,
        portfolioStatus: updatedTrainer.portfolioStatus,
        updatedAt: updatedTrainer.portfolioUpdatedAt
      },
      message: 'Portfolio updated successfully! Changes will be reviewed by admin.'
    });

  } catch (error) {
    console.error('Error updating portfolio:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update portfolio',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
};

// Update trainer's selected feedback for profile display
export const updateFeedbackSelection = async (req, res) => {
  try {
    const clerkUserId = req.user.id;
    const { selectedBookingIds } = req.body;

    // Validate selectedBookingIds is an array and not more than 10 items
    if (!Array.isArray(selectedBookingIds) || selectedBookingIds.length > 10) {
      return res.status(400).json({
        success: false,
        message: 'Selected feedback must be an array with maximum 10 items'
      });
    }

    const { trainer } = await getTrainerFromClerkId(clerkUserId);

    // Verify all booking IDs belong to this trainer and have feedback
    const bookings = await Booking.find({
      _id: { $in: selectedBookingIds },
      trainerId: trainer._id,
      $or: [
        { rating: { $exists: true, $ne: null } },
        { review: { $exists: true, $ne: '' } }
      ]
    });

    if (bookings.length !== selectedBookingIds.length) {
      return res.status(400).json({
        success: false,
        message: 'Some selected bookings are invalid or do not have feedback'
      });
    }

    // Update trainer with selected feedback
    await Trainer.findByIdAndUpdate(trainer._id, {
      selectedFeedback: selectedBookingIds
    });

    res.json({
      success: true,
      data: {
        selectedCount: selectedBookingIds.length,
        selectedBookingIds
      },
      message: 'Feedback selection updated successfully'
    });

  } catch (error) {
    console.error('Update feedback selection error:', error);
    
    if (error.message === 'User not found') {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }
    
    if (error.message === 'User is not a trainer') {
      return res.status(403).json({
        success: false,
        message: 'Access denied. User is not a trainer.'
      });
    }
    
    res.status(500).json({
      success: false,
      message: 'Failed to update feedback selection'
    });
  }
};