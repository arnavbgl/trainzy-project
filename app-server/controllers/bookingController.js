import mongoose from 'mongoose';
import Booking from '../models/Booking.js';
import Trainer from '../models/Trainer.js';
import User from '../models/User.js';
import emailService from '../services/emailService.js';
import zoomService from '../services/zoomService.js';
import calendarService from '../services/calendarService.js';

// Create a new booking
export const createBooking = async (req, res) => {
  try {
    
    const {
      trainerId,
      sessionDate,
      timeSlot,
      timeSlots,
      numberOfSessions,
      location,
      service,
      sessionType,
      amount,
      paymentMethod,
      paymentStatus
    } = req.body;

    // Get Clerk user ID from auth middleware
    const clerkUserId = req.user?.id;
    
    if (!clerkUserId) {
      return res.status(401).json({
        success: false,
        message: 'User not authenticated'
      });
    }

    // Find or create user in MongoDB
    let user = await User.findOne({ clerkId: clerkUserId });
    
    if (!user) {
      // Create new user if doesn't exist
      user = new User({
        clerkId: clerkUserId,
        email: req.user.email,
        firstName: req.user.firstName,
        lastName: req.user.lastName,
        profileImageUrl: req.user.imageUrl,
        lastLogin: new Date()
      });
      await user.save();
    } else {
      // Update last login
      user.lastLogin = new Date();
      await user.save();
    }

    const userId = user._id;

    // Validate required fields
    const missingFields = [];
    if (!trainerId) missingFields.push('trainerId');
    if (!sessionDate) missingFields.push('sessionDate');  
    if (!timeSlot) missingFields.push('timeSlot');
    if (amount === undefined || amount === null || amount === '' || isNaN(amount)) missingFields.push('amount');
    
    if (missingFields.length > 0) {
      return res.status(400).json({
        success: false,
        message: `Missing required fields: ${missingFields.join(', ')}`
      });
    }

    // Verify trainer exists
    const trainer = await Trainer.findById(trainerId);
    if (!trainer) {
      return res.status(404).json({
        success: false,
        message: 'Trainer not found'
      });
    }

    // Check for time slot conflicts
    const bookingDate = new Date(sessionDate);
    const slotsToCheck = timeSlots || [timeSlot];
    
    // Check each time slot for conflicts
    for (const slot of slotsToCheck) {
      const existingBooking = await Booking.findOne({
        trainerId,
        sessionDate: {
          $gte: new Date(bookingDate.getFullYear(), bookingDate.getMonth(), bookingDate.getDate()),
          $lt: new Date(bookingDate.getFullYear(), bookingDate.getMonth(), bookingDate.getDate() + 1)
        },
        timeSlot: slot,
        status: { $in: ['pending', 'confirmed'] } // Only check non-cancelled/completed bookings
      });

      if (existingBooking) {
        return res.status(409).json({
          success: false,
          message: `Time slot ${slot} is already booked. Please choose different time slots.`,
          conflictingBooking: {
            date: existingBooking.sessionDate,
            timeSlot: existingBooking.timeSlot,
            status: existingBooking.status
          }
        });
      }
    }

    // Calculate fees - amount now represents total for all sessions
    const totalSessionsFee = parseFloat(amount);
    const sessions = numberOfSessions || 1;
    const sessionFee = totalSessionsFee / sessions; // Price per individual session
    const platformFeePercent = parseFloat(process.env.PLATFORM_FEE_PERCENT) || 0; // Default 0%
    const gstPercent = parseFloat(process.env.GST_PERCENT) || 18; // Default 18%
    
    const platformFee = Math.round(totalSessionsFee * (platformFeePercent / 100));
    const gst = Math.round(platformFee * (gstPercent / 100)); // GST is on platform fee
    const totalAmount = totalSessionsFee + platformFee + gst;

    // Map service to sessionType for booking model
    let mappedSessionType = sessionType || 'Individual';
    if (service === 'group') {
      mappedSessionType = 'Group';
    } else if (service === 'online') {
      mappedSessionType = 'Online';
    }

    // Create bookings - one for each session/time slot
    const slotsToBook = timeSlots || [timeSlot];
    const createdBookings = [];
    
    // Calculate individual session fees for distribution
    const platformFeePerSession = Math.round(platformFee / sessions);
    const gstPerSession = Math.round(gst / sessions);
    const totalAmountPerSession = sessionFee + platformFeePerSession + gstPerSession;
    
    // Calculate trainer platform fee based on service type
    let trainerPlatformFeeRate;
    if (service === 'online') {
      trainerPlatformFeeRate = 0.10; // 10% platform fee for online training
    } else if (service === 'personal') {
      trainerPlatformFeeRate = 0.05; // 5% platform fee for personal training
    } else {
      trainerPlatformFeeRate = 0.05; // Default 5% for other services (group, etc.)
    }
    const trainerPlatformFeePerSession = Math.round(sessionFee * trainerPlatformFeeRate);

    for (let i = 0; i < slotsToBook.length; i++) {
      const slot = slotsToBook[i];
      
      const booking = new Booking({
        userId,
        trainerId,
        sessionDate: new Date(sessionDate),
        timeSlot: slot,
        location: location || 'Online',
        sessionType: mappedSessionType,
        service: service || 'personal',
        paymentMethod: paymentMethod || 'online',
        amount: sessionFee,
        platformFee: platformFeePerSession,
        gst: gstPerSession,
        totalAmount: totalAmountPerSession,
        trainerPlatformFee: trainerPlatformFeePerSession,
        trainerPaymentStatus: 'pending',
        // status: paymentMethod === 'cash' ? 'confirmed' : 'pending', // COMMENTED OUT: Cash payment disabled
        status: 'pending', // All bookings start as pending now
        paymentStatus: paymentStatus || 'pending',
        notes: sessions > 1 ? `Session ${i + 1} of ${sessions}` : undefined
      });

      await booking.save();
      createdBookings.push(booking);
    }

    // Populate trainer and user info for all bookings
    const populatedBookings = await Promise.all(
      createdBookings.map(booking => 
        Booking.findById(booking._id)
          .populate('trainerId', 'name title specializations profileImage email phone')
          .populate('userId', 'firstName lastName email profileImageUrl phone')
      )
    );

    // Create Zoom meetings for online sessions
    if (service === 'online' && populatedBookings.length > 0) {
      for (let i = 0; i < populatedBookings.length; i++) {
        const booking = populatedBookings[i];
        
        try {
          // Prepare meeting data
          const sessionDateTime = new Date(booking.sessionDate);
          const [time, period] = booking.timeSlot.split(' ');
          const [hours, minutes] = time.split(':').map(Number);
          
          // Convert to 24-hour format
          let hour24 = hours;
          if (period === 'PM' && hours !== 12) {
            hour24 += 12;
          } else if (period === 'AM' && hours === 12) {
            hour24 = 0;
          }
          
          // Set the start time in IST
          sessionDateTime.setHours(hour24, minutes || 0, 0, 0);
          
          // Convert to UTC for Zoom API (IST is UTC+5:30)
          const startTimeUTC = new Date(sessionDateTime.getTime() - (5.5 * 60 * 60 * 1000));
          
          const meetingData = {
            topic: `Fitness Session - ${booking.trainerId.name} & ${booking.userId.firstName} ${booking.userId.lastName}`,
            startTime: startTimeUTC.toISOString(),
            duration: 60,
            agenda: `Personal fitness training session\nTrainer: ${booking.trainerId.name}\nClient: ${booking.userId.firstName} ${booking.userId.lastName}`,
            trainerEmail: booking.trainerId.email,
            clientEmail: booking.userId.email,
            trainerName: booking.trainerId.name,
            clientName: `${booking.userId.firstName} ${booking.userId.lastName}`
          };

          const zoomResult = await zoomService.createMeeting(meetingData);
          
          if (zoomResult.success) {
            // Update booking with Zoom meeting details
            await Booking.findByIdAndUpdate(booking._id, {
              zoomMeeting: {
                meetingId: zoomResult.meeting.id,
                joinUrl: zoomResult.meeting.joinUrl,
                startUrl: zoomResult.meeting.startUrl,
                meetingPassword: zoomResult.meeting.meetingPassword,
                hostEmail: booking.trainerId.email
              }
            });
            
            // Update the populated booking object for email
            booking.zoomMeeting = {
              meetingId: zoomResult.meeting.id,
              joinUrl: zoomResult.meeting.joinUrl,
              startUrl: zoomResult.meeting.startUrl,
              meetingPassword: zoomResult.meeting.meetingPassword,
              hostEmail: booking.trainerId.email
            };
            
            console.log(`✅ Zoom meeting created for booking ${booking._id}:`, zoomResult.meeting.id);
          } else {
            console.log(`⚠️ Failed to create Zoom meeting for booking ${booking._id}:`, zoomResult.message);
          }
        } catch (zoomError) {
          console.error(`❌ Zoom meeting creation error for booking ${booking._id}:`, zoomError);
        }
      }
    }

    // Send booking confirmation emails for the first booking (representative)
    if (populatedBookings.length > 0) {
      const firstBooking = populatedBookings[0];
      const emailData = {
        userName: `${firstBooking.userId.firstName} ${firstBooking.userId.lastName}`,
        userEmail: firstBooking.userId.email,
        userPhone: firstBooking.userId.phone,
        trainerName: firstBooking.trainerId.name,
        trainerEmail: firstBooking.trainerId.email,
        sessionDate: firstBooking.sessionDate,
        timeSlot: firstBooking.timeSlot,
        serviceType: mappedSessionType,
        location: firstBooking.location,
        totalAmount: totalAmount,
        sessionFee: sessionFee,
        bookingId: firstBooking._id.toString(),
        // Add Zoom meeting details for online sessions
        zoomMeeting: firstBooking.zoomMeeting || null,
        isOnlineSession: service === 'online'
      };

      // Send emails asynchronously (don't wait for completion)
      emailService.sendBookingConfirmationEmails(emailData)
        .then(result => {
          console.log('📧 Email notification result:', result);
        })
        .catch(error => {
          console.error('📧 Email notification error:', error);
        });
    }

    const sessionText = sessions === 1 ? 'session' : 'sessions';
    res.status(201).json({
      success: true,
      data: sessions === 1 ? populatedBookings[0] : populatedBookings,
      bookingCount: sessions,
      message: paymentMethod === 'cash' 
        ? `${sessions} ${sessionText} confirmed! You can pay in cash during your sessions.`
        : `${sessions} ${sessionText} created successfully`
    });

  } catch (error) {
    console.error('Create booking error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to create booking',
      error: error.message
    });
  }
};

