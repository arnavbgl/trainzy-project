import Razorpay from 'razorpay';
import crypto from 'crypto';
import mongoose from 'mongoose';
import Booking from '../models/Booking.js';
import User from '../models/User.js';
import Trainer from '../models/Trainer.js';

// Initialize Razorpay instance
const razorpay = new Razorpay({
  key_id: process.env.RAZORPAY_KEY_ID,
  key_secret: process.env.RAZORPAY_KEY_SECRET
});

// Create Razorpay order
export const createOrder = async (req, res) => {
  try {
    const {
      trainerId,
      sessionDate,
      timeSlot,
      location,
      sessionType,
      amount,
      currency = 'INR'
    } = req.body;

    const clerkUserId = req.user.id;

    // Find user in MongoDB
    const user = await User.findOne({ clerkId: clerkUserId });
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    // Validate required fields
    if (!trainerId || !sessionDate || !timeSlot || !amount) {
      return res.status(400).json({
        success: false,
        message: 'Missing required fields'
      });
    }

    // Validate ObjectId format
    if (!mongoose.Types.ObjectId.isValid(trainerId)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid trainer ID format'
      });
    }

    // Verify trainer exists
    // const trainer = await Trainer.findById(trainerId);
    // if (!trainer) {
    //   return res.status(404).json({
    //     success: false,
    //     message: 'Trainer not found'
    //   });
    // }

    // Calculate total amount (including platform fee and GST)
    const sessionFee = parseFloat(amount);
    const platformFeePercent = parseFloat(process.env.PLATFORM_FEE_PERCENT) || 0; // Default 0%
    const gstPercent = parseFloat(process.env.GST_PERCENT) || 18; // Default 18%
    
    const platformFee = Math.round(sessionFee * (platformFeePercent / 100));
    const gst = Math.round(platformFee * (gstPercent / 100)); // GST is on platform fee
    const totalAmount = sessionFee + platformFee + gst;

    // Create Razorpay order options
    const orderOptions = {
      amount: totalAmount * 100, // Amount in paise
      currency: currency,
      receipt: `booking_${Date.now()}`,
      notes: {
        userId: user._id.toString(),
        trainerId: trainerId,
        sessionDate: sessionDate,
        timeSlot: timeSlot
      }
    };

    const order = await razorpay.orders.create(orderOptions);

    // Store booking data in order notes for later creation during payment verification
    // Don't create booking record yet - only create when payment is actually attempted

    res.json({
      success: true,
      data: {
        orderId: order.id,
        amount: totalAmount,
        currency: currency,
        key: process.env.RAZORPAY_KEY_ID || '',
        // Pass booking data to frontend for payment verification
        bookingData: {
          userId: user._id,
          trainerId: trainerId,
          sessionDate: sessionDate,
          timeSlot: timeSlot,
          location: location || 'Online',
          sessionType: sessionType || 'Individual',
          amount: sessionFee,
          totalAmount: totalAmount,
          platformFee: platformFee,
          gst: gst,
          currency: currency
        }
      },
      message: 'Order created successfully'
    });

  } catch (error) {
    console.error('Create order error:', error);
    console.error('Error details:', {
      message: error.message,
      stack: error.stack,
      response: error.response?.data
    });
    res.status(500).json({
      success: false,
      message: 'Failed to create order',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
};

// Verify payment
export const verifyPayment = async (req, res) => {
  try {
    const {
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature,
      bookingData
    } = req.body;

    // Verify signature
    const body = razorpay_order_id + "|" + razorpay_payment_id;
    const expectedSignature = crypto
      .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET || 'YOUR_RAZORPAY_KEY_SECRET')
      .update(body.toString())
      .digest('hex');

    const isAuthentic = expectedSignature === razorpay_signature;

    if (!isAuthentic) {
      return res.status(400).json({
        success: false,
        message: 'Payment verification failed'
      });
    }

    // Now create the booking since payment is verified
    const booking = new Booking({
      userId: bookingData.userId,
      trainerId: bookingData.trainerId,
      sessionDate: new Date(bookingData.sessionDate),
      timeSlot: bookingData.timeSlot,
      location: bookingData.location,
      sessionType: bookingData.sessionType,
      amount: bookingData.amount,
      totalAmount: bookingData.totalAmount,
      platformFee: bookingData.platformFee,
      gst: bookingData.gst,
      status: 'confirmed',
      paymentStatus: 'completed',
      razorpayOrderId: razorpay_order_id,
      razorpayPaymentId: razorpay_payment_id,
      paymentDate: new Date(),
      currency: bookingData.currency
    });

    await booking.save();

    res.json({
      success: true,
      data: {
        bookingId: booking._id,
        paymentId: razorpay_payment_id,
        status: 'confirmed'
      },
      message: 'Payment verified and booking created successfully'
    });

  } catch (error) {
    console.error('Verify payment error:', error);
    res.status(500).json({
      success: false,
      message: 'Payment verification failed'
    });
  }
};

// Get payment details
export const getPaymentDetails = async (req, res) => {
  try {
    const { bookingId } = req.params;
    const clerkUserId = req.user.id;

    // Find user in MongoDB
    const user = await User.findOne({ clerkId: clerkUserId });
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    const booking = await Booking.findOne({ 
      _id: bookingId, 
      userId: user._id 
    })
    .populate('trainerId', 'specialization bio hourlyRate')
    .populate('userId', 'firstName lastName email');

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
    console.error('Get payment details error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get payment details'
    });
  }
};

