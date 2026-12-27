import ApiService from './api';
import API_CONFIG from '../config/api';

class UserService {
  // Get user profile (Database user data)
  async getProfile() {
    try {
      const response = await ApiService.get('/api/auth/profile');
      return response;
    } catch (error) {
      throw new Error(error.message || 'Failed to fetch profile');
    }
  }

  // Get current user profile with Database ID
  async getCurrentUser() {
    try {
      const response = await ApiService.get('/api/users/profile');
      return response;
    } catch (error) {
      throw new Error(error.message || 'Failed to fetch current user');
    }
  }

  // Get nearby trainers
  async getNearbyTrainers(params = {}) {
    try {
      const queryParams = new URLSearchParams(params).toString();
      const endpoint = queryParams 
        ? `${API_CONFIG.ENDPOINTS.NEARBY_TRAINERS}?${queryParams}`
        : API_CONFIG.ENDPOINTS.NEARBY_TRAINERS;
      
      const response = await ApiService.get(endpoint);
      return response;
    } catch (error) {
      throw new Error(error.message || 'Failed to fetch nearby trainers');
    }
  }
}

export default new UserService();