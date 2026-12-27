import Trainer from '../models/Trainer.js';
import mongoose from 'mongoose';
import Booking from '../models/Booking.js'; // Added import for Booking

// Get nearby trainers
export const getNearbyTrainers = async (req, res) => {
  try {
    // Get location, pagination, and filter parameters from query
    const { 
      latitude, 
      longitude, 
      radius = 10, 
      page = 1, 
      limit = 5,
      specialization,
      serviceType,
      minRate,
      maxRate,
      filters // JSON string of active filters from frontend
    } = req.query;
    
    // Use provided coordinates or default to Delhi
    const lat = parseFloat(latitude) || 28.623706; // Delhi latitude
    const lng = parseFloat(longitude) || 77.396024; // Delhi longitude
    const searchRadius = parseFloat(radius) * 1000; // Convert km to meters
    
    // Parse pagination parameters
    const pageNum = parseInt(page, 10);
    const limitNum = parseInt(limit, 10);
    const skip = (pageNum - 1) * limitNum;
    
    // Parse filters from frontend
    let activeFilters = [];
    if (filters) {
      try {
        activeFilters = JSON.parse(filters);
      } catch (e) {
        console.log('Failed to parse filters:', e);
      }
    }
    
    console.log(`Searching for trainers near lat: ${lat}, lng: ${lng}, radius: ${searchRadius}m, page: ${pageNum}, limit: ${limitNum}, filters:`, activeFilters);
    
    // Build filter conditions
    const buildFilterConditions = () => {
      const conditions = { 
        isActive: true,
        portfolioStatus: 'approved' // Only show approved trainers
      };
      
      // Handle specialization filter
      if (specialization && specialization !== 'all') {
        conditions.$or = [
          { specialization: { $regex: new RegExp(specialization, 'i') } },
          { specializations: { $elemMatch: { $regex: new RegExp(specialization, 'i') } } }
        ];
      }
      
      // Handle rate filters
      if (minRate || maxRate) {
        conditions.hourlyRate = {};
        if (minRate) conditions.hourlyRate.$gte = parseFloat(minRate);
        if (maxRate) conditions.hourlyRate.$lte = parseFloat(maxRate);
      }
      
      // Handle active filters from frontend
      if (activeFilters && activeFilters.length > 0) {
        const filterConditions = [];
        
        activeFilters.forEach(filter => {
          if (filter.type === 'specialization') {
            filterConditions.push({
              $or: [
                { specialization: { $regex: new RegExp(filter.value, 'i') } },
                { specializations: { $elemMatch: { $regex: new RegExp(filter.value, 'i') } } }
              ]
            });
          } else if (filter.type === 'service') {
            // Handle service type filters
            filterConditions.push({
              [`services.${filter.value}.enabled`]: true
            });
          }
        });
        
        if (filterConditions.length > 0) {
          conditions.$and = filterConditions;
        }
      }
      
      return conditions;
    };
    
    // Get trainers using MongoDB's $geoNear aggregation for efficient distance calculation
    let trainers;
    let totalCount;
    
    try {
      const filterConditions = buildFilterConditions();
      
      // First, get the total count for pagination
      const countResult = await Trainer.aggregate([
        {
          $geoNear: {
            near: {
              type: 'Point',
              coordinates: [lng, lat]
            },
            distanceField: 'distance',
            maxDistance: searchRadius,
            spherical: true,
            query: filterConditions
          }
        },
        {
          $count: "total"
        }
      ]);
      
      totalCount = countResult.length > 0 ? countResult[0].total : 0;
      
      // Get paginated trainers
      trainers = await Trainer.aggregate([
        {
          $geoNear: {
            near: {
              type: 'Point',
              coordinates: [lng, lat] // MongoDB uses [longitude, latitude] order
            },
            distanceField: 'distance', // This will contain the calculated distance in meters
            maxDistance: searchRadius, // Search radius in meters
            spherical: true,
            query: filterConditions, // Apply filters here
            distanceMultiplier: 0.001 // Convert meters to kilometers
          }
        },
        {
          $lookup: {
            from: 'users', // Collection name for User model
            localField: 'userId',
            foreignField: '_id',
            as: 'userId',
            pipeline: [
              {
                $project: {
                  firstName: 1,
                  lastName: 1,
                  profileImageUrl: 1
                }
              }
            ]
          }
        },
        {
          $unwind: '$userId' // Convert array to object
        },
        {
          $project: {
            __v: 0 // Exclude version field
          }
        },
        {
          $skip: skip
        },
        {
          $limit: limitNum
        }
      ]);
    } catch (locationError) {
      console.log('Location-based aggregation failed, falling back to regular query:', locationError.message);
      
      const filterConditions = buildFilterConditions();
      
      // Fallback: get total count without distance calculation
      totalCount = await Trainer.countDocuments(filterConditions);
      
      // Fallback: get paginated active trainers without distance calculation
      trainers = await Trainer.find(filterConditions)
        .populate('userId', 'firstName lastName profileImageUrl')
        .select('-__v')
        .skip(skip)
        .limit(limitNum)
        .lean();
      
      // Add distance as null for fallback results
      trainers = trainers.map(trainer => ({
        ...trainer,
        distance: null
      }));
    }

    // Transform the data to match frontend expectations
    const transformedTrainers = trainers.map(trainer => ({
      id: trainer._id,
      _id: trainer._id,
      name: `${trainer.name}`,
      firstName: trainer.userId.firstName,
      lastName: trainer.userId.lastName,
      profilePicture: trainer.userId.profileImageUrl || trainer.profileImage,
      specialization: trainer.specializations?.[0] || trainer.specialization,
      specializations: trainer.specializations || [],
      bio: trainer.bio,
      listingImage: trainer.listingImage,
      description: trainer.bio,
      experience: trainer.experience || `${trainer.experienceYears}+ years`,
      rating: trainer.rating || 4.0,
      reviews: trainer.totalReviews || trainer.happyClients || 0,
      certifications: trainer.certifications || [],
      availability: trainer.availability || trainer.availableTimes || [],
      availableSlots: trainer.availableTimes || trainer.availability || [],
      
      // Include services from UpdatePortfolio structure
      services: trainer.services || {
        personal: { enabled: false, price: trainer.hourlyRate || '1500' },
        group: { enabled: false, price: Math.floor((trainer.hourlyRate || 1500) * 0.6).toString() },
        online: { enabled: false, price: Math.floor((trainer.hourlyRate || 1500) * 0.8).toString() }
      },
      
      // Additional fields from portfolio
      title: trainer.title,
      city: trainer.city,
      location: trainer.city,
      happyClients: trainer.happyClients,
      achievements: trainer.achievements || [],
      website: trainer.website,
      // Gym info for listing (if present in Trainer model)
      gymInfo: trainer.gymInfo ? {
        name: trainer.gymInfo.name || '',
        address: trainer.gymInfo.address || '',
        coordinates: trainer.gymInfo.coordinates ? {
          lat: String(trainer.gymInfo.coordinates.lat || ''),
          lng: String(trainer.gymInfo.coordinates.lng || ''),
        } : undefined,
        membershipRequired: !!trainer.gymInfo.membershipRequired,
        membershipDetails: trainer.gymInfo.membershipDetails || ''
      } : undefined,
      
      // Booking status
      bookingfull: trainer.bookingfull || false,
      
      // Distance is already calculated by MongoDB and rounded to 1 decimal
      distance: trainer.distance ? Math.round(trainer.distance * 10) / 10 : trainer.distance
    }));

    // Calculate pagination metadata
    const totalPages = Math.ceil(totalCount / limitNum);
    const hasNextPage = pageNum < totalPages;
    const hasPrevPage = pageNum > 1;

    res.json({
      success: true,
      data: transformedTrainers,
      pagination: {
        currentPage: pageNum,
        totalPages,
        totalCount,
        hasNextPage,
        hasPrevPage,
        limit: limitNum
      }
    });
  } catch (error) {
    console.error('Get nearby trainers error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch trainers'
    });
  }
};

