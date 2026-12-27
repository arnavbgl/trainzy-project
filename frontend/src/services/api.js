import API_CONFIG from '../config/api';
import axios from 'axios';

class ApiService {
  constructor() {
    this.baseURL = API_CONFIG.BASE_URL;
    this.getToken = null; // Function to get the current token
    
    // Token caching to reduce Clerk API calls
    this.tokenCache = {
      token: null,
      expiry: null,
      isRefreshing: false
    };
    
    // Create axios instance
    this.axiosInstance = axios.create({
      baseURL: this.baseURL,
      headers: {
        'Content-Type': 'application/json',
      },
    });

    // Add request interceptor to include auth token
    this.axiosInstance.interceptors.request.use(
      async (config) => {
        if (this.getToken) {
          try {
            const token = await this.getCachedToken();
            if (token) {
              config.headers.Authorization = `Bearer ${token}`;
              // Only log token info in development
              if (process.env.NODE_ENV === 'development') {
              }
            } else {
              console.warn('No token available for API request:', config.url);
            }
          } catch (error) {
            console.error('Failed to get Clerk token:', error);
          }
        } else {
          console.warn('Token getter not set for API request:', config.url);
        }

        // Only log API requests in development
        if (process.env.NODE_ENV === 'development') {
          // API request logging can be added here if needed for debugging
        }

        return config;
      },
      (error) => {
        return Promise.reject(error);
      }
    );

    // Add response interceptor for logging and error handling
    this.axiosInstance.interceptors.response.use(
      (response) => {
        // Only log responses in development
        if (process.env.NODE_ENV === 'development') {
        }
        return response;
      },
      (error) => {
        // Always log errors
        console.error('API Error:', {
          endpoint: error.config?.url,
          error: error.message,
          response: error.response?.data
        });
        
        // Clear token cache on 401 errors
        if (error.response?.status === 401) {
          this.clearTokenCache();
        }
        
        throw error;
      }
    );
  }

  // Method to set token getter (should only be called once from UserContext)
  setTokenGetter(getTokenFunction) {
    if (this.getToken && process.env.NODE_ENV === 'development') {
      console.warn('ApiService: Token getter already set, avoiding duplicate setup');
      return;
    }
    this.getToken = getTokenFunction;
    this.clearTokenCache(); // Clear any existing cache when token getter changes
  }

  // Get fresh token from Clerk (no caching - Clerk handles auto-refresh)
  async getCachedToken() {
    const now = Date.now();
    
    // Don't cache tokens - Clerk handles auto-refresh internally
    // Always get fresh token to ensure it's valid
    
    // Prevent multiple simultaneous token refresh calls
    if (this.tokenCache.isRefreshing) {
      // Wait for ongoing refresh to complete
      return new Promise((resolve) => {
        const checkToken = () => {
          if (!this.tokenCache.isRefreshing) {
            resolve(this.tokenCache.token);
          } else {
            setTimeout(checkToken, 50);
          }
        };
        checkToken();
      });
    }
    
    try {
      this.tokenCache.isRefreshing = true;
      
      const token = await this.getToken();
      
      if (token) {
        // Store token temporarily just for concurrent request handling
        this.tokenCache.token = token;
        
        if (process.env.NODE_ENV === 'development') {
        }
      }
      
      return token;
    } catch (error) {
      console.error('Error getting token:', error);
      return null;
    } finally {
      this.tokenCache.isRefreshing = false;
    }
  }
  
  // Clear token cache (useful for logout or token errors)
  clearTokenCache() {
    this.tokenCache.token = null;
    this.tokenCache.expiry = null;
    this.tokenCache.isRefreshing = false;
  }