// Get user's bookings
export const getUserBookings = async (req, res) => {
  try {
    const clerkUserId = req.user?.id;
    
    if (!clerkUserId) {
      return res.status(401).json({
        success: false,
        message: 'User not authenticated'
      });
    }

    // Find user in MongoDB
    const user = await User.findOne({ clerkId: clerkUserId });
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }
    console.log("user", user);

    // const trainer = await Trainer.findOne({ userId: new mongoose.Types.ObjectId(user._id)});
    // console.log("trainer", trainer);
    // if (!trainer) {
    //   const bookings = await Booking.find({ userId: new mongoose.Types.ObjectId(user._id) })
    //   .populate('trainerId', 'name expertise profilePicture')  // Only select these trainer fields
    //   .populate('userId', 'name email profilePicture')         // Add user info as well
    //   .sort({ sessionDate: -1 })
    //   .lean();
    //   return res.json({
    //     success: true,
    //     data: bookings
    //   });
    // }

    const bookings = await Booking.find({ userId: new mongoose.Types.ObjectId(user._id) })
    .populate('trainerId', 'name userId phone title specializations profileImage')  // Include phone and other trainer fields
    .populate('userId', 'firstName lastName email profileImageUrl')         // Add user info as well
    .sort({ sessionDate: -1 })
    .lean();

    
    res.json({
      success: true,
      data: bookings
    });

  } catch (error) {
    console.error('Get user bookings error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch bookings'
    });
  }
};

