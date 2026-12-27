import express from 'express';
import { 
  createBooking, 
  getUserBookings,
  getBookingById,
  submitBookingReview,
  getAvailableTimeSlots,
  getTrainerAvailability
} from '../controllers/bookingController.js';
// COMMENTED OUT IMPORTS - UNUSED BY FRONTEND
// import { updateBookingStatus } from '../controllers/bookingController.js';
import { requireAuth } from '../middleware/auth.js';

const router = express.Router();

// Apply authentication to all booking routes
router.use(requireAuth);

// Create a new booking
router.post('/', createBooking);

// Get user's bookings
router.get('/', getUserBookings);

// Get available time slots for a trainer on a specific date (MUST be before /:id route)
router.get('/available-slots', getAvailableTimeSlots);

// Get trainer availability for date range (MUST be before /:id route)
router.get('/trainer-availability', getTrainerAvailability);

// Get booking by ID (needed for review page)
router.get('/:id', getBookingById);

// Submit rating and review for completed booking
router.put('/:id/review', submitBookingReview);

// COMMENTED OUT - UNUSED BY FRONTEND
// Update booking status
// router.put('/:id/status', updateBookingStatus);

export default router;