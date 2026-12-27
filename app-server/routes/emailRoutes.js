import express from 'express';
import emailService from '../services/emailService.js';

const router = express.Router();

// Test email service endpoint (for development only)
router.get('/test', async (req, res) => {
  try {
    if (process.env.NODE_ENV === 'production') {
      return res.status(403).json({
        success: false,
        message: 'Email testing is not available in production'
      });
    }

    const result = await emailService.testEmailService();
    res.json({
      success: true,
      message: 'Email test completed',
      ...result
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Email test failed',
      error: error.message
    });
  }
});

// Test booking confirmation emails (for development only)
router.post('/test-booking', async (req, res) => {
  try {
    if (process.env.NODE_ENV === 'production') {
      return res.status(403).json({
        success: false,
        message: 'Email testing is not available in production'
      });
    }

    // Sample booking data for testing
    const testBookingData = {
      userName: 'John Doe',
      userEmail: 'john.doe@example.com',
      userPhone: '+91 9876543210',
      trainerName: 'Fitness Pro',
      trainerEmail: 'trainer@example.com',
      sessionDate: new Date(Date.now() + 24 * 60 * 60 * 1000), // Tomorrow
      timeSlot: '10:00 AM',
      serviceType: 'Personal Training',
      location: 'Gold Gym, Sector 18, Noida',
      totalAmount: 1500,
      sessionFee: 1200,
      bookingId: 'TEST123456'
    };

    const result = await emailService.sendBookingConfirmationEmails(testBookingData);
    res.json({
      success: true,
      message: 'Test booking emails sent',
      ...result
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Test booking emails failed',
      error: error.message
    });
  }
});

export default router;
