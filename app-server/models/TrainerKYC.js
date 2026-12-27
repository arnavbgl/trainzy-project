import mongoose from 'mongoose';

const trainerKYCSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    required: true,
    unique: true,
    ref: 'User'
  },
  // Aadhaar Details
  aadhaarNumber: {
    type: String,
    required: false,
    validate: {
      validator: function(v) {
        return !v || /^\d{12}$/.test(v.replace(/\s/g, ''));
      },
      message: 'Aadhaar number must be 12 digits'
    }
  },
  aadhaarName: {
    type: String,
    required: false
  },
  aadhaarFrontImage: {
    type: String, // URL to uploaded image
    required: false
  },
  aadhaarBackImage: {
    type: String, // URL to uploaded image
    required: false
  },
  aadhaarVerified: {
    type: Boolean,
    default: false
  },
  aadhaarVerificationDate: {
    type: Date,
    default: null
  },
  
  // PAN Details
  panNumber: {
    type: String,
    required: false,
    uppercase: true,
    validate: {
      validator: function(v) {
        return !v || /^[A-Z]{5}[0-9]{4}[A-Z]{1}$/.test(v);
      },
      message: 'PAN number format is invalid'
    }
  },
  panName: {
    type: String,
    required: false
  },
  panImage: {
    type: String, // URL to uploaded image
    required: false
  },
  panVerified: {
    type: Boolean,
    default: false
  },
  panVerificationDate: {
    type: Date,
    default: null
  },
  
  // UPI Payment Details
  upiId: {
    type: String,
    required: false,
    validate: {
      validator: function(v) {
        return !v || /^[\w.-]+@[\w.-]+$/.test(v);
      },
      message: 'UPI ID format is invalid'
    }
  },
  bankAccountName: {
    type: String,
    required: false
  },
  bankAccountNumber: {
    type: String,
    required: false
  },
  bankIFSC: {
    type: String,
    required: false,
    uppercase: true,
    validate: {
      validator: function(v) {
        return !v || /^[A-Z]{4}0[A-Z0-9]{6}$/.test(v);
      },
      message: 'IFSC code format is invalid'
    }
  },
  bankName: {
    type: String,
    required: false
  },
  bankBranch: {
    type: String,
    required: false
  },
  
  // Verification Status
  kycStatus: {
    type: String,
    enum: ['pending', 'partial', 'completed', 'rejected'],
    default: 'pending'
  },
  kycSubmissionDate: {
    type: Date,
    default: null
  },
  kycApprovalDate: {
    type: Date,
    default: null
  },
  kycRejectionReason: {
    type: String,
    default: null
  },
  
  // Document Status
  documentsUploaded: {
    aadhaar: { type: Boolean, default: false },
    pan: { type: Boolean, default: false }
  },
  
  // Admin Notes
  adminNotes: {
    type: String,
    default: ''
  },
  
  // Verification Flags
  isVerified: {
    type: Boolean,
    default: false
  },
  canReceivePayments: {
    type: Boolean,
    default: false
  }
}, {
  timestamps: true
});

// Indexes for performance
trainerKYCSchema.index({ userId: 1 });
trainerKYCSchema.index({ kycStatus: 1 });
trainerKYCSchema.index({ aadhaarNumber: 1 }, { sparse: true });
trainerKYCSchema.index({ panNumber: 1 }, { sparse: true });

// Pre-save middleware to update verification status
trainerKYCSchema.pre('save', function(next) {
  // Update KYC status based on document verification
  const aadhaarComplete = this.aadhaarVerified && this.aadhaarNumber;
  const panComplete = this.panVerified && this.panNumber;
  const paymentComplete = this.upiId || (this.bankAccountNumber && this.bankIFSC);
  
  if (aadhaarComplete && panComplete && paymentComplete) {
    this.kycStatus = 'completed';
    this.isVerified = true;
    this.canReceivePayments = true;
    if (!this.kycApprovalDate) {
      this.kycApprovalDate = new Date();
    }
  } else if (aadhaarComplete || panComplete || paymentComplete) {
    this.kycStatus = 'partial';
    this.isVerified = false;
    this.canReceivePayments = paymentComplete;
  } else {
    this.kycStatus = 'pending';
    this.isVerified = false;
    this.canReceivePayments = false;
  }
  
  next();
});

// Instance method to get completion percentage
trainerKYCSchema.methods.getCompletionPercentage = function() {
  let completed = 0;
  let total = 3; // Aadhaar, PAN, Payment details
  
  if (this.aadhaarVerified && this.aadhaarNumber) completed++;
  if (this.panVerified && this.panNumber) completed++;
  if (this.upiId || (this.bankAccountNumber && this.bankIFSC)) completed++;
  
  return Math.round((completed / total) * 100);
};

// Static method to get KYC status summary
trainerKYCSchema.statics.getKYCStatusSummary = function(userId) {
  return this.findOne({ userId }).then(kyc => {
    if (!kyc) {
      return {
        status: 'not_started',
        completionPercentage: 0,
        missingDocuments: ['aadhaar', 'pan', 'payment']
      };
    }
    
    const missing = [];
    if (!kyc.aadhaarVerified || !kyc.aadhaarNumber) missing.push('aadhaar');
    if (!kyc.panVerified || !kyc.panNumber) missing.push('pan');
    if (!kyc.upiId && (!kyc.bankAccountNumber || !kyc.bankIFSC)) missing.push('payment');
    
    return {
      status: kyc.kycStatus,
      completionPercentage: kyc.getCompletionPercentage(),
      missingDocuments: missing,
      canReceivePayments: kyc.canReceivePayments
    };
  });
};

export default mongoose.model('TrainerKYC', trainerKYCSchema);