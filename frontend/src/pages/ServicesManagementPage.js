import React, { useState } from 'react';
import { useUser } from '@clerk/clerk-react';

const ServicesManagementPage = () => {
  const { user } = useUser();
  const [formData, setFormData] = useState({
    oneOnOne: false,
    oneOnOnePrice: '',
    online: false,
    onlinePrice: '',
    groupClass: false,
    groupClassPrice: ''
  });
  const [loading, setLoading] = useState(false);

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
    
    try {
      // API call would go here
      alert('Services updated successfully!');
    } catch (error) {
      console.error('Error saving services:', error);
      alert('Failed to save services. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container mx-auto px-4 py-8">
      <h1 className="text-3xl font-bold text-gray-800 mb-8">Services Management</h1>
      
      <div className="card p-6 max-w-2xl">
        <form onSubmit={handleSubmit}>
          <div className="space-y-6">
            
            <div className="flex items-center justify-between p-4 border rounded-lg">
              <div>
                <h3 className="font-medium text-gray-800">1-to-1 Sessions</h3>
                <p className="text-sm text-gray-600">Personal training sessions</p>
              </div>
              <div className="flex items-center space-x-4">
                <input
                  type="checkbox"
                  name="oneOnOne"
                  checked={formData.oneOnOne}
                  onChange={handleInputChange}
                  className="rounded"
                />
                {formData.oneOnOne && (
                  <div className="flex items-center">
                    <span className="text-sm text-gray-600 mr-2">$</span>
                    <input
                      type="number"
                      name="oneOnOnePrice"
                      value={formData.oneOnOnePrice}
                      onChange={handleInputChange}
                      placeholder="0.00"
                      step="0.01"
                      min="0"
                      className="input-field w-20 text-center"
                    />
                  </div>
                )}
              </div>
            </div>
            
            <div className="flex items-center justify-between p-4 border rounded-lg">
              <div>
                <h3 className="font-medium text-gray-800">Online Sessions</h3>
                <p className="text-sm text-gray-600">Virtual training sessions</p>
              </div>
              <div className="flex items-center space-x-4">
                <input
                  type="checkbox"
                  name="online"
                  checked={formData.online}
                  onChange={handleInputChange}
                  className="rounded"
                />
                {formData.online && (
                  <div className="flex items-center">
                    <span className="text-sm text-gray-600 mr-2">$</span>
                    <input
                      type="number"
                      name="onlinePrice"
                      value={formData.onlinePrice}
                      onChange={handleInputChange}
                      placeholder="0.00"
                      step="0.01"
                      min="0"
                      className="input-field w-20 text-center"
                    />
                  </div>
                )}
              </div>
            </div>
            
            <div className="flex items-center justify-between p-4 border rounded-lg">
              <div>
                <h3 className="font-medium text-gray-800">Group Classes</h3>
                <p className="text-sm text-gray-600">Small group training sessions</p>
              </div>
              <div className="flex items-center space-x-4">
                <input
                  type="checkbox"
                  name="groupClass"
                  checked={formData.groupClass}
                  onChange={handleInputChange}
                  className="rounded"
                />
                {formData.groupClass && (
                  <div className="flex items-center">
                    <span className="text-sm text-gray-600 mr-2">$</span>
                    <input
                      type="number"
                      name="groupClassPrice"
                      value={formData.groupClassPrice}
                      onChange={handleInputChange}
                      placeholder="0.00"
                      step="0.01"
                      min="0"
                      className="input-field w-20 text-center"
                    />
                  </div>
                )}
              </div>
            </div>
            
            <button
              type="submit"
              disabled={loading}
              className="btn-primary w-full py-3 rounded-lg shadow-lg hover:shadow-xl transition-all duration-200 disabled:opacity-50"
            >
              {loading ? 'Saving...' : 'Save Services'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default ServicesManagementPage;