import API_CONFIG from '../config/api';

class PublicApiService {
  async makeRequest(endpoint, options = {}) {
    const url = `${API_CONFIG.BASE_URL}${endpoint}`;
    
    const defaultOptions = {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
      },
    };

    const mergedOptions = { ...defaultOptions, ...options };

    try {
      const response = await fetch(url, mergedOptions);
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || `Request failed with status ${response.status}`);
      }

      return data;
    } catch (error) {
      console.error('Public API request error:', error);
      throw error;
    }
  }

  async get(endpoint) {
    return this.makeRequest(endpoint, { method: 'GET' });
  }

  async post(endpoint, data) {
    return this.makeRequest(endpoint, {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  // Get nearby trainers without authentication
  async getNearbyTrainers(params = {}) {
    try {
      const queryParams = new URLSearchParams(params).toString();
      const endpoint = queryParams 
        ? `${API_CONFIG.ENDPOINTS.NEARBY_TRAINERS}?${queryParams}`
        : API_CONFIG.ENDPOINTS.NEARBY_TRAINERS;
      
      const response = await this.get(endpoint);
      return response;
    } catch (error) {
      throw new Error(error.message || 'Failed to fetch nearby trainers');
    }
  }

  // Get trainer by ID without authentication
  async getTrainerById(trainerId) {
    try {
      const response = await this.get(`/api/trainers/${trainerId}`);
      return response;
    } catch (error) {
      throw new Error(error.message || 'Failed to fetch trainer profile');
    }
  }

  // Get trainer reviews without authentication
  async getTrainerReviews(trainerId) {
    try {
      const response = await this.get(`/api/trainers/${trainerId}/reviews`);
      return response;
    } catch (error) {
      throw new Error(error.message || 'Failed to fetch trainer reviews');
    }
  }
}

export default new PublicApiService();