// Get booking by ID
export const getBookingById = async (req, res) => {
  try {
    const { id } = req.params;
    const clerkUserId = req.user?.id;
    
    if (!clerkUserId) {
      return res.status(401).json({
        success: false,
        message: 'User not authenticated'
      });
    }

    // Find user in MongoDB
    const user = await User.findOne({ clerkId: clerkUserId });
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    const booking = await Booking.findOne({ _id: id, userId: user._id })
      .populate('trainerId', 'name title specializations profileImage')
      .populate('userId', 'firstName lastName email profileImageUrl');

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
    console.error('Get booking by ID error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch booking'
    });
  }
};

// Update booking status
export const updateBookingStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;
    const clerkUserId = req.user?.id;
    
    if (!clerkUserId) {
      return res.status(401).json({
        success: false,
        message: 'User not authenticated'
      });
    }

    // Find user in MongoDB
    const user = await User.findOne({ clerkId: clerkUserId });
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    const validStatuses = ['pending', 'confirmed', 'completed', 'cancelled'];
    if (!validStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid status'
      });
    }

    const booking = await Booking.findOneAndUpdate(
      { _id: id, userId: user._id },
      { status },
      { new: true }
    ).populate('trainerId', 'name title specializations profileImage')
     .populate('userId', 'firstName lastName email profileImageUrl');

    if (!booking) {
      return res.status(404).json({
        success: false,
        message: 'Booking not found'
      });
    }

    res.json({
      success: true,
      data: booking,
      message: `Booking ${status} successfully`
    });

  } catch (error) {
    console.error('Update booking status error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update booking status'
    });
  }
};