// Webhook handler for Razorpay events
export const webhookHandler = async (req, res) => {
  try {
    const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET;
    const signature = req.headers['x-razorpay-signature'];

    // Verify webhook signature
    if (webhookSecret) {
      const expectedSignature = crypto
        .createHmac('sha256', webhookSecret)
        .update(JSON.stringify(req.body))
        .digest('hex');

      if (signature !== expectedSignature) {
        return res.status(400).json({
          success: false,
          message: 'Invalid webhook signature'
        });
      }
    }

    const { event, payload } = req.body;

    switch (event) {
      case 'payment.captured':
        await handlePaymentCaptured(payload.payment.entity);
        break;
      
      case 'payment.failed':
        await handlePaymentFailed(payload.payment.entity);
        break;
      
      case 'order.paid':
        await handleOrderPaid(payload.order.entity);
        break;
      
      default:
        console.log(`Unhandled webhook event: ${event}`);
    }

    res.json({ success: true });

  } catch (error) {
    console.error('Webhook handler error:', error);
    res.status(500).json({
      success: false,
      message: 'Webhook processing failed'
    });
  }
};

// Helper function to handle payment captured event
const handlePaymentCaptured = async (payment) => {
  try {
    // Check if booking exists (created via verifyPayment)
    const booking = await Booking.findOne({ 
      razorpayOrderId: payment.order_id 
    });

    if (booking && booking.paymentStatus !== 'completed') {
      booking.paymentStatus = 'completed';
      booking.status = 'confirmed';
      booking.razorpayPaymentId = payment.id;
      booking.paymentDate = new Date();
      await booking.save();

      console.log(`Payment captured for existing booking: ${booking._id}`);
    } else {
      // If booking doesn't exist yet, it means payment was captured before verifyPayment
      // This is normal - verifyPayment will handle booking creation
      console.log(`Payment captured for order: ${payment.order_id} - booking will be created on verification`);
    }
  } catch (error) {
    console.error('Handle payment captured error:', error);
  }
};

// Helper function to handle payment failed event
const handlePaymentFailed = async (payment) => {
  try {
    // Check if booking exists (unlikely since payment failed)
    const booking = await Booking.findOne({ 
      razorpayOrderId: payment.order_id 
    });

    if (booking) {
      booking.paymentStatus = 'failed';
      booking.status = 'cancelled';
      await booking.save();

      console.log(`Payment failed for existing booking: ${booking._id}`);
    } else {
      // Payment failed - no booking should be created
      console.log(`Payment failed for order: ${payment.order_id} - no booking will be created`);
    }
  } catch (error) {
    console.error('Handle payment failed error:', error);
  }
};

// Helper function to handle order paid event
const handleOrderPaid = async (order) => {
  try {
    const booking = await Booking.findOne({ 
      razorpayOrderId: order.id 
    });

    if (booking) {
      booking.status = 'confirmed';
      await booking.save();

      console.log(`Order paid for booking: ${booking._id}`);
    }
  } catch (error) {
    console.error('Handle order paid error:', error);
  }
};