  // Helper method to ensure fresh token for critical operations
  async ensureFreshToken(operationName = 'operation') {
    if (!this.getToken) {
      throw new Error('Token getter not configured');
    }

    try {
      this.clearTokenCache(); // Clear any cached token
      const freshToken = await this.getCachedToken();
      
      if (!freshToken) {
        throw new Error(`Failed to get valid authentication token for ${operationName}`);
      }
      
      return freshToken;
    } catch (error) {
      console.error(`❌ Failed to get fresh token for ${operationName}:`, error);
      throw new Error(`Authentication failed for ${operationName}. Please refresh and try again.`);
    }
  }

  // Generic request method
  async request(endpoint, options = {}) {
    try {
      const response = await this.axiosInstance.request({
        url: endpoint,
        ...options,
      });
      return response.data;
    } catch (error) {
      // Handle axios errors
      if (error.response) {
        // The request was made and the server responded with a status code
        // that falls out of the range of 2xx
        const message = error.response.data?.message || error.response.data || `API request failed: ${error.response.status} ${error.response.statusText}`;
        throw new Error(message);
      } else if (error.request) {
        // The request was made but no response was received
        throw new Error('Network error: No response received from server');
      } else {
        // Something happened in setting up the request that triggered an Error
        throw new Error(`Request setup error: ${error.message}`);
      }
    }
  }

  // GET request
  async get(endpoint, options = {}) {
    return this.request(endpoint, { method: 'GET', ...options });
  }

  // POST request
  async post(endpoint, data, options = {}) {
    return this.request(endpoint, {
      method: 'POST',
      data: data,
      ...options,
    });
  }

  // PUT request
  async put(endpoint, data, options = {}) {
    return this.request(endpoint, {
      method: 'PUT',
      data: data,
      ...options,
    });
  }

  // DELETE request
  async delete(endpoint, options = {}) {
    return this.request(endpoint, { method: 'DELETE', ...options });
  }

  // User profile methods
  async getUserProfile() {
    return this.get(API_CONFIG.ENDPOINTS.PROFILE);
  }

  // Current user profile methods
  async getCurrentUserProfile() {
    return this.get(API_CONFIG.ENDPOINTS.USER_PROFILE);
  }

  async updateCurrentUserProfile(data) {
    return this.put(API_CONFIG.ENDPOINTS.UPDATE_USER_PROFILE, data);
  }

  async becomeTrainer() {
    return this.post(API_CONFIG.ENDPOINTS.BECOME_TRAINER);
  }

  // Trainer-specific methods
  async getNearbyTrainers() {
    return this.get(API_CONFIG.ENDPOINTS.NEARBY_TRAINERS);
  }

  async getTrainerById(id) {
    return this.get(`${API_CONFIG.ENDPOINTS.TRAINER_BY_ID}/${id}`);
  }

  async getTrainerReviews(trainerId) {
    return this.get(`${API_CONFIG.ENDPOINTS.TRAINER_BY_ID}/${trainerId}/reviews`);
  }

  async getTrainerSelectedFeedback(trainerId) {
    return this.get(`${API_CONFIG.ENDPOINTS.TRAINER_BY_ID}/${trainerId}/selected-feedback`);
  }

  // Trainer Dashboard methods
  async getTrainerDashboardData() {
    return this.get(API_CONFIG.ENDPOINTS.TRAINER_DASHBOARD_DATA);
  }

  async getTrainerUpcomingSessions() {
    return this.get(API_CONFIG.ENDPOINTS.TRAINER_UPCOMING_SESSIONS);
  }

  async getTrainerSessionHistory(params = {}) {
    const queryString = new URLSearchParams(params).toString();
    const endpoint = queryString 
      ? `${API_CONFIG.ENDPOINTS.TRAINER_SESSION_HISTORY}?${queryString}`
      : API_CONFIG.ENDPOINTS.TRAINER_SESSION_HISTORY;
    return this.get(endpoint);
  }

  async updateTrainerBasicDetails(data) {
    return this.put(API_CONFIG.ENDPOINTS.TRAINER_UPDATE_BASIC_DETAILS, data);
  }

  async getTrainerProfileData() {
    return this.get(API_CONFIG.ENDPOINTS.TRAINER_PROFILE_DATA);
  }