// Submit rating and review for a completed booking
export const submitBookingReview = async (req, res) => {
  try {
    const { id } = req.params;
    const { rating, review } = req.body;
    const clerkUserId = req.user?.id;
    
    console.log('🎯 BACKEND: submitBookingReview called');
    console.log('🎯 BACKEND: Booking ID:', id);
    console.log('🎯 BACKEND: Rating:', rating);
    console.log('🎯 BACKEND: Review:', review);
    console.log('🎯 BACKEND: User ID:', clerkUserId);
    
    if (!clerkUserId) {
      return res.status(401).json({
        success: false,
        message: 'User not authenticated'
      });
    }

    // Find user in MongoDB
    const user = await User.findOne({ clerkId: clerkUserId });
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    // Validate rating
    if (!rating || rating < 1 || rating > 5) {
      return res.status(400).json({
        success: false,
        message: 'Rating must be between 1 and 5'
      });
    }

    // Validate review length
    if (review && review.length > 1000) {
      return res.status(400).json({
        success: false,
        message: 'Review must be less than 1000 characters'
      });
    }

    // Find booking and verify it belongs to user
    const booking = await Booking.findOne({ _id: id, userId: user._id });
    if (!booking) {
      return res.status(404).json({
        success: false,
        message: 'Booking not found'
      });
    }

    // Update booking with rating and review
    const updatedBooking = await Booking.findByIdAndUpdate(
      id,
      { 
        rating: parseInt(rating),
        review: review || ''
      },
      { new: true }
    ).populate('trainerId', 'name title specializations profileImage')
     .populate('userId', 'firstName lastName email profileImageUrl');

    // Update trainer's average rating
    await updateTrainerRating(booking.trainerId);

    console.log('🎯 BACKEND: Review successfully saved to database');
    console.log('🎯 BACKEND: Updated booking rating:', updatedBooking.rating);
    console.log('🎯 BACKEND: Updated booking review:', updatedBooking.review);

    res.json({
      success: true,
      data: updatedBooking,
      message: 'Review submitted successfully'
    });

  } catch (error) {
    console.error('Submit booking review error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to submit review'
    });
  }
};

