import Trainer from '../models/Trainer.js';
import User from '../models/User.js';
import TrainerKYC from '../models/TrainerKYC.js';
import Booking from '../models/Booking.js';

// Get all trainers with pagination and filtering
export const getAllTrainers = async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const status = req.query.status; // active, blocked, pending, approved, rejected
    const portfolioStatus = req.query.portfolioStatus; // pending, approved, rejected
    const search = req.query.search;
    const city = req.query.city;

    const skip = (page - 1) * limit;

    // Build filter query
    let userFilter = {};
    let trainerFilter = {};

    if (status === 'blocked') {
      userFilter.isActive = false;
    } else if (status === 'active') {
      userFilter.isActive = true;
      trainerFilter.name = { $exists: true, $ne: null, $ne: '' };
    } else if (status === 'pending') {
      userFilter.isActive = true;
      trainerFilter.name = { $exists: false };
    }

    if (search) {
      userFilter.$or = [
        { firstName: { $regex: search, $options: 'i' } },
        { lastName: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } }
      ];
    }

    if (city) {
      trainerFilter.city = { $regex: city, $options: 'i' };
    }

    // Filter by portfolio status
    if (portfolioStatus) {
      trainerFilter.portfolioStatus = portfolioStatus;
    }

    // Get trainers with user data
    const trainersQuery = Trainer.find(trainerFilter)
      .populate({
        path: 'userId',
        select: 'firstName lastName email phone isActive city',
        match: userFilter
      })
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit);

    const trainers = await trainersQuery;
    
    // Filter out trainers where populate didn't match
    const filteredTrainers = trainers.filter(trainer => trainer.userId);

    // Get total count for pagination
    const totalTrainers = await Trainer.countDocuments(trainerFilter);

    // Get additional data for each trainer
    const trainersWithData = await Promise.all(
      filteredTrainers.map(async (trainer) => {
        // Get KYC status
        const kyc = await TrainerKYC.findOne({ userId: trainer.userId._id });
        
        // Get booking stats
        const bookingStats = await Booking.aggregate([
          {
            $match: {
              trainerId: trainer._id,
              status: 'completed'
            }
          },
          {
            $group: {
              _id: null,
              totalBookings: { $sum: 1 },
              totalRevenue: { $sum: '$totalAmount' }
            }
          }
        ]);

        const stats = bookingStats[0] || { totalBookings: 0, totalRevenue: 0 };

        return {
          id: trainer._id,
          userId: trainer.userId._id,
          name: trainer.name || `${trainer.userId.firstName} ${trainer.userId.lastName}`,
          email: trainer.userId.email,
          phone: trainer.userId.phone,
          city: trainer.city || trainer.userId.city,
          title: trainer.title,
          specializations: trainer.specializations || [],
          isActive: trainer.userId.isActive,
          profileCompleted: !!(trainer.name && trainer.bio && trainer.specializations?.length > 0),
          portfolioStatus: trainer.portfolioStatus || 'pending',
          kycStatus: kyc ? (
            (kyc.aadhaarVerified && kyc.panVerified) ? 'approved' :
            (kyc.aadhaarRejected || kyc.panRejected) ? 'rejected' : 'pending'
          ) : 'not_submitted',
          totalBookings: stats.totalBookings,
          totalRevenue: stats.totalRevenue,
          rating: trainer.rating || 0,
          joinedAt: trainer.createdAt,
          lastActive: trainer.updatedAt
        };
      })
    );

    res.json({
      success: true,
      data: {
        trainers: trainersWithData,
        pagination: {
          currentPage: page,
          totalPages: Math.ceil(totalTrainers / limit),
          totalTrainers,
          hasNextPage: page < Math.ceil(totalTrainers / limit),
          hasPrevPage: page > 1
        }
      }
    });
  } catch (error) {
    console.error('Get trainers error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
};

// Get trainer details
export const getTrainerDetails = async (req, res) => {
  try {
    const { id } = req.params;

    const trainer = await Trainer.findById(id)
      .populate('userId', 'firstName lastName email phone isActive city gender dateOfBirth');

    if (!trainer) {
      return res.status(404).json({
        success: false,
        message: 'Trainer not found'
      });
    }

    // Get KYC data
    const kyc = await TrainerKYC.findOne({ userId: trainer.userId._id });

    // Get booking history
    const bookings = await Booking.find({ trainerId: trainer._id })
      .populate('userId', 'firstName lastName')
      .sort({ createdAt: -1 })
      .limit(10);

    // Get booking statistics
    const bookingStats = await Booking.aggregate([
      {
        $match: { trainerId: trainer._id }
      },
      {
        $group: {
          _id: '$status',
          count: { $sum: 1 },
          revenue: { $sum: '$totalAmount' }
        }
      }
    ]);

    const stats = {
      total: 0,
      completed: 0,
      cancelled: 0,
      pending: 0,
      totalRevenue: 0
    };

    bookingStats.forEach(stat => {
      stats.total += stat.count;
      stats[stat._id] = stat.count;
      if (stat._id === 'completed') {
        stats.totalRevenue = stat.revenue;
      }
    });

    res.json({
      success: true,
      data: {
        trainer: {
          id: trainer._id,
          userId: trainer.userId._id,
          
          // Basic Info
          name: trainer.name,
          title: trainer.title,
          email: trainer.userId.email,
          phone: trainer.userId.phone,
          city: trainer.city,
          gender: trainer.userId.gender,
          dateOfBirth: trainer.userId.dateOfBirth,
          isActive: trainer.userId.isActive,
          portfolioStatus: trainer.portfolioStatus || 'pending',
          
          // Profile Info
          bio: trainer.bio,
          experience: trainer.experience,
          specializations: trainer.specializations,
          certifications: trainer.certifications,
          languages: trainer.languages,
          
          // Hero Section
          heroHeadlineLine1: trainer.heroHeadlineLine1,
          heroHeadlineLine2: trainer.heroHeadlineLine2,
          heroDescription: trainer.heroDescription,
          
          // Images
          heroImage1: trainer.heroImage1,
          heroImage2: trainer.heroImage2,
          profileImage: trainer.profileImage,
          listingImage: trainer.listingImage,
          
          // Ratings & Stats
          rating: trainer.rating,
          happyClients: trainer.happyClients,
          totalBookings: stats.total,
          completedBookings: stats.completed,
          totalRevenue: stats.totalRevenue,
          
          // Services & Pricing
          services: trainer.services,
          sessionTypes: trainer.sessionTypes,
          
          // Contact & Social
          website: trainer.website,
          instagram: trainer.instagram,
          youtube: trainer.youtube,
          
          // Additional Info
          availableTimes: trainer.availableTimes,
          achievements: trainer.achievements,
          
          // Training Locations
          trainingLocations: trainer.trainingLocations,
          
          // Gym Information
          gymInfo: trainer.gymInfo,
          
          // Booking Status
          bookingfull: trainer.bookingfull,
          
          // Location
          location: trainer.location,
          
          // Timestamps
          joinedAt: trainer.createdAt,
          lastUpdated: trainer.updatedAt
        },
        kyc: kyc ? {
          id: kyc._id,
          aadhaarVerified: kyc.aadhaarVerified,
          panVerified: kyc.panVerified,
          overallStatus: (kyc.aadhaarVerified && kyc.panVerified) ? 'approved' :
                        (kyc.aadhaarRejected || kyc.panRejected) ? 'rejected' : 'pending'
        } : null,
        recentBookings: bookings.map(booking => ({
          id: booking._id,
          clientName: `${booking.userId.firstName} ${booking.userId.lastName}`,
          sessionType: booking.sessionType,
          amount: booking.totalAmount,
          status: booking.status,
          bookingDate: booking.createdAt
        })),
        statistics: stats
      }
    });
  } catch (error) {
    console.error('Get trainer details error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
};

// Block trainer
export const blockTrainer = async (req, res) => {
  try {
    const { id } = req.params;
    const { reason } = req.body;

    const trainer = await Trainer.findById(id);
    if (!trainer) {
      return res.status(404).json({
        success: false,
        message: 'Trainer not found'
      });
    }

    // Update user status
    const user = await User.findByIdAndUpdate(
      trainer.userId,
      { 
        isActive: false,
        blockReason: reason || 'Blocked by admin',
        blockedAt: new Date(),
        blockedBy: req.admin.adminId
      },
      { new: true }
    );

    res.json({
      success: true,
      message: 'Trainer blocked successfully',
      data: {
        trainerId: trainer._id,
        userId: user._id,
        isActive: user.isActive
      }
    });
  } catch (error) {
    console.error('Block trainer error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
};

// Unblock trainer
export const unblockTrainer = async (req, res) => {
  try {
    const { id } = req.params;

    const trainer = await Trainer.findById(id);
    if (!trainer) {
      return res.status(404).json({
        success: false,
        message: 'Trainer not found'
      });
    }

    // Update user status
    const user = await User.findByIdAndUpdate(
      trainer.userId,
      { 
        isActive: true,
        $unset: {
          blockReason: '',
          blockedAt: '',
          blockedBy: ''
        }
      },
      { new: true }
    );

    res.json({
      success: true,
      message: 'Trainer unblocked successfully',
      data: {
        trainerId: trainer._id,
        userId: user._id,
        isActive: user.isActive
      }
    });
  } catch (error) {
    console.error('Unblock trainer error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
};

// Approve trainer portfolio
export const approveTrainer = async (req, res) => {
  try {
    const { id } = req.params;
    const { reason } = req.body;

    const trainer = await Trainer.findById(id);
    if (!trainer) {
      return res.status(404).json({
        success: false,
        message: 'Trainer not found'
      });
    }

    // Update trainer portfolio status
    const updatedTrainer = await Trainer.findByIdAndUpdate(
      id,
      { 
        portfolioStatus: 'approved',
        portfolioUpdatedAt: new Date(),
        approvalReason: reason || 'Portfolio approved by admin',
        approvedBy: req.admin.adminId,
        approvedAt: new Date()
      },
      { new: true }
    );

    res.json({
      success: true,
      message: 'Trainer portfolio approved successfully',
      data: {
        trainerId: updatedTrainer._id,
        portfolioStatus: updatedTrainer.portfolioStatus,
        approvedAt: updatedTrainer.approvedAt
      }
    });
  } catch (error) {
    console.error('Approve trainer error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
};

// Reject trainer portfolio
export const rejectTrainer = async (req, res) => {
  try {
    const { id } = req.params;
    const { reason } = req.body;

    if (!reason) {
      return res.status(400).json({
        success: false,
        message: 'Rejection reason is required'
      });
    }

    const trainer = await Trainer.findById(id);
    if (!trainer) {
      return res.status(404).json({
        success: false,
        message: 'Trainer not found'
      });
    }

    // Update trainer portfolio status
    const updatedTrainer = await Trainer.findByIdAndUpdate(
      id,
      { 
        portfolioStatus: 'rejected',
        portfolioUpdatedAt: new Date(),
        rejectionReason: reason,
        rejectedBy: req.admin.adminId,
        rejectedAt: new Date()
      },
      { new: true }
    );

    res.json({
      success: true,
      message: 'Trainer portfolio rejected successfully',
      data: {
        trainerId: updatedTrainer._id,
        portfolioStatus: updatedTrainer.portfolioStatus,
        rejectionReason: updatedTrainer.rejectionReason,
        rejectedAt: updatedTrainer.rejectedAt
      }
    });
  } catch (error) {
    console.error('Reject trainer error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
};

// Update trainer profile (admin only)
export const updateTrainerProfile = async (req, res) => {
  try {
    const { id } = req.params;
    const updateData = req.body;

    // Remove fields that shouldn't be updated directly
    delete updateData._id;
    delete updateData.userId;
    delete updateData.createdAt;

    const trainer = await Trainer.findByIdAndUpdate(
      id,
      { ...updateData, updatedAt: new Date() },
      { new: true, runValidators: true }
    ).populate('userId', 'firstName lastName email phone');

    if (!trainer) {
      return res.status(404).json({
        success: false,
        message: 'Trainer not found'
      });
    }

    res.json({
      success: true,
      message: 'Trainer profile updated successfully',
      data: { trainer }
    });
  } catch (error) {
    console.error('Update trainer profile error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
};

// Get trainer statistics
export const getTrainerStatistics = async (req, res) => {
  try {
    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const startOfWeek = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);

    const stats = await Promise.all([
      // Total trainers
      Trainer.countDocuments(),
      
      // Active trainers (with profiles)
      Trainer.countDocuments({
        name: { $exists: true, $ne: null, $ne: '' }
      }),
      
      // Blocked trainers
      User.countDocuments({
        userType: 'trainer',
        isActive: false
      }),
      
      // New trainers this month
      Trainer.countDocuments({
        createdAt: { $gte: startOfMonth }
      }),
      
      // New trainers this week
      Trainer.countDocuments({
        createdAt: { $gte: startOfWeek }
      })
    ]);

    const [total, active, blocked, thisMonth, thisWeek] = stats;

    res.json({
      success: true,
      data: {
        total,
        active,
        blocked,
        pending: total - active - blocked,
        thisMonth,
        thisWeek
      }
    });
  } catch (error) {
    console.error('Get trainer statistics error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
}; 