import React, { useState, useEffect } from 'react';
import useAuthenticatedApi from '../../hooks/useAuthenticatedApi';

const ServicesManagement = () => {
  const { apiService, isAuthenticated } = useAuthenticatedApi();
  
  const [formData, setFormData] = useState({
    oneOnOne: false,
    oneOnOnePrice: '',
    online: false,
    onlinePrice: '',
    groupClass: false,
    groupClassPrice: ''
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (isAuthenticated) {
      loadExistingServices();
    }
  }, [isAuthenticated]);

  const loadExistingServices = async () => {
    try {
      setLoading(true);
      const response = await apiService.getTrainerServices();
      if (response && response.services) {
        // Map API response to form data
        const services = response.services;
        setFormData({
          oneOnOne: services.some(s => s.type === 'one-on-one'),
          oneOnOnePrice: services.find(s => s.type === 'one-on-one')?.price || '',
          online: services.some(s => s.type === 'online'),
          onlinePrice: services.find(s => s.type === 'online')?.price || '',
          groupClass: services.some(s => s.type === 'group'),
          groupClassPrice: services.find(s => s.type === 'group')?.price || ''
        });
      }
    } catch (error) {
      setError(null); // Don't show error for fresh accounts
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    
    try {
      // Prepare services data for API
      const services = [];
      
      if (formData.oneOnOne && formData.oneOnOnePrice) {
        services.push({
          type: 'one-on-one',
          name: '1-to-1 Sessions',
          price: parseFloat(formData.oneOnOnePrice),
          currency: 'INR',
          isActive: true
        });
      }
      
      if (formData.online && formData.onlinePrice) {
        services.push({
          type: 'online',
          name: 'Online Sessions',
          price: parseFloat(formData.onlinePrice),
          currency: 'INR',
          isActive: true
        });
      }
      
      if (formData.groupClass && formData.groupClassPrice) {
        services.push({
          type: 'group',
          name: 'Group Classes',
          price: parseFloat(formData.groupClassPrice),
          currency: 'INR',
          isActive: true
        });
      }

      
      // Update services via API
      const response = await apiService.post('/api/trainer/services', { services });
      
      alert('Services updated successfully!');
      
    } catch (error) {
      console.error('Error saving services:', error);
      setError(error.message || 'Failed to save services. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-gray-900">Services</h1>
      
      {error && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4">
          <p className="text-red-800">{error}</p>
        </div>
      )}
      
      <div className="bg-white p-6 rounded-2xl shadow-md">
        <form onSubmit={handleSubmit}>
          <div className="space-y-6">
            
            <div className="grid grid-cols-2 gap-6 p-4 border rounded-lg">
              <div className="flex items-center space-x-3">
                <input
                  type="checkbox"
                  name="oneOnOne"
                  checked={formData.oneOnOne}
                  onChange={handleInputChange}
                  className="rounded"
                />
                <div>
                  <h3 className="font-medium text-gray-800">1-to-1 Sessions</h3>
                  <p className="text-sm text-gray-600">Personal training sessions</p>
                </div>
              </div>
              <div className="flex items-center justify-end">
                {formData.oneOnOne && (
                  <div className="flex items-center space-x-2">
                    <label className="text-sm font-medium text-gray-700">Hourly Rate (₹)</label>
                    <input
                      type="number"
                      name="oneOnOnePrice"
                      value={formData.oneOnOnePrice}
                      onChange={handleInputChange}
                      placeholder="0"
                      step="1"
                      min="0"
                      className="border rounded px-3 py-2 w-44 text-center focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                )}
              </div>
            </div>
            
            <div className="grid grid-cols-2 gap-6 p-4 border rounded-lg">
              <div className="flex items-center space-x-3">
                <input
                  type="checkbox"
                  name="online"
                  checked={formData.online}
                  onChange={handleInputChange}
                  className="rounded"
                />
                <div>
                  <h3 className="font-medium text-gray-800">Online Sessions</h3>
                  <p className="text-sm text-gray-600">Virtual training sessions</p>
                </div>
              </div>
              <div className="flex items-center justify-end">
                {formData.online && (
                  <div className="flex items-center space-x-2">
                    <label className="text-sm font-medium text-gray-700">Hourly Rate (₹)</label>
                    <input
                      type="number"
                      name="onlinePrice"
                      value={formData.onlinePrice}
                      onChange={handleInputChange}
                      placeholder="0"
                      step="1"
                      min="0"
                      className="border rounded px-3 py-2 w-44 text-center focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                )}
              </div>
            </div>
            
            <div className="grid grid-cols-2 gap-6 p-4 border rounded-lg">
              <div className="flex items-center space-x-3">
                <input
                  type="checkbox"
                  name="groupClass"
                  checked={formData.groupClass}
                  onChange={handleInputChange}
                  className="rounded"
                />
                <div>
                  <h3 className="font-medium text-gray-800">Group Classes</h3>
                  <p className="text-sm text-gray-600">Small group training sessions</p>
                </div>
              </div>
              <div className="flex items-center justify-end">
                {formData.groupClass && (
                  <div className="flex items-center space-x-2">
                    <label className="text-sm font-medium text-gray-700">Hourly Rate (₹)</label>
                    <input
                      type="number"
                      name="groupClassPrice"
                      value={formData.groupClassPrice}
                      onChange={handleInputChange}
                      placeholder="0"
                      step="1"
                      min="0"
                      className="border rounded px-3 py-2 w-44 text-center focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                )}
              </div>
            </div>
            
            <button
              type="submit"
              disabled={loading}
              className="bg-blue-600 text-white w-full py-3 rounded-lg hover:bg-blue-700 transition-all duration-200 disabled:opacity-50 font-medium"
            >
              {loading ? 'Saving...' : 'Save Services'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default ServicesManagement;