  async updateTrainerProfile(data) {
    return this.put(API_CONFIG.ENDPOINTS.TRAINER_UPDATE_PROFILE, data);
  }

  async updateTrainerSchedule(data) {
    return this.put(API_CONFIG.ENDPOINTS.TRAINER_UPDATE_SCHEDULE, data);
  }

  async updateTrainerFeedbackSelection(selectedBookingIds) {
    return this.put('/api/trainer/feedback-selection', {
      selectedBookingIds
    });
  }

  async getTrainerKYCDetails() {
    return this.get(API_CONFIG.ENDPOINTS.TRAINER_KYC_DETAILS);
  }

  async updateTrainerKYC(data) {
    return this.put(API_CONFIG.ENDPOINTS.TRAINER_UPDATE_KYC, data);
  }

  async getTrainerClients() {
    return this.get(API_CONFIG.ENDPOINTS.TRAINER_CLIENTS);
  }

  async getTrainerEarnings(params = {}) {
    const queryString = new URLSearchParams(params).toString();
    const endpoint = queryString 
      ? `${API_CONFIG.ENDPOINTS.TRAINER_EARNINGS}?${queryString}`
      : API_CONFIG.ENDPOINTS.TRAINER_EARNINGS;
    return this.get(endpoint);
  }

  async updateTrainerPortfolio(data) {
    return this.put(API_CONFIG.ENDPOINTS.TRAINER_UPDATE_PORTFOLIO, data);
  }

  // Booking methods
  async createBooking(data) {
    return this.post(API_CONFIG.ENDPOINTS.CREATE_BOOKING, data);
  }

  async getUserBookings() {
    return this.get(API_CONFIG.ENDPOINTS.GET_BOOKINGS);
  }

  async getBookingById(bookingId) {
    return this.get(`${API_CONFIG.ENDPOINTS.GET_BOOKINGS}/${bookingId}`);
  }

  async submitBookingReview(bookingId, reviewData) {
    
    const result = await this.put(`${API_CONFIG.ENDPOINTS.GET_BOOKINGS}/${bookingId}/review`, reviewData);
    
    return result;
  }

  async getAvailableTimeSlots(trainerId, date) {
    return this.get(`${API_CONFIG.ENDPOINTS.GET_BOOKINGS}/available-slots?trainerId=${trainerId}&date=${date}`);
  }

  async getTrainerAvailability(trainerId, startDate, endDate) {
    const params = new URLSearchParams({ trainerId });
    if (startDate) params.append('startDate', startDate);
    if (endDate) params.append('endDate', endDate);
    return this.get(`${API_CONFIG.ENDPOINTS.GET_BOOKINGS}/trainer-availability?${params}`);
  }

  async getTrainerAvailabilitySettings() {
    return this.get('/api/trainer/availability-settings');
  }

  async updateTrainerAvailabilitySettings(settings) {
    return this.put('/api/trainer/availability-settings', settings);
  }

  // Payment methods with explicit token refresh
  async createPaymentOrder(data) {
    // Ensure fresh token before payment operations
    await this.ensureFreshToken('payment order creation');
    return this.post(API_CONFIG.ENDPOINTS.PAYMENT_CREATE_ORDER, data);
  }

  async verifyPayment(data) {
    // Ensure fresh token before payment verification
    await this.ensureFreshToken('payment verification');
    return this.post(API_CONFIG.ENDPOINTS.PAYMENT_VERIFY, data);
  }

  async getPaymentDetails(bookingId) {
    return this.get(`${API_CONFIG.ENDPOINTS.PAYMENT_DETAILS}/${bookingId}`);
  }

  // Services methods
  async getTrainerServices() {
    return this.get(API_CONFIG.ENDPOINTS.SERVICES);
  }

  async createService(serviceData) {
    return this.post(API_CONFIG.ENDPOINTS.SERVICES, serviceData);
  }

