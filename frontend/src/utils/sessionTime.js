// Utility functions for session time management

/**
 * Check if a session is currently active (within the allowed time window)
 * @param {Date} sessionDate - The date of the session
 * @param {string} timeSlot - The time slot (e.g., "10:00 AM")
 * @param {number} bufferMinutes - Buffer time in minutes (default: 10 minutes before and after)
 * @returns {Object} - { canJoin: boolean, status: string, timeUntilSession: number }
 */
export const getSessionStatus = (sessionDate, timeSlot, bufferMinutes = 10) => {
  const now = new Date();
  
  // Parse the session date and time
  const sessionDateTime = new Date(sessionDate);
  const [time, period] = timeSlot.split(' ');
  const [hours, minutes] = time.split(':').map(Number);
  
  // Convert to 24-hour format
  let hour24 = hours;
  if (period === 'PM' && hours !== 12) {
    hour24 += 12;
  } else if (period === 'AM' && hours === 12) {
    hour24 = 0;
  }
  
  // Set the exact session time
  sessionDateTime.setHours(hour24, minutes || 0, 0, 0);
  
  // Calculate buffer times
  const sessionStart = new Date(sessionDateTime.getTime() - (bufferMinutes * 60 * 1000));
  const sessionEnd = new Date(sessionDateTime.getTime() + (60 * 60 * 1000) + (bufferMinutes * 60 * 1000)); // 1 hour session + buffer
  
  // Time calculations
  const timeUntilSession = Math.floor((sessionDateTime.getTime() - now.getTime()) / (1000 * 60)); // minutes
  const timeUntilStart = Math.floor((sessionStart.getTime() - now.getTime()) / (1000 * 60)); // minutes
  
  // Determine status
  if (now < sessionStart) {
    // Too early - session hasn't started yet
    return {
      canJoin: false,
      status: 'upcoming',
      timeUntilSession: timeUntilSession,
      timeUntilStart: timeUntilStart,
      message: `Session starts in ${timeUntilSession} minutes`
    };
  } else if (now >= sessionStart && now <= sessionEnd) {
    // Session is active or within buffer time
    if (now < sessionDateTime) {
      return {
        canJoin: true,
        status: 'starting_soon',
        timeUntilSession: timeUntilSession,
        timeUntilStart: 0,
        message: `Session starts in ${timeUntilSession} minutes - You can join now`
      };
    } else if (now <= new Date(sessionDateTime.getTime() + (60 * 60 * 1000))) {
      return {
        canJoin: true,
        status: 'active',
        timeUntilSession: 0,
        timeUntilStart: 0,
        message: 'Session is active now'
      };
    } else {
      return {
        canJoin: true,
        status: 'ending_soon',
        timeUntilSession: 0,
        timeUntilStart: 0,
        message: 'Session is ending soon'
      };
    }
  } else {
    // Session has ended
    return {
      canJoin: false,
      status: 'ended',
      timeUntilSession: 0,
      timeUntilStart: 0,
      message: 'Session has ended'
    };
  }
};

/**
 * Format time until session in a human-readable way
 * @param {number} minutes - Minutes until session
 * @returns {string} - Formatted time string
 */
export const formatTimeUntilSession = (minutes) => {
  if (minutes <= 0) return 'Now';
  
  if (minutes < 60) {
    return `${minutes} minute${minutes !== 1 ? 's' : ''}`;
  }
  
  const hours = Math.floor(minutes / 60);
  const remainingMinutes = minutes % 60;
  
  if (remainingMinutes === 0) {
    return `${hours} hour${hours !== 1 ? 's' : ''}`;
  }
  
  return `${hours}h ${remainingMinutes}m`;
};

/**
 * Check if today is the session date
 * @param {Date} sessionDate - The session date
 * @returns {boolean} - True if session is today
 */
export const isToday = (sessionDate) => {
  const today = new Date();
  const session = new Date(sessionDate);
  
  return today.toDateString() === session.toDateString();
};

/**
 * Get the status color for UI display
 * @param {string} status - The session status
 * @returns {string} - CSS color class
 */
export const getStatusColor = (status) => {
  switch (status) {
    case 'upcoming':
      return 'text-gray-500 bg-gray-100';
    case 'starting_soon':
      return 'text-yellow-700 bg-yellow-100';
    case 'active':
      return 'text-green-700 bg-green-100';
    case 'ending_soon':
      return 'text-orange-700 bg-orange-100';
    case 'ended':
      return 'text-red-700 bg-red-100';
    default:
      return 'text-gray-500 bg-gray-100';
  }
};
