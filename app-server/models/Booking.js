import mongoose from 'mongoose';

const bookingSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  trainerId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Trainer',
    required: true
  },
  sessionDate: {
    type: Date,
    required: true
  },
  sessionTime: {
    type: String,
    required: false
  },
  timeSlot: {
    type: String,
    required: true
  },
  duration: {
    type: Number,
    required: false,
    min: 30,
    default: 60
  },
  location: {
    type: String,
    required: false,
    default: 'Online'
  },
  sessionType: {
    type: String,
    enum: ['Individual', 'Group', 'Online'],
    default: 'Individual'
  },
  service: {
    type: String,
    enum: ['personal', 'group', 'online'],
    default: 'personal'
  },
  paymentMethod: {
    type: String,
    enum: ['online', 'cash', 'upi', 'card', 'netbanking'], // 'cash' kept for backward compatibility but disabled in UI
    default: 'online'
  },
  amount: {
    type: Number,
    required: true,
    min: 0
  },
  platformFee: {
    type: Number,
    required: false,
    default: 0
  },
  gst: {
    type: Number,
    required: false,
    default: 0
  },
  totalAmount: {
    type: Number,
    required: true,
    min: 0
  },
  currency: {
    type: String,
    default: 'INR'
  },
  status: {
    type: String,
    enum: ['pending', 'confirmed', 'completed', 'cancelled'],
    default: 'pending'
  },
  paymentStatus: {
    type: String,
    enum: ['pending', 'completed', 'failed', 'refunded'],
    default: 'pending'
  },
  trainerPaymentStatus: {
    type: String,
    enum: ['pending', 'processing', 'paid', 'failed'],
    default: 'pending'
  },
  trainerPlatformFee: {
    type: Number,
    required: false,
    default: 0
  },
  razorpayOrderId: {
    type: String,
    default: null
  },
  razorpayPaymentId: {
    type: String,
    default: null
  },
  paymentDate: {
    type: Date,
    default: null
  },
  rating: {
    type: Number,
    min: 1,
    max: 5,
    default: null
  },
  review: {
    type: String,
    maxLength: 1000,
    default: null
  },
  notes: {
    type: String,
    maxLength: 500
  },
  // Zoom meeting details for online sessions
  zoomMeeting: {
    meetingId: {
      type: String,
      required: false
    },
    joinUrl: {
      type: String,
      required: false
    },
    startUrl: {
      type: String,
      required: false
    },
    meetingPassword: {
      type: String,
      required: false
    },
    hostEmail: {
      type: String,
      required: false
    }
  }
}, {
  timestamps: true
});

bookingSchema.index({ userId: 1 });
bookingSchema.index({ trainerId: 1 });
bookingSchema.index({ trainerId: 1, sessionDate: 1, timeSlot: 1, status: 1 }); // For conflict checking
bookingSchema.index({ sessionDate: 1 });
bookingSchema.index({ status: 1 });

export default mongoose.model('Booking', bookingSchema);