  async updateService(serviceId, serviceData) {
    return this.put(`${API_CONFIG.ENDPOINTS.SERVICE_BY_ID}/${serviceId}`, serviceData);
  }

  async deleteService(serviceId) {
    return this.delete(`${API_CONFIG.ENDPOINTS.SERVICE_BY_ID}/${serviceId}`);
  }

  async getServiceById(serviceId) {
    return this.get(`${API_CONFIG.ENDPOINTS.SERVICE_BY_ID}/${serviceId}`);
  }

  // Upload methods
  async getUploadUrl(fileType, fieldName) {
    const queryParams = new URLSearchParams({ fileType, fieldName });
    return this.get(`${API_CONFIG.ENDPOINTS.UPLOAD_URL}?${queryParams}`);
  }

  async saveUserImage(imageUrl, fieldName) {
    return this.post(API_CONFIG.ENDPOINTS.SAVE_USER_IMAGE, {
      imageUrl,
      fieldName
    });
  }

  // Chat methods
  async sendChatMessage(chatId, message) {
    return this.post(`${API_CONFIG.ENDPOINTS.CHAT}/${chatId}/messages`, { message });
  }

  async getChatMessages(chatId) {
    return this.get(`${API_CONFIG.ENDPOINTS.CHAT}/${chatId}/messages`);
  }

  async getUserChats() {
    return this.get(API_CONFIG.ENDPOINTS.CHAT);
  }

  async createChatForBooking(bookingId) {
    return this.post(`${API_CONFIG.ENDPOINTS.CHAT}/booking/${bookingId}`);
  }

  // Upload file directly to S3 (helper method)
  async uploadToS3(uploadUrl, file, onProgress) {
    try {

      await axios.put(uploadUrl, file, {
        headers: {
          'Content-Type': file.type,
        },
        onUploadProgress: (event) => {
          if (onProgress && event.total) {
            const percentage = Math.round((event.loaded * 100) / event.total);
            onProgress(percentage);
          }
        },
        // Don't transform the request data
        transformRequest: [(data) => data],
      });

    } catch (error) {
      console.error('S3 upload error details:', {
        status: error.response?.status,
        statusText: error.response?.statusText,
        data: error.response?.data,
        headers: error.response?.headers,
        config: {
          url: error.config?.url?.substring(0, 100) + '...',
          method: error.config?.method,
          headers: error.config?.headers
        }
      });

      if (axios.isCancel(error)) {
        throw new Error('Upload was cancelled');
      } else {
        const errorMessage = error.response?.data || error.response?.statusText || error.message;
        throw new Error(`S3 upload failed: ${error.response?.status} - ${errorMessage}`);
      }
    }
  }
  
  // async uploadToS3(uploadUrl, file, onProgress) {
  //   return new Promise((resolve, reject) => {
  //     const xhr = new XMLHttpRequest();

  //     if (onProgress) {
  //       xhr.upload.addEventListener('progress', (event) => {
  //         if (event.lengthComputable) {
  //           const percentage = Math.round((event.loaded / event.total) * 100);
  //           onProgress(percentage);
  //         }
  //       });
  //     }

  //     xhr.addEventListener('load', () => {
  //       if (xhr.status === 200) {
  //         resolve();
  //       } else {
  //         reject(new Error(`S3 upload failed with status: ${xhr.status}`));
  //       }
  //     });

  //     xhr.addEventListener('error', () => {
  //       reject(new Error('S3 upload failed due to network error'));
  //     });

  //     xhr.addEventListener('abort', () => {
  //       reject(new Error('Upload was cancelled'));
  //     });

  //     xhr.open('PUT', uploadUrl);
  //     xhr.setRequestHeader('Content-Type', file.type);
  //     xhr.send(file);
  //   });
  // }

  // Config methods
  async getPaymentConfig() {
    return this.get(API_CONFIG.ENDPOINTS.PAYMENT_CONFIG);
  }
}

export default new ApiService();