// Get trainer by ID
export const getTrainerById = async (req, res) => {
  try {
    const { id } = req.params;

    // Get trainer details (using MongoDB ObjectId) and populate user info
    // Only return approved trainers
    let trainer = await Trainer.findOne({ 
      _id: id, 
      isActive: true, 
      portfolioStatus: 'approved' 
    })
      .populate('userId', 'firstName lastName profileImageUrl') // Only safe user fields
      .select('-phone -email -instagram -youtube'); // Exclude sensitive personal info but include bookingfull

    if (!trainer) {
      return res.status(404).json({
        success: false,
        message: 'Trainer not found or not approved'
      });
    }

    res.json({
      success: true,
      data: trainer
    });
  } catch (error) {
    console.error('Get trainer by ID error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch trainer'
    });
  }
};

// Create trainer profile
export const createTrainerProfile = async (req, res) => {
  try {
    const { userId, specialization, experienceYears, hourlyRate, bio, certifications, availability } = req.body;

    const trainer = new Trainer({
      _id: userId, // Use user's ID as trainer's ID to avoid confusion
      userId,
      specialization,
      experienceYears,
      hourlyRate,
      bio,
      certifications,
      availability
    });

    await trainer.save();

    const populatedTrainer = await Trainer.findById(trainer._id)
      .populate('userId', 'firstName lastName email profileImageUrl')
      .select('-__v');

    res.status(201).json({
      success: true,
      data: populatedTrainer
    });
  } catch (error) {
    console.error('Create trainer profile error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to create trainer profile'
    });
  }
};