// Helper function to update trainer's average rating
const updateTrainerRating = async (trainerId) => {
  try {
    // Get all bookings with ratings for this trainer (removed 'completed' status requirement)
    const bookingsWithRatings = await Booking.find({
      trainerId,
      rating: { $exists: true, $ne: null }
    });

    console.log(`🎯 RATING UPDATE: Found ${bookingsWithRatings.length} rated bookings for trainer ${trainerId}`);

    if (bookingsWithRatings.length === 0) {
      // Reset rating to 0 if no ratings
      await Trainer.findByIdAndUpdate(trainerId, {
        rating: 0,
        totalReviews: 0
      });
      console.log('🎯 RATING UPDATE: Reset trainer rating to 0 (no reviews)');
      return;
    }

    // Calculate average rating
    const ratings = bookingsWithRatings.map(b => b.rating);
    const totalRating = ratings.reduce((sum, rating) => sum + rating, 0);
    const averageRating = Math.round((totalRating / bookingsWithRatings.length) * 10) / 10;

    console.log(`🎯 RATING UPDATE: Individual ratings: [${ratings.join(', ')}]`);
    console.log(`🎯 RATING UPDATE: Calculated average: ${averageRating}`);

    // Update trainer with new average rating and review count
    await Trainer.findByIdAndUpdate(trainerId, {
      rating: averageRating,
      totalReviews: bookingsWithRatings.length
    });

    console.log(`🎯 RATING UPDATE: Updated trainer ${trainerId} - Rating: ${averageRating}, Reviews: ${bookingsWithRatings.length}`);

  } catch (error) {
    console.error('Error updating trainer rating:', error);
  }
};

// Get available time slots for a trainer on a specific date
export const getAvailableTimeSlots = async (req, res) => {
  try {
    const { trainerId, date } = req.query;
    
    if (!trainerId || !date) {
      return res.status(400).json({
        success: false,
        message: 'trainerId and date are required'
      });
    }

    // Verify trainer exists
    const trainer = await Trainer.findById(trainerId);
    if (!trainer) {
      return res.status(404).json({
        success: false,
        message: 'Trainer not found'
      });
    }

    const queryDate = new Date(date);
    
    // Check if the requested date is blocked by trainer
    const dayOfWeek = queryDate.toLocaleDateString('en-US', { weekday: 'long' }).toLowerCase();
    
    // Check if trainer has blocked this specific day of the week
    if (trainer.blockedDays && trainer.blockedDays.includes(dayOfWeek)) {
      return res.json({
        success: true,
        data: {
          date: queryDate,
          trainerId,
          allTimeSlots: [],
          availableSlots: [],
          bookedSlots: [],
          totalSlots: 0,
          availableCount: 0,
          message: `Trainer is not available on ${dayOfWeek}s`
        }
      });
    }
    
    // Check if trainer has blocked this specific date
    if (trainer.blockedDates && trainer.blockedDates.length > 0) {
      const isDateBlocked = trainer.blockedDates.some(blockedDate => {
        const blocked = new Date(blockedDate);
        return blocked.toDateString() === queryDate.toDateString();
      });
      
      if (isDateBlocked) {
        return res.json({
          success: true,
          data: {
            date: queryDate,
            trainerId,
            allTimeSlots: [],
            availableSlots: [],
            bookedSlots: [],
            totalSlots: 0,
            availableCount: 0,
            message: 'Trainer is not available on this date'
          }
        });
      }
    }
    
    // Check if this day is in trainer's working days
    if (trainer.workingDays && trainer.workingDays.length > 0 && !trainer.workingDays.includes(dayOfWeek)) {
      return res.json({
        success: true,
        data: {
          date: queryDate,
          trainerId,
          allTimeSlots: [],
          availableSlots: [],
          bookedSlots: [],
          totalSlots: 0,
          availableCount: 0,
          message: `Trainer doesn't work on ${dayOfWeek}s`
        }
      });
    }
    
    // Get all booked time slots for this trainer on this date
    const bookedSlots = await Booking.find({
      trainerId,
      sessionDate: {
        $gte: new Date(queryDate.getFullYear(), queryDate.getMonth(), queryDate.getDate()),
        $lt: new Date(queryDate.getFullYear(), queryDate.getMonth(), queryDate.getDate() + 1)
      },
      status: { $in: ['pending', 'confirmed'] }
    }).select('timeSlot');

    const bookedTimeSlots = bookedSlots.map(booking => booking.timeSlot);

    // Use trainer's available times, fallback to default if not set
    const defaultTimeSlots = [
      '6:00 AM', '7:00 AM', '8:00 AM', '9:00 AM', '10:00 AM', '11:00 AM',
      '12:00 PM', '1:00 PM', '2:00 PM', '3:00 PM', '4:00 PM',
      '5:00 PM', '6:00 PM', '7:00 PM', '8:00 PM', '9:00 PM'
    ];
    
    const allTimeSlots = trainer.availableTimes && trainer.availableTimes.length > 0 
      ? trainer.availableTimes 
      : defaultTimeSlots;

    // Filter out booked slots
    const availableTimeSlots = allTimeSlots.filter(slot => !bookedTimeSlots.includes(slot));

    res.json({
      success: true,
      data: {
        date: queryDate,
        trainerId,
        allTimeSlots: allTimeSlots,
        availableSlots: availableTimeSlots,
        bookedSlots: bookedTimeSlots,
        totalSlots: allTimeSlots.length,
        availableCount: availableTimeSlots.length
      }
    });

  } catch (error) {
    console.error('Get available time slots error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get available time slots',
      error: error.message
    });
  }
};

