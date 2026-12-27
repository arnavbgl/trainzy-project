import TrainerKYC from '../models/TrainerKYC.js';
import User from '../models/User.js';
import Trainer from '../models/Trainer.js';

// Get all KYC submissions with pagination
export const getAllKYCSubmissions = async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const status = req.query.status; // pending, approved, rejected
    const search = req.query.search;

    const skip = (page - 1) * limit;

    // Build filter query
    let filter = {};
    
    if (status === 'pending') {
      filter = {
        $or: [
          { aadhaarVerified: false, aadhaarFrontImage: { $exists: true, $ne: null } },
          { panVerified: false, panImage: { $exists: true, $ne: null } }
        ]
      };
    } else if (status === 'approved') {
      filter = {
        aadhaarVerified: true,
        panVerified: true
      };
    } else if (status === 'rejected') {
      filter = {
        $or: [
          { aadhaarRejected: true },
          { panRejected: true }
        ]
      };
    }

    // Get KYC submissions with user data
    const kycQuery = TrainerKYC.find(filter)
      .populate({
        path: 'userId',
        select: 'firstName lastName email phone',
        ...(search && {
          match: {
            $or: [
              { firstName: { $regex: search, $options: 'i' } },
              { lastName: { $regex: search, $options: 'i' } },
              { email: { $regex: search, $options: 'i' } }
            ]
          }
        })
      })
      .sort({ updatedAt: -1 })
      .skip(skip)
      .limit(limit);

    const kycSubmissions = await kycQuery;
    const totalSubmissions = await TrainerKYC.countDocuments(filter);

    // Filter out submissions where populate didn't match (when search is used)
    const filteredSubmissions = kycSubmissions.filter(kyc => kyc.userId);

    res.json({
      success: true,
      data: {
        kycSubmissions: filteredSubmissions.map(kyc => ({
          id: kyc._id,
          userId: kyc.userId._id,
          trainerName: `${kyc.userId.firstName} ${kyc.userId.lastName}`,
          email: kyc.userId.email,
          phone: kyc.userId.phone,
          aadhaarStatus: kyc.aadhaarVerified ? 'approved' : (kyc.aadhaarRejected ? 'rejected' : 'pending'),
          panStatus: kyc.panVerified ? 'approved' : (kyc.panRejected ? 'rejected' : 'pending'),
          overallStatus: (kyc.aadhaarVerified && kyc.panVerified) ? 'approved' : 
                        (kyc.aadhaarRejected || kyc.panRejected) ? 'rejected' : 'pending',
          submittedAt: kyc.createdAt,
          lastUpdated: kyc.updatedAt,
          hasAadhaar: !!(kyc.aadhaarFrontImage && kyc.aadhaarBackImage),
          hasPAN: !!kyc.panImage
        })),
        pagination: {
          currentPage: page,
          totalPages: Math.ceil(totalSubmissions / limit),
          totalSubmissions,
          hasNextPage: page < Math.ceil(totalSubmissions / limit),
          hasPrevPage: page > 1
        }
      }
    });
  } catch (error) {
    console.error('Get KYC submissions error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
};

// Get specific KYC submission details
export const getKYCDetails = async (req, res) => {
  try {
    const { id } = req.params;

    const kyc = await TrainerKYC.findById(id)
      .populate('userId', 'firstName lastName email phone');

    if (!kyc) {
      return res.status(404).json({
        success: false,
        message: 'KYC submission not found'
      });
    }

    // Get trainer profile if exists
    const trainer = await Trainer.findOne({ userId: kyc.userId._id });

    res.json({
      success: true,
      data: {
        kyc: {
          id: kyc._id,
          userId: kyc.userId._id,
          trainerName: `${kyc.userId.firstName} ${kyc.userId.lastName}`,
          email: kyc.userId.email,
          phone: kyc.userId.phone,
          
          // Aadhaar details
          aadhaarNumber: kyc.aadhaarNumber,
          aadhaarName: kyc.aadhaarName,
          aadhaarFrontImage: kyc.aadhaarFrontImage,
          aadhaarBackImage: kyc.aadhaarBackImage,
          aadhaarDoc: {
            url: kyc.aadhaarFrontImage,
            number: kyc.aadhaarNumber
          },
          aadhaarStatus: kyc.aadhaarVerified ? 'approved' : 
                        kyc.aadhaarRejected ? 'rejected' : 'pending',
          aadhaarVerificationDate: kyc.aadhaarVerificationDate,
          aadhaarRejectionReason: kyc.aadhaarRejectionReason,
          
          // PAN details
          panNumber: kyc.panNumber,
          panName: kyc.panName,
          panDoc: {
            url: kyc.panImage,
            number: kyc.panNumber
          },
          panStatus: kyc.panVerified ? 'approved' : 
                     kyc.panRejected ? 'rejected' : 'pending',
          panVerificationDate: kyc.panVerificationDate,
          panRejectionReason: kyc.panRejectionReason,
          
          // Bank details
          upiId: kyc.upiId,
          bankAccountName: kyc.bankAccountName,
          bankAccountNumber: kyc.bankAccountNumber,
          bankIFSC: kyc.bankIFSC,
          
          // Timestamps
          submittedAt: kyc.createdAt,
          lastUpdated: kyc.updatedAt,
          reviewedBy: kyc.reviewedBy
        },
        trainer: trainer ? {
          id: trainer._id,
          name: trainer.name || `${kyc.userId.firstName} ${kyc.userId.lastName}`,
          title: trainer.title,
          email: kyc.userId.email,
          phone: kyc.userId.phone,
          city: trainer.city,
          specializations: trainer.specializations
        } : {
          id: kyc.userId._id,
          name: `${kyc.userId.firstName} ${kyc.userId.lastName}`,
          title: 'Trainer',
          email: kyc.userId.email,
          phone: kyc.userId.phone,
          city: null,
          specializations: []
        }
      }
    });
  } catch (error) {
    console.error('Get KYC details error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
};

// Approve entire KYC submission
export const approveKYC = async (req, res) => {
  try {
    const { id } = req.params;
    const adminId = req.admin.adminId;

    const kyc = await TrainerKYC.findById(id);
    if (!kyc) {
      return res.status(404).json({
        success: false,
        message: 'KYC submission not found'
      });
    }

    // Approve both Aadhaar and PAN
    kyc.aadhaarVerified = true;
    kyc.aadhaarRejected = false;
    kyc.aadhaarVerificationDate = new Date();
    kyc.aadhaarRejectionReason = null;

    kyc.panVerified = true;
    kyc.panRejected = false;
    kyc.panVerificationDate = new Date();
    kyc.panRejectionReason = null;

    // Set overall KYC status to completed
    kyc.kycStatus = 'completed';
    kyc.kycApprovalDate = new Date();
    kyc.kycRejectionReason = null;

    kyc.reviewedBy = adminId;
    kyc.updatedAt = new Date();

    await kyc.save();

    res.json({
      success: true,
      message: 'KYC submission approved successfully',
      data: { kyc }
    });
  } catch (error) {
    console.error('Approve KYC error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
};

// Reject entire KYC submission
export const rejectKYC = async (req, res) => {
  try {
    const { id } = req.params;
    const { reason } = req.body;
    const adminId = req.admin.adminId;

    if (!reason || !reason.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Rejection reason is required'
      });
    }

    const kyc = await TrainerKYC.findById(id);
    if (!kyc) {
      return res.status(404).json({
        success: false,
        message: 'KYC submission not found'
      });
    }

    // Reject both Aadhaar and PAN
    kyc.aadhaarVerified = false;
    kyc.aadhaarRejected = true;
    kyc.aadhaarRejectionReason = reason.trim();

    kyc.panVerified = false;
    kyc.panRejected = true;
    kyc.panRejectionReason = reason.trim();

    // Set overall KYC status to rejected
    kyc.kycStatus = 'rejected';
    kyc.kycRejectionReason = reason.trim();
    kyc.kycApprovalDate = null;

    kyc.reviewedBy = adminId;
    kyc.updatedAt = new Date();

    await kyc.save();

    res.json({
      success: true,
      message: 'KYC submission rejected successfully',
      data: { kyc }
    });
  } catch (error) {
    console.error('Reject KYC error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
};

// Approve Aadhaar document (deprecated)
export const approveAadhaar = async (req, res) => {
  try {
    const { id } = req.params;

    const kyc = await TrainerKYC.findById(id);
    if (!kyc) {
      return res.status(404).json({
        success: false,
        message: 'KYC submission not found'
      });
    }

    kyc.aadhaarVerified = true;
    kyc.aadhaarRejected = false;
    kyc.aadhaarVerificationDate = new Date();
    kyc.aadhaarRejectionReason = undefined;
    
    await kyc.save();

    res.json({
      success: true,
      message: 'Aadhaar document approved successfully',
      data: { kyc }
    });
  } catch (error) {
    console.error('Approve Aadhaar error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
};

// Reject Aadhaar document
export const rejectAadhaar = async (req, res) => {
  try {
    const { id } = req.params;
    const { reason } = req.body;

    if (!reason) {
      return res.status(400).json({
        success: false,
        message: 'Rejection reason is required'
      });
    }

    const kyc = await TrainerKYC.findById(id);
    if (!kyc) {
      return res.status(404).json({
        success: false,
        message: 'KYC submission not found'
      });
    }

    kyc.aadhaarVerified = false;
    kyc.aadhaarRejected = true;
    kyc.aadhaarRejectionReason = reason;
    kyc.aadhaarVerificationDate = undefined;
    
    await kyc.save();

    res.json({
      success: true,
      message: 'Aadhaar document rejected',
      data: { kyc }
    });
  } catch (error) {
    console.error('Reject Aadhaar error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
};

// Approve PAN document
export const approvePAN = async (req, res) => {
  try {
    const { id } = req.params;

    const kyc = await TrainerKYC.findById(id);
    if (!kyc) {
      return res.status(404).json({
        success: false,
        message: 'KYC submission not found'
      });
    }

    kyc.panVerified = true;
    kyc.panRejected = false;
    kyc.panVerificationDate = new Date();
    kyc.panRejectionReason = undefined;
    
    await kyc.save();

    res.json({
      success: true,
      message: 'PAN document approved successfully',
      data: { kyc }
    });
  } catch (error) {
    console.error('Approve PAN error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
};

// Reject PAN document
export const rejectPAN = async (req, res) => {
  try {
    const { id } = req.params;
    const { reason } = req.body;

    if (!reason) {
      return res.status(400).json({
        success: false,
        message: 'Rejection reason is required'
      });
    }

    const kyc = await TrainerKYC.findById(id);
    if (!kyc) {
      return res.status(404).json({
        success: false,
        message: 'KYC submission not found'
      });
    }

    kyc.panVerified = false;
    kyc.panRejected = true;
    kyc.panRejectionReason = reason;
    kyc.panVerificationDate = undefined;
    
    await kyc.save();

    res.json({
      success: true,
      message: 'PAN document rejected',
      data: { kyc }
    });
  } catch (error) {
    console.error('Reject PAN error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
};

// Bulk approve KYC documents
export const bulkApproveKYC = async (req, res) => {
  try {
    const { kycIds } = req.body;

    if (!kycIds || !Array.isArray(kycIds) || kycIds.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'KYC IDs array is required'
      });
    }

    const result = await TrainerKYC.updateMany(
      { _id: { $in: kycIds } },
      {
        $set: {
          aadhaarVerified: true,
          panVerified: true,
          aadhaarRejected: false,
          panRejected: false,
          aadhaarVerificationDate: new Date(),
          panVerificationDate: new Date()
        },
        $unset: {
          aadhaarRejectionReason: "",
          panRejectionReason: ""
        }
      }
    );

    res.json({
      success: true,
      message: `Successfully approved ${result.modifiedCount} KYC submissions`,
      data: { modifiedCount: result.modifiedCount }
    });
  } catch (error) {
    console.error('Bulk approve KYC error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
}; 