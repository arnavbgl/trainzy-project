import ApiService from './api';
import API_CONFIG from '../config/api';

class AuthService {
  // Login with phone number
  async login(phoneNumber) {
    try {
      const response = await ApiService.post(API_CONFIG.ENDPOINTS.LOGIN, {
        phoneNumber: phoneNumber
      });
      return response;
    } catch (error) {
      throw new Error(error.message || 'Login failed');
    }
  }

  // Verify OTP
  async verifyOTP(phoneNumber, otp) {
    try {
      const response = await ApiService.post(API_CONFIG.ENDPOINTS.VERIFY_OTP, {
        phoneNumber: phoneNumber,
        otp: otp
      });

      // Store token if verification successful
      if (response.success && response.data.token) {
        localStorage.setItem('authToken', response.data.token);
        localStorage.setItem('userData', JSON.stringify(response.data.user));
      }

      return response;
    } catch (error) {
      throw new Error(error.message || 'OTP verification failed');
    }
  }

  // Google OAuth login
  async googleLogin(credential) {
    try {
      const response = await ApiService.post(API_CONFIG.ENDPOINTS.GOOGLE_LOGIN, {
        credential: credential
      });

      // Store token if verification successful
      if (response.success && response.data.token) {
        localStorage.setItem('authToken', response.data.token);
        localStorage.setItem('userData', JSON.stringify(response.data.user));
      }

      return response;
    } catch (error) {
      throw new Error(error.message || 'Google login failed');
    }
  }

  // Logout
  async logout() {
    try {
      await ApiService.post(API_CONFIG.ENDPOINTS.LOGOUT);
    } catch (error) {
      console.error('Logout API error:', error);
    } finally {
      // Clear local storage regardless of API call result
      localStorage.removeItem('authToken');
      localStorage.removeItem('userData');
    }
  }

  // Get current user data
  getCurrentUser() {
    const userData = localStorage.getItem('userData');
    return userData ? JSON.parse(userData) : null;
  }

  // Check if user is authenticated
  isAuthenticated() {
    return !!localStorage.getItem('authToken');
  }

  // Get auth token
  getToken() {
    return localStorage.getItem('authToken');
  }

  // Track user login
  async trackLogin() {
    try {
      const response = await ApiService.post(API_CONFIG.ENDPOINTS.TRACK_LOGIN);
      return response;
    } catch (error) {
      console.error('Login tracking error:', error);
      // Don't throw error - login tracking is not critical
      return null;
    }
  }
}

export default new AuthService();