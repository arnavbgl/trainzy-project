import React, { useState } from 'react';

const GymDetails = () => {
  const [formData, setFormData] = useState({
    trainingLocations: [],
    primaryGym: {
      name: '',
      address: '',
      city: '',
      state: '',
      pincode: '',
      latitude: '',
      longitude: '',
      membershipRequired: false,
      membershipDetails: '',
      amenities: [],
      operatingHours: {
        monday: { open: '06:00', close: '22:00', closed: false },
        tuesday: { open: '06:00', close: '22:00', closed: false },
        wednesday: { open: '06:00', close: '22:00', closed: false },
        thursday: { open: '06:00', close: '22:00', closed: false },
        friday: { open: '06:00', close: '22:00', closed: false },
        saturday: { open: '07:00', close: '20:00', closed: false },
        sunday: { open: '08:00', close: '18:00', closed: false }
      }
    },
    additionalLocations: [],
    homeTraining: false,
    onlineTraining: false,
    travelRadius: 10
  });

  const [loading, setLoading] = useState(false);
  const [showLocationSelector, setShowLocationSelector] = useState(false);
  const [tempLocation, setTempLocation] = useState({ name: '', address: '', membershipRequired: false });

  const handleInputChange = (e) => {
    const { name, value, type, checked } = e.target;
    
    if (name.includes('.')) {
      const [parent, child] = name.split('.');
      setFormData(prev => ({
        ...prev,
        [parent]: {
          ...prev[parent],
          [child]: type === 'checkbox' ? checked : value
        }
      }));
    } else {
      setFormData(prev => ({
        ...prev,
        [name]: type === 'checkbox' ? checked : value
      }));
    }
  };

  const handleOperatingHoursChange = (day, field, value) => {
    setFormData(prev => ({
      ...prev,
      primaryGym: {
        ...prev.primaryGym,
        operatingHours: {
          ...prev.primaryGym.operatingHours,
          [day]: {
            ...prev.primaryGym.operatingHours[day],
            [field]: value
          }
        }
      }
    }));
  };

  const addAmenity = (amenity) => {
    if (!formData.primaryGym.amenities.includes(amenity)) {
      setFormData(prev => ({
        ...prev,
        primaryGym: {
          ...prev.primaryGym,
          amenities: [...prev.primaryGym.amenities, amenity]
        }
      }));
    }
  };

  const removeAmenity = (amenity) => {
    setFormData(prev => ({
      ...prev,
      primaryGym: {
        ...prev.primaryGym,
        amenities: prev.primaryGym.amenities.filter(a => a !== amenity)
      }
    }));
  };

  const addAdditionalLocation = () => {
    if (tempLocation.name && tempLocation.address) {
      setFormData(prev => ({
        ...prev,
        additionalLocations: [...prev.additionalLocations, { ...tempLocation, id: Date.now() }]
      }));
      setTempLocation({ name: '', address: '', membershipRequired: false });
      setShowLocationSelector(false);
    }
  };

  const removeAdditionalLocation = (id) => {
    setFormData(prev => ({
      ...prev,
      additionalLocations: prev.additionalLocations.filter(loc => loc.id !== id)
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    
    try {
      // API call would go here
      alert('Gym details updated successfully!');
    } catch (error) {
      console.error('Error saving gym details:', error);
      alert('Failed to save gym details. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const commonAmenities = [
    'Free Weights', 'Cardio Equipment', 'Yoga Studio', 'Swimming Pool', 
    'Locker Rooms', 'Parking', 'Air Conditioning', 'Music System',
    'Personal Training Area', 'Group Class Studio', 'Sauna', 'Steam Room'
  ];

  const days = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-gray-900">Gym & Location Details</h1>
      <p className="text-gray-600">Specify where you train clients and gym requirements</p>

      <form onSubmit={handleSubmit} className="space-y-8">
        
        {/* Training Location Types */}
        <div className="bg-white p-6 rounded-2xl shadow-md">
          <h2 className="text-xl font-semibold text-gray-900 mb-4">Training Location Types</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <label className="flex items-center space-x-3 p-4 border rounded-lg cursor-pointer hover:bg-gray-50">
              <input
                type="checkbox"
                name="homeTraining"
                checked={formData.homeTraining}
                onChange={handleInputChange}
                className="rounded"
              />
              <div>
                <div className="font-medium text-gray-800">Home Training</div>
                <div className="text-sm text-gray-600">Train clients at their homes</div>
              </div>
            </label>
            
            <label className="flex items-center space-x-3 p-4 border rounded-lg cursor-pointer hover:bg-gray-50">
              <input
                type="checkbox"
                name="onlineTraining"
                checked={formData.onlineTraining}
                onChange={handleInputChange}
                className="rounded"
              />
              <div>
                <div className="font-medium text-gray-800">Online Training</div>
                <div className="text-sm text-gray-600">Virtual training sessions</div>
              </div>
            </label>

            <div className="p-4 border rounded-lg">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Travel Radius (km)
              </label>
              <input
                type="number"
                name="travelRadius"
                value={formData.travelRadius}
                onChange={handleInputChange}
                min="1"
                max="50"
                className="w-full border rounded px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>
        </div>

        {/* Primary Gym Details */}
        <div className="bg-white p-6 rounded-2xl shadow-md">
          <h2 className="text-xl font-semibold text-gray-900 mb-4">Primary Gym Details</h2>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Gym Name *
              </label>
              <input
                type="text"
                name="primaryGym.name"
                value={formData.primaryGym.name}
                onChange={handleInputChange}
                className="w-full border rounded px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="e.g., Gold's Gym, Fitness First"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                City *
              </label>
              <input
                type="text"
                name="primaryGym.city"
                value={formData.primaryGym.city}
                onChange={handleInputChange}
                className="w-full border rounded px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="e.g., Mumbai, Delhi"
                required
              />
            </div>

            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Full Address *
              </label>
              <textarea
                name="primaryGym.address"
                value={formData.primaryGym.address}
                onChange={handleInputChange}
                rows="3"
                className="w-full border rounded px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="Enter complete gym address"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                State
              </label>
              <select
                name="primaryGym.state"
                value={formData.primaryGym.state}
                onChange={handleInputChange}
                className="w-full border rounded px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="">Select State</option>
                <option value="Maharashtra">Maharashtra</option>
                <option value="Delhi">Delhi</option>
                <option value="Karnataka">Karnataka</option>
                <option value="Tamil Nadu">Tamil Nadu</option>
                <option value="Gujarat">Gujarat</option>
                <option value="Rajasthan">Rajasthan</option>
                <option value="Uttar Pradesh">Uttar Pradesh</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Pincode
              </label>
              <input
                type="text"
                name="primaryGym.pincode"
                value={formData.primaryGym.pincode}
                onChange={handleInputChange}
                className="w-full border rounded px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="400001"
                maxLength="6"
              />
            </div>
          </div>

          {/* Map Location Selector */}
          <div className="mt-6">
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Location on Map
            </label>
            <div className="border-2 border-dashed border-gray-300 rounded-lg p-8 text-center">
              <div className="text-4xl mb-4">🗺️</div>
              <p className="text-gray-600 mb-4">Click to select location on map</p>
              <button
                type="button"
                className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700"
              >
                Select on Map
              </button>
              {formData.primaryGym.latitude && formData.primaryGym.longitude && (
                <div className="mt-4 text-sm text-gray-600">
                  Selected: {formData.primaryGym.latitude}, {formData.primaryGym.longitude}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Membership Requirements */}
        <div className="bg-white p-6 rounded-2xl shadow-md">
          <h2 className="text-xl font-semibold text-gray-900 mb-4">Membership Requirements</h2>
          
          <div className="space-y-4">
            <label className="flex items-center space-x-3">
              <input
                type="checkbox"
                name="primaryGym.membershipRequired"
                checked={formData.primaryGym.membershipRequired}
                onChange={handleInputChange}
                className="rounded"
              />
              <div>
                <div className="font-medium text-gray-800">Gym membership required for clients</div>
                <div className="text-sm text-gray-600">Clients must have a valid gym membership to train</div>
              </div>
            </label>

            {formData.primaryGym.membershipRequired && (
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Membership Details
                </label>
                <textarea
                  name="primaryGym.membershipDetails"
                  value={formData.primaryGym.membershipDetails}
                  onChange={handleInputChange}
                  rows="3"
                  className="w-full border rounded px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="Provide details about membership requirements, costs, how to obtain, etc."
                />
              </div>
            )}
          </div>
        </div>

        {/* Gym Amenities */}
        <div className="bg-white p-6 rounded-2xl shadow-md">
          <h2 className="text-xl font-semibold text-gray-900 mb-4">Gym Amenities</h2>
          
          <div className="mb-4">
            <div className="flex flex-wrap gap-2 mb-4">
              {formData.primaryGym.amenities.map((amenity) => (
                <span
                  key={amenity}
                  className="inline-flex items-center px-3 py-1 rounded-full text-sm bg-blue-100 text-blue-800"
                >
                  {amenity}
                  <button
                    type="button"
                    onClick={() => removeAmenity(amenity)}
                    className="ml-2 text-blue-600 hover:text-blue-800"
                  >
                    ×
                  </button>
                </span>
              ))}
            </div>
            
            <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
              {commonAmenities.map((amenity) => (
                <button
                  key={amenity}
                  type="button"
                  onClick={() => addAmenity(amenity)}
                  disabled={formData.primaryGym.amenities.includes(amenity)}
                  className={`text-sm px-3 py-2 rounded border transition-colors ${
                    formData.primaryGym.amenities.includes(amenity)
                      ? 'bg-gray-100 text-gray-400 cursor-not-allowed'
                      : 'hover:bg-blue-50 hover:border-blue-300'
                  }`}
                >
                  {amenity}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Operating Hours */}
        <div className="bg-white p-6 rounded-2xl shadow-md">
          <h2 className="text-xl font-semibold text-gray-900 mb-4">Gym Operating Hours</h2>
          
          <div className="space-y-4">
            {days.map((day) => (
              <div key={day} className="grid grid-cols-4 gap-4 items-center">
                <div className="font-medium text-gray-700 capitalize">{day}</div>
                
                <label className="flex items-center space-x-2">
                  <input
                    type="checkbox"
                    checked={formData.primaryGym.operatingHours[day].closed}
                    onChange={(e) => handleOperatingHoursChange(day, 'closed', e.target.checked)}
                    className="rounded"
                  />
                  <span className="text-sm text-gray-600">Closed</span>
                </label>

                {!formData.primaryGym.operatingHours[day].closed && (
                  <>
                    <input
                      type="time"
                      value={formData.primaryGym.operatingHours[day].open}
                      onChange={(e) => handleOperatingHoursChange(day, 'open', e.target.value)}
                      className="border rounded px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                    <input
                      type="time"
                      value={formData.primaryGym.operatingHours[day].close}
                      onChange={(e) => handleOperatingHoursChange(day, 'close', e.target.value)}
                      className="border rounded px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Additional Locations */}
        <div className="bg-white p-6 rounded-2xl shadow-md">
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-xl font-semibold text-gray-900">Additional Training Locations</h2>
            <button
              type="button"
              onClick={() => setShowLocationSelector(true)}
              className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700"
            >
              Add Location
            </button>
          </div>

          {formData.additionalLocations.length > 0 && (
            <div className="space-y-3 mb-4">
              {formData.additionalLocations.map((location) => (
                <div key={location.id} className="flex justify-between items-center p-3 border rounded-lg">
                  <div>
                    <div className="font-medium text-gray-800">{location.name}</div>
                    <div className="text-sm text-gray-600">{location.address}</div>
                    {location.membershipRequired && (
                      <span className="text-xs bg-yellow-100 text-yellow-800 px-2 py-1 rounded">
                        Membership Required
                      </span>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => removeAdditionalLocation(location.id)}
                    className="text-red-600 hover:text-red-800"
                  >
                    Remove
                  </button>
                </div>
              ))}
            </div>
          )}

          {showLocationSelector && (
            <div className="border rounded-lg p-4 space-y-4 bg-gray-50">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <input
                  type="text"
                  placeholder="Gym/Location Name"
                  value={tempLocation.name}
                  onChange={(e) => setTempLocation({...tempLocation, name: e.target.value})}
                  className="w-full border rounded px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
                <input
                  type="text"
                  placeholder="Address"
                  value={tempLocation.address}
                  onChange={(e) => setTempLocation({...tempLocation, address: e.target.value})}
                  className="w-full border rounded px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              
              <label className="flex items-center space-x-2">
                <input
                  type="checkbox"
                  checked={tempLocation.membershipRequired}
                  onChange={(e) => setTempLocation({...tempLocation, membershipRequired: e.target.checked})}
                  className="rounded"
                />
                <span className="text-sm text-gray-700">Membership required</span>
              </label>

              <div className="flex space-x-2">
                <button
                  type="button"
                  onClick={addAdditionalLocation}
                  className="bg-green-600 text-white px-4 py-2 rounded hover:bg-green-700"
                >
                  Add
                </button>
                <button
                  type="button"
                  onClick={() => setShowLocationSelector(false)}
                  className="bg-gray-500 text-white px-4 py-2 rounded hover:bg-gray-600"
                >
                  Cancel
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Submit Button */}
        <div className="bg-white p-6 rounded-2xl shadow-md">
          <button
            type="submit"
            disabled={loading}
            className="w-full bg-blue-600 text-white py-3 rounded-lg hover:bg-blue-700 transition-all duration-200 disabled:opacity-50 font-medium"
          >
            {loading ? 'Saving...' : 'Save Gym Details'}
          </button>
        </div>
      </form>
    </div>
  );
};

export default GymDetails;