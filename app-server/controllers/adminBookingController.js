import mongoose from 'mongoose';
import Booking from '../models/Booking.js';
import Trainer from '../models/Trainer.js';
import User from '../models/User.js';

// Get all bookings for admin management
export const getAllBookings = async (req, res) => {
  try {
    const {
      page = 1,
      limit = 20,
      status,
      paymentStatus,
      search,
      sortBy = 'sessionDate',
      sortOrder = 'desc',
      startDate,
      endDate
    } = req.query;

    // Build filter query
    const filter = {};

    // Status filter
    if (status && status !== 'all') {
      filter.status = status;
    }

    // Payment status filter
    if (paymentStatus && paymentStatus !== 'all') {
      filter.paymentStatus = paymentStatus;
    }

    // Date range filter
    if (startDate || endDate) {
      filter.sessionDate = {};
      if (startDate) {
        filter.sessionDate.$gte = new Date(startDate);
      }
      if (endDate) {
        filter.sessionDate.$lte = new Date(endDate);
      }
    }

    // Search filter (by user name, trainer name, or booking ID)
    let searchFilter = {};
    if (search && search.trim()) {
      const searchRegex = new RegExp(search.trim(), 'i');
      
      // If search looks like an ObjectId, search by booking ID
      if (mongoose.Types.ObjectId.isValid(search.trim())) {
        searchFilter = { _id: new mongoose.Types.ObjectId(search.trim()) };
      } else {
        // Search by user or trainer names
        const users = await User.find({
          $or: [
            { firstName: searchRegex },
            { lastName: searchRegex }
          ]
        }).select('_id');

        const trainers = await Trainer.find({
          $or: [
            { name: searchRegex },
            { firstName: searchRegex },
            { lastName: searchRegex }
          ]
        }).select('_id');

        const userIds = users.map(u => u._id);
        const trainerIds = trainers.map(t => t._id);

        if (userIds.length > 0 || trainerIds.length > 0) {
          searchFilter = {
            $or: [
              ...(userIds.length > 0 ? [{ userId: { $in: userIds } }] : []),
              ...(trainerIds.length > 0 ? [{ trainerId: { $in: trainerIds } }] : [])
            ]
          };
        } else {
          // No matching users/trainers found, return empty result
          return res.json({
            success: true,
            data: {
              bookings: [],
              pagination: {
                page: parseInt(page),
                limit: parseInt(limit),
                total: 0,
                pages: 0
              }
            }
          });
        }
      }
    }

    // Combine filters
    const finalFilter = search ? { ...filter, ...searchFilter } : filter;

    // Sort options
    const sortOptions = {};
    sortOptions[sortBy] = sortOrder === 'asc' ? 1 : -1;

    // Calculate pagination
    const skip = (parseInt(page) - 1) * parseInt(limit);

    // Get total count
    const total = await Booking.countDocuments(finalFilter);

    // Get bookings
    const bookings = await Booking.find(finalFilter)
      .populate('userId', 'firstName lastName email profileImageUrl clerkId phone')
      .populate('trainerId', 'name firstName lastName email profileImage phone')
      .sort(sortOptions)
      .skip(skip)
      .limit(parseInt(limit))
      .lean();

    // Calculate pagination info
    const pages = Math.ceil(total / parseInt(limit));

    res.json({
      success: true,
      data: {
        bookings,
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total,
          pages,
          hasNextPage: parseInt(page) < pages,
          hasPrevPage: parseInt(page) > 1
        }
      }
    });

  } catch (error) {
    console.error('Get all bookings error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch bookings',
      error: error.message
    });
  }
};

// Get booking statistics for admin dashboard
export const getBookingStats = async (req, res) => {
  try {
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const tomorrow = new Date(today.getTime() + 24 * 60 * 60 * 1000);

    // Get total bookings
    const totalBookings = await Booking.countDocuments();

    // Get bookings by status
    const statusStats = await Booking.aggregate([
      {
        $group: {
          _id: '$status',
          count: { $sum: 1 }
        }
      }
    ]);

    // Get payment status stats
    const paymentStats = await Booking.aggregate([
      {
        $group: {
          _id: '$paymentStatus',
          count: { $sum: 1 },
          totalAmount: { $sum: '$totalAmount' }
        }
      }
    ]);

    // Get today's bookings
    const todayBookings = await Booking.countDocuments({
      sessionDate: {
        $gte: today,
        $lt: tomorrow
      }
    });

    // Get upcoming bookings (next 7 days)
    const next7Days = new Date(today.getTime() + 7 * 24 * 60 * 60 * 1000);
    const upcomingBookings = await Booking.countDocuments({
      sessionDate: {
        $gte: today,
        $lt: next7Days
      },
      status: { $in: ['pending', 'confirmed'] }
    });

    // Get past bookings
    const pastBookings = await Booking.countDocuments({
      sessionDate: { $lt: today }
    });

    // Get monthly booking trends (last 6 months)
    const sixMonthsAgo = new Date(now.getFullYear(), now.getMonth() - 6, 1);
    const monthlyStats = await Booking.aggregate([
      {
        $match: {
          createdAt: { $gte: sixMonthsAgo }
        }
      },
      {
        $group: {
          _id: {
            year: { $year: '$createdAt' },
            month: { $month: '$createdAt' }
          },
          count: { $sum: 1 },
          revenue: { $sum: '$totalAmount' }
        }
      },
      {
        $sort: { '_id.year': 1, '_id.month': 1 }
      }
    ]);

    res.json({
      success: true,
      data: {
        overview: {
          totalBookings,
          todayBookings,
          upcomingBookings,
          pastBookings
        },
        statusDistribution: statusStats.reduce((acc, stat) => {
          acc[stat._id] = stat.count;
          return acc;
        }, {}),
        paymentDistribution: paymentStats.reduce((acc, stat) => {
          acc[stat._id] = {
            count: stat.count,
            totalAmount: stat.totalAmount
          };
          return acc;
        }, {}),
        monthlyTrends: monthlyStats
      }
    });

  } catch (error) {
    console.error('Get booking stats error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch booking statistics',
      error: error.message
    });
  }
};

// Update booking status (admin action)
export const updateBookingStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status, notes } = req.body;

    // Validate status
    const validStatuses = ['pending', 'confirmed', 'completed', 'cancelled'];
    if (!validStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid status. Must be one of: ' + validStatuses.join(', ')
      });
    }

    // Find and update booking
    const booking = await Booking.findByIdAndUpdate(
      id,
      { 
        status,
        ...(notes && { notes })
      },
      { new: true }
    )
    .populate('userId', 'firstName lastName email profileImageUrl phone')
    .populate('trainerId', 'name firstName lastName email profileImage phone');

    if (!booking) {
      return res.status(404).json({
        success: false,
        message: 'Booking not found'
      });
    }

    res.json({
      success: true,
      data: booking,
      message: `Booking status updated to ${status}`
    });

  } catch (error) {
    console.error('Update booking status error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update booking status',
      error: error.message
    });
  }
};

// Update payment status (admin action)
export const updatePaymentStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { paymentStatus, paymentDate, notes } = req.body;

    // Validate payment status
    const validPaymentStatuses = ['pending', 'completed', 'failed', 'refunded'];
    if (!validPaymentStatuses.includes(paymentStatus)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid payment status. Must be one of: ' + validPaymentStatuses.join(', ')
      });
    }

    // Prepare update data
    const updateData = { 
      paymentStatus,
      ...(notes && { notes })
    };

    // Set payment date if status is completed and no date provided
    if (paymentStatus === 'completed') {
      updateData.paymentDate = paymentDate ? new Date(paymentDate) : new Date();
    }

    // Find and update booking
    const booking = await Booking.findByIdAndUpdate(
      id,
      updateData,
      { new: true }
    )
    .populate('userId', 'firstName lastName email profileImageUrl phone')
    .populate('trainerId', 'name firstName lastName email profileImage phone');

    if (!booking) {
      return res.status(404).json({
        success: false,
        message: 'Booking not found'
      });
    }

    res.json({
      success: true,
      data: booking,
      message: `Payment status updated to ${paymentStatus}`
    });

  } catch (error) {
    console.error('Update payment status error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update payment status',
      error: error.message
    });
  }
};

// Get booking details by ID (admin view)
export const getBookingDetails = async (req, res) => {
  try {
    const { id } = req.params;

    const booking = await Booking.findById(id)
      .populate('userId', 'firstName lastName email profileImageUrl clerkId phone createdAt')
      .populate('trainerId', 'name firstName lastName email profileImage specializations rating totalReviews');

    if (!booking) {
      return res.status(404).json({
        success: false,
        message: 'Booking not found'
      });
    }

    res.json({
      success: true,
      data: booking
    });

  } catch (error) {
    console.error('Get booking details error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch booking details',
      error: error.message
    });
  }
};
