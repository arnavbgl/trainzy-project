import mongoose from 'mongoose';

const trainerSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  // Basic Information
  name: {
    type: String,
    required: false
  },
  title: {
    type: String,
    required: false
  },
  heroHeadlineLine1: {
    type: String,
    required: false
  },
  heroHeadlineLine2: {
    type: String,
    required: false
  },
  heroDescription: {
    type: String,
    required: false
  },
  bio: {
    type: String,
    required: false,
    maxLength: 1000
  },
  experience: {
    type: String,
    required: false
  },
  happyClients: {
    type: String,
    required: false,
    default: 0
  },
  city: {
    type: String,
    required: false
  },
  
  // Specializations and Certifications
  specializations: {
    type: [String],
    default: []
  },
  certifications: {
    type: [String],
    default: []
  },
  achievements: {
    type: [String],
    default: []
  },

  // Media URLs
  heroImage1: {
    type: String,
    required: false
  },
  heroImage2: {
    type: String,
    required: false
  },
  profileImage: {
    type: String,
    required: false
  },
  listingImage: {
    type: String,
    required: false
  },

  // Services and Pricing
  services: {
    type: mongoose.Schema.Types.Mixed,
    default: {}
  },

  // Contact Information
  phone: {
    type: String,
    required: false
  },
  email: {
    type: String,
    required: false
  },
  website: {
    type: String,
    required: false
  },
  instagram: {
    type: String,
    required: false
  },
  youtube: {
    type: String,
    required: false
  },

  // Additional Information
  availableTimes: {
    type: [String],
    default: []
  },
  sessionTypes: {
    type: [String],
    default: []
  },
  availability: {
    type: mongoose.Schema.Types.Mixed,
    default: {}
  },
  
  // Training Locations - which locations trainer offers
  trainingLocations: {
    myGym: {
      type: Boolean,
      default: false
    },
    clientHome: {
      type: Boolean,
      default: false
    }
  },
  
  // Day-off and blocked dates functionality
  blockedDays: {
    type: [String], // ['sunday', 'monday', etc.]
    default: []
  },
  blockedDates: {
    type: [Date], // Specific dates when trainer is not available
    default: []
  },
  workingDays: {
    type: [String], // ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday']
    default: ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday']
  },

  // Gym Information
  gymInfo: {
    type: mongoose.Schema.Types.Mixed,
    default: {}
  },

  // Portfolio Status
  portfolioStatus: {
    type: String,
    enum: ['pending', 'pending_review', 'approved', 'rejected'],
    default: 'pending'
  },
  portfolioUpdatedAt: {
    type: Date
  },
  
  // Approval/Rejection tracking
  approvalReason: {
    type: String
  },
  approvedBy: {
    type: String
  },
  approvedAt: {
    type: Date
  },
  rejectionReason: {
    type: String
  },
  rejectedBy: {
    type: String
  },
  rejectedAt: {
    type: Date
  },

  // Existing Fields
  rating: {
    type: Number,
    default: 0,
    min: 0,
    max: 5
  },
  totalReviews: {
    type: Number,
    default: 0
  },
  selectedFeedback: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Booking'
  }],
  isActive: {
    type: Boolean,
    default: true
  },
  bookingfull: {
    type: Boolean,
    default: false
  },
  location: {
    type: {
      type: String,
      enum: ['Point'],
      default: 'Point'
    },
    coordinates: {
      type: [Number],
      default: [0, 0]
    }
  }
}, {
  timestamps: true
});

trainerSchema.index({ userId: 1 });
trainerSchema.index({ location: '2dsphere' });

export default mongoose.model('Trainer', trainerSchema);