// Get trainer availability for date range (to filter out blocked days in frontend)
export const getTrainerAvailability = async (req, res) => {
  try {
    console.log('🗓️ getTrainerAvailability called with query:', req.query);
    const { trainerId, startDate, endDate } = req.query;
    
    if (!trainerId) {
      console.log('🗓️ Error: trainerId is missing');
      return res.status(400).json({
        success: false,
        message: 'trainerId is required'
      });
    }

    console.log('🗓️ Looking for trainer with ID:', trainerId);
    // Verify trainer exists
    const trainer = await Trainer.findById(trainerId);
    console.log('🗓️ Trainer found:', trainer ? 'Yes' : 'No');
    if (!trainer) {
      return res.status(404).json({
        success: false,
        message: 'Trainer not found'
      });
    }

    const start = startDate ? new Date(startDate) : new Date();
    const end = endDate ? new Date(endDate) : new Date(Date.now() + 14 * 24 * 60 * 60 * 1000); // 14 days from now

    const availableDates = [];
    const blockedDates = [];
    
    // Generate date range
    for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
      const currentDate = new Date(d);
      const dayOfWeek = currentDate.toLocaleDateString('en-US', { weekday: 'long' }).toLowerCase();
      
      let isAvailable = true;
      let reason = '';
      
      // Check if day of week is blocked
      if (trainer.blockedDays && trainer.blockedDays.includes(dayOfWeek)) {
        isAvailable = false;
        reason = `Trainer doesn't work on ${dayOfWeek}s`;
      }
      
      // Check if specific date is blocked
      if (isAvailable && trainer.blockedDates && trainer.blockedDates.length > 0) {
        const isDateBlocked = trainer.blockedDates.some(blockedDate => {
          const blocked = new Date(blockedDate);
          return blocked.toDateString() === currentDate.toDateString();
        });
        
        if (isDateBlocked) {
          isAvailable = false;
          reason = 'Trainer is not available on this date';
        }
      }
      
      // Check if day is in working days
      if (isAvailable && trainer.workingDays && trainer.workingDays.length > 0 && !trainer.workingDays.includes(dayOfWeek)) {
        isAvailable = false;
        reason = `Trainer doesn't work on ${dayOfWeek}s`;
      }
      
      const dateInfo = {
        date: currentDate.toISOString().split('T')[0],
        dayOfWeek: dayOfWeek,
        isAvailable: isAvailable,
        reason: reason
      };
      
      if (isAvailable) {
        availableDates.push(dateInfo);
      } else {
        blockedDates.push(dateInfo);
      }
    }

    res.json({
      success: true,
      data: {
        trainerId,
        startDate: start,
        endDate: end,
        availableDates,
        blockedDates,
        trainerSettings: {
          blockedDays: trainer.blockedDays || [],
          workingDays: trainer.workingDays || [],
          blockedDates: trainer.blockedDates || []
        }
      }
    });

  } catch (error) {
    console.error('🗓️ Get trainer availability error:', error);
    console.error('🗓️ Error stack:', error.stack);
    res.status(500).json({
      success: false,
      message: 'Failed to get trainer availability',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};