// Update trainer profile
export const updateTrainerProfile = async (req, res) => {
  try {
    const { id } = req.params;
    const updateData = req.body;

    const trainer = await Trainer.findByIdAndUpdate(
      id,
      updateData,
      { new: true, runValidators: true }
    )
      .populate('userId', 'firstName lastName email profileImageUrl')
      .select('-__v');

    if (!trainer) {
      return res.status(404).json({
        success: false,
        message: 'Trainer not found'
      });
    }

    res.json({
      success: true,
      data: trainer
    });
  } catch (error) {
    console.error('Update trainer profile error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update trainer profile'
    });
  }
};

// Get trainer reviews/testimonials
export const getTrainerReviews = async (req, res) => {
  try {
    const { id } = req.params;
    
    if (!id) {
      return res.status(400).json({
        success: false,
        message: 'Trainer ID is required'
      });
    }

    // Find all bookings with reviews for this trainer
    const reviews = await Booking.find({
      trainerId: id,
      review: { $exists: true, $ne: '' },
      rating: { $exists: true, $ne: null }
    })
    .populate('userId', 'firstName lastName profileImageUrl')
    .sort({ updatedAt: -1 })
    .select('rating review userId updatedAt');

    // Format reviews for frontend
    const formattedReviews = reviews.map(booking => ({
      id: booking._id,
      name: `${booking.userId?.firstName || ''} ${booking.userId?.lastName || ''}`.trim() || 'Anonymous',
      text: booking.review,
      rating: booking.rating,
      avatar: booking.userId?.profileImageUrl || `https://ui-avatars.com/api/?name=${encodeURIComponent((booking.userId?.firstName || '') + ' ' + (booking.userId?.lastName || ''))}&background=random`,
      date: booking.updatedAt
    }));

    res.json({
      success: true,
      data: formattedReviews,
      total: formattedReviews.length
    });

  } catch (error) {
    console.error('Get trainer reviews error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch reviews'
    });
  }
};

// Get trainer's selected feedback for profile display
export const getTrainerSelectedFeedback = async (req, res) => {
  try {
    const { id } = req.params;
    
    if (!id) {
      return res.status(400).json({
        success: false,
        message: 'Trainer ID is required'
      });
    }

    // Find the trainer to get their selected feedback
    const trainer = await Trainer.findById(id).select('selectedFeedback');
    
    if (!trainer) {
      return res.status(404).json({
        success: false,
        message: 'Trainer not found'
      });
    }

    // If no selected feedback, return empty array
    if (!trainer.selectedFeedback || trainer.selectedFeedback.length === 0) {
      return res.json({
        success: true,
        data: [],
        total: 0
      });
    }

    // Find the selected bookings with reviews
    const selectedReviews = await Booking.find({
      _id: { $in: trainer.selectedFeedback },
      $or: [
        { review: { $exists: true, $ne: '' } },
        { rating: { $exists: true, $ne: null } }
      ]
    })
    .populate('userId', 'firstName lastName profileImageUrl')
    .sort({ updatedAt: -1 })
    .select('rating review userId updatedAt');

    // Format reviews for frontend
    const formattedReviews = selectedReviews.map(booking => ({
      id: booking._id,
      name: `${booking.userId?.firstName || ''} ${booking.userId?.lastName || ''}`.trim() || 'Anonymous',
      text: booking.review || '',
      rating: booking.rating || 0,
      avatar: booking.userId?.profileImageUrl || `https://ui-avatars.com/api/?name=${encodeURIComponent((booking.userId?.firstName || '') + ' ' + (booking.userId?.lastName || ''))}&background=random`,
      date: booking.updatedAt
    }));

    res.json({
      success: true,
      data: formattedReviews,
      total: formattedReviews.length
    });

  } catch (error) {
    console.error('Get trainer selected feedback error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch selected feedback'
    });
  }
};
