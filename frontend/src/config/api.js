// API Configuration
const API_CONFIG = {
  BASE_URL: process.env.REACT_APP_API_URL || 'http://localhost:5001',
  ENDPOINTS: {
    // Auth endpoints
    LOGIN: '/api/auth/login',
    VERIFY_OTP: '/api/auth/verify-otp',
    GOOGLE_LOGIN: '/api/auth/google/token',
    LOGOUT: '/api/auth/logout',
    TRACK_LOGIN: '/api/auth/track-login',
    BECOME_TRAINER: '/api/auth/become-trainer',
    
    // User endpoints
    PROFILE: '/api/auth/profile',
    USER_PROFILE: '/api/profile',
    UPDATE_USER_PROFILE: '/api/profile',
    NEARBY_TRAINERS: '/api/trainers/nearby',
    TRAINER_BY_ID: '/api/trainers',
    
    // Trainer endpoints
    TRAINER_DASHBOARD: '/api/trainer/dashboard',
    TRAINER_DASHBOARD_DATA: '/api/trainer/dashboard',
    TRAINER_UPCOMING_SESSIONS: '/api/trainer/sessions/upcoming',
    TRAINER_SESSION_HISTORY: '/api/trainer/sessions/history',
    TRAINER_CLIENTS: '/api/trainer/clients',
    TRAINER_EARNINGS: '/api/trainer/earnings',
    TRAINER_UPDATE_BASIC_DETAILS: '/api/trainer/basic-details',
    TRAINER_PROFILE_DATA: '/api/trainer/profile-data',
    TRAINER_UPDATE_PROFILE: '/api/trainer/profile',
    TRAINER_UPDATE_SCHEDULE: '/api/trainer/schedule',
    TRAINER_KYC_DETAILS: '/api/trainer/kyc',
    TRAINER_UPDATE_KYC: '/api/trainer/kyc',
    TRAINER_UPDATE_PORTFOLIO: '/api/trainer/portfolio',
    
    // Services endpoints
    SERVICES: '/api/trainer/services',
    SERVICE_BY_ID: '/api/trainer/services',
    
    // Booking endpoints
    CREATE_BOOKING: '/api/bookings',
    GET_BOOKINGS: '/api/bookings',
    
    // Chat endpoints
    CHAT: '/api/chat',
    
    // Payment endpoints
    PAYMENT_CREATE_ORDER: '/api/payment/create-order',
    PAYMENT_VERIFY: '/api/payment/verify',
    PAYMENT_DETAILS: '/api/payment/details',
    
    // Upload endpoints
    UPLOAD_URL: '/api/upload-url',
    SAVE_USER_IMAGE: '/api/save-user-image',
    UPLOAD_IMAGE: '/api/upload-image', // Legacy endpoint
    
    // Config endpoints
    PAYMENT_CONFIG: '/api/config/payment',
    
    // Health check
    HEALTH: '/health'
  }
};

export default API_CONFIG;