import mongoose from 'mongoose';
import Trainer from '../models/Trainer.js';
import User from '../models/User.js';
import TrainerKYC from '../models/TrainerKYC.js';
import Booking from '../models/Booking.js';

// Get dashboard summary statistics
export const getDashboardSummary = async (req, res) => {
  try {
    // Get date ranges
    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const startOfWeek = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

    // Total trainers
    const totalTrainers = await Trainer.countDocuments();

    // Total active trainers (those with profiles)
    const activeTrainers = await Trainer.countDocuments({
      name: { $exists: true, $ne: null, $ne: '' }
    });

    // Total users
    const totalUsers = await User.countDocuments();

    // KYC statistics
    const totalKYCSubmissions = await TrainerKYC.countDocuments();
    const pendingKYC = await TrainerKYC.countDocuments({
      $or: [
        { aadhaarVerified: false, aadhaarFrontImage: { $exists: true, $ne: null } },
        { panVerified: false, panImage: { $exists: true, $ne: null } }
      ]
    });
    const approvedKYC = await TrainerKYC.countDocuments({
      aadhaarVerified: true,
      panVerified: true
    });

    // Revenue statistics (assuming bookings have a price field)
    const revenueData = await Booking.aggregate([
      {
        $match: {
          status: 'completed',
          createdAt: { $gte: startOfMonth }
        }
      },
      {
        $group: {
          _id: null,
          totalRevenue: { $sum: '$totalAmount' },
          totalBookings: { $sum: 1 }
        }
      }
    ]);

    const totalRevenue = revenueData.length > 0 ? revenueData[0].totalRevenue : 0;
    const totalBookings = revenueData.length > 0 ? revenueData[0].totalBookings : 0;

    // Weekly revenue
    const weeklyRevenue = await Booking.aggregate([
      {
        $match: {
          status: 'completed',
          createdAt: { $gte: startOfWeek }
        }
      },
      {
        $group: {
          _id: null,
          weeklyRevenue: { $sum: '$totalAmount' },
          weeklyBookings: { $sum: 1 }
        }
      }
    ]);

    const weeklyRevenueAmount = weeklyRevenue.length > 0 ? weeklyRevenue[0].weeklyRevenue : 0;
    const weeklyBookingsCount = weeklyRevenue.length > 0 ? weeklyRevenue[0].weeklyBookings : 0;

    // Today's statistics
    const todayStats = await Promise.all([
      Trainer.countDocuments({ createdAt: { $gte: startOfToday } }),
      User.countDocuments({ createdAt: { $gte: startOfToday } }),
      TrainerKYC.countDocuments({ createdAt: { $gte: startOfToday } })
    ]);

    const [todayTrainers, todayUsers, todayKYC] = todayStats;

    res.json({
      success: true,
      data: {
        overview: {
          totalTrainers,
          activeTrainers,
          totalUsers,
          totalRevenue,
          totalBookings,
          weeklyRevenue: weeklyRevenueAmount,
          weeklyBookings: weeklyBookingsCount
        },
        kyc: {
          totalSubmissions: totalKYCSubmissions,
          pending: pendingKYC,
          approved: approvedKYC,
          rejectedOrIncomplete: totalKYCSubmissions - approvedKYC - pendingKYC
        },
        today: {
          newTrainers: todayTrainers,
          newUsers: todayUsers,
          newKYC: todayKYC
        }
      }
    });
  } catch (error) {
    console.error('Dashboard summary error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
};

// Get weekly trainer registrations chart data
export const getWeeklyTrainerRegistrations = async (req, res) => {
  try {
    const now = new Date();
    const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);

    const registrations = await Trainer.aggregate([
      {
        $match: {
          createdAt: { $gte: sevenDaysAgo }
        }
      },
      {
        $group: {
          _id: {
            $dateToString: { format: "%Y-%m-%d", date: "$createdAt" }
          },
          count: { $sum: 1 }
        }
      },
      {
        $sort: { _id: 1 }
      }
    ]);

    // Fill in missing days with 0 counts
    const chartData = [];
    for (let i = 6; i >= 0; i--) {
      const date = new Date(now.getTime() - i * 24 * 60 * 60 * 1000);
      const dateString = date.toISOString().split('T')[0];
      const dayData = registrations.find(r => r._id === dateString);
      
      chartData.push({
        date: dateString,
        day: date.toLocaleDateString('en-US', { weekday: 'short' }),
        count: dayData ? dayData.count : 0
      });
    }

    res.json({
      success: true,
      data: {
        chartData,
        totalWeeklyRegistrations: chartData.reduce((sum, day) => sum + day.count, 0)
      }
    });
  } catch (error) {
    console.error('Weekly registrations error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
};

// Get weekly revenue chart data
export const getWeeklyRevenue = async (req, res) => {
  try {
    const now = new Date();
    const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);

    const revenue = await Booking.aggregate([
      {
        $match: {
          status: 'completed',
          createdAt: { $gte: sevenDaysAgo }
        }
      },
      {
        $group: {
          _id: {
            $dateToString: { format: "%Y-%m-%d", date: "$createdAt" }
          },
          revenue: { $sum: '$totalAmount' },
          bookings: { $sum: 1 }
        }
      },
      {
        $sort: { _id: 1 }
      }
    ]);

    // Fill in missing days with 0 revenue
    const chartData = [];
    for (let i = 6; i >= 0; i--) {
      const date = new Date(now.getTime() - i * 24 * 60 * 60 * 1000);
      const dateString = date.toISOString().split('T')[0];
      const dayData = revenue.find(r => r._id === dateString);
      
      chartData.push({
        date: dateString,
        day: date.toLocaleDateString('en-US', { weekday: 'short' }),
        revenue: dayData ? dayData.revenue : 0,
        bookings: dayData ? dayData.bookings : 0
      });
    }

    res.json({
      success: true,
      data: {
        chartData,
        totalWeeklyRevenue: chartData.reduce((sum, day) => sum + day.revenue, 0),
        totalWeeklyBookings: chartData.reduce((sum, day) => sum + day.bookings, 0)
      }
    });
  } catch (error) {
    console.error('Weekly revenue error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
};

// Get recent activities
export const getRecentActivities = async (req, res) => {
  try {
    const limit = parseInt(req.query.limit) || 10;

    // Get recent trainer registrations
    const recentTrainers = await Trainer.find()
      .populate('userId', 'firstName lastName email')
      .sort({ createdAt: -1 })
      .limit(limit);

    // Get recent KYC submissions
    const recentKYC = await TrainerKYC.find()
      .populate('userId', 'firstName lastName email')
      .sort({ updatedAt: -1 })
      .limit(limit);

    // Get recent bookings
    const recentBookings = await Booking.find()
      .populate('userId', 'firstName lastName')
      .populate('trainerId', 'name')
      .sort({ createdAt: -1 })
      .limit(limit);

    res.json({
      success: true,
      data: {
        recentTrainers: recentTrainers.map(trainer => ({
          id: trainer._id,
          name: trainer.name || `${trainer.userId?.firstName} ${trainer.userId?.lastName}`,
          email: trainer.userId?.email,
          createdAt: trainer.createdAt
        })),
        recentKYC: recentKYC.map(kyc => ({
          id: kyc._id,
          trainerName: `${kyc.userId?.firstName} ${kyc.userId?.lastName}`,
          status: kyc.kycStatus,
          updatedAt: kyc.updatedAt
        })),
        recentBookings: recentBookings.map(booking => ({
          id: booking._id,
          userName: `${booking.userId?.firstName} ${booking.userId?.lastName}`,
          trainerName: booking.trainerId?.name,
          amount: booking.totalAmount,
          status: booking.status,
          createdAt: booking.createdAt
        }))
      }
    });
  } catch (error) {
    console.error('Recent activities error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
}; 