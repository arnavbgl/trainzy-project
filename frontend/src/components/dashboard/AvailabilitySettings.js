import React, { useState, useEffect } from 'react';
import useAuthenticatedApi from '../../hooks/useAuthenticatedApi';
import toast from 'react-hot-toast';

const AvailabilitySettings = () => {
  const { apiService, isAuthenticated } = useAuthenticatedApi();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [settings, setSettings] = useState({
    blockedDays: [],
    workingDays: ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'],
    blockedDates: []
  });
  const [newBlockedDate, setNewBlockedDate] = useState('');

  const daysOfWeek = [
    { value: 'monday', label: 'Monday' },
    { value: 'tuesday', label: 'Tuesday' },
    { value: 'wednesday', label: 'Wednesday' },
    { value: 'thursday', label: 'Thursday' },
    { value: 'friday', label: 'Friday' },
    { value: 'saturday', label: 'Saturday' },
    { value: 'sunday', label: 'Sunday' }
  ];

  useEffect(() => {
    if (isAuthenticated) {
      fetchAvailabilitySettings();
    }
  }, [isAuthenticated]);

  const fetchAvailabilitySettings = async () => {
    try {
      setLoading(true);
      const response = await apiService.getTrainerAvailabilitySettings();
      
      if (response.success) {
        setSettings(response.data);
      } else {
        toast.error('Failed to load availability settings');
      }
    } catch (error) {
      console.error('Error fetching availability settings:', error);
      toast.error('Failed to load availability settings');
    } finally {
      setLoading(false);
    }
  };

  const handleWorkingDayToggle = (day) => {
    setSettings(prev => ({
      ...prev,
      workingDays: prev.workingDays.includes(day)
        ? prev.workingDays.filter(d => d !== day)
        : [...prev.workingDays, day]
    }));
  };

  const handleBlockedDayToggle = (day) => {
    setSettings(prev => ({
      ...prev,
      blockedDays: prev.blockedDays.includes(day)
        ? prev.blockedDays.filter(d => d !== day)
        : [...prev.blockedDays, day]
    }));
  };

  const addBlockedDate = () => {
    if (!newBlockedDate) {
      toast.error('Please select a date');
      return;
    }

    const selectedDate = new Date(newBlockedDate);
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    if (selectedDate < today) {
      toast.error('Cannot block dates in the past');
      return;
    }

    if (settings.blockedDates.includes(newBlockedDate)) {
      toast.error('This date is already blocked');
      return;
    }

    setSettings(prev => ({
      ...prev,
      blockedDates: [...prev.blockedDates, newBlockedDate].sort()
    }));
    setNewBlockedDate('');
  };

  const removeBlockedDate = (dateToRemove) => {
    setSettings(prev => ({
      ...prev,
      blockedDates: prev.blockedDates.filter(date => date !== dateToRemove)
    }));
  };

  const handleSave = async () => {
    try {
      setSaving(true);
      
      const response = await apiService.updateTrainerAvailabilitySettings(settings);
      
      if (response.success) {
        toast.success('Availability settings updated successfully');
      } else {
        toast.error(response.message || 'Failed to update availability settings');
      }
    } catch (error) {
      console.error('Error updating availability settings:', error);
      toast.error('Failed to update availability settings');
    } finally {
      setSaving(false);
    }
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <h1 className="text-2xl font-bold text-gray-900">Availability Settings</h1>
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold text-gray-900">Availability Settings</h1>
        <button
          onClick={handleSave}
          disabled={saving}
          className={`px-6 py-2 rounded-lg font-medium transition-colors ${
            saving
              ? 'bg-gray-400 cursor-not-allowed text-white'
              : 'bg-blue-600 hover:bg-blue-700 text-white'
          }`}
        >
          {saving ? 'Saving...' : 'Save Changes'}
        </button>
      </div>

      {/* Working Days */}
      <div className="bg-white p-6 rounded-2xl shadow-md">
        <h2 className="text-xl font-semibold text-gray-900 mb-4">Working Days</h2>
        <p className="text-gray-600 mb-6">Select the days when you're available to train clients.</p>
        
        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-4">
          {daysOfWeek.map((day) => {
            const isWorking = settings.workingDays.includes(day.value);
            const isBlocked = settings.blockedDays.includes(day.value);
            
            return (
              <div key={day.value} className="space-y-2">
                <button
                  onClick={() => handleWorkingDayToggle(day.value)}
                  className={`w-full p-3 rounded-lg border-2 font-medium transition-all duration-200 ${
                    isWorking
                      ? 'bg-green-600 border-green-600 text-white'
                      : 'bg-white border-gray-300 text-gray-700 hover:border-green-600'
                  }`}
                >
                  {day.label}
                </button>
                
                {isWorking && (
                  <label className="flex items-center text-sm text-gray-600">
                    <input
                      type="checkbox"
                      checked={isBlocked}
                      onChange={() => handleBlockedDayToggle(day.value)}
                      className="mr-2 rounded border-gray-300 text-red-600 focus:ring-red-500"
                    />
                    Block this day
                  </label>
                )}
              </div>
            );
          })}
        </div>

        {settings.blockedDays.length > 0 && (
          <div className="mt-6 p-4 bg-red-50 border border-red-200 rounded-lg">
            <h3 className="font-medium text-red-800 mb-2">Blocked Days</h3>
            <p className="text-sm text-red-600">
              You won't receive bookings on: {settings.blockedDays.map(day => 
                daysOfWeek.find(d => d.value === day)?.label
              ).join(', ')}
            </p>
          </div>
        )}
      </div>

      {/* Blocked Dates */}
      <div className="bg-white p-6 rounded-2xl shadow-md">
        <h2 className="text-xl font-semibold text-gray-900 mb-4">Blocked Dates</h2>
        <p className="text-gray-600 mb-6">Block specific dates when you're not available (holidays, personal days, etc.).</p>
        
        <div className="flex gap-4 mb-6">
          <input
            type="date"
            value={newBlockedDate}
            onChange={(e) => setNewBlockedDate(e.target.value)}
            min={new Date().toISOString().split('T')[0]}
            className="flex-1 p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
          />
          <button
            onClick={addBlockedDate}
            className="px-6 py-3 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors font-medium"
          >
            Block Date
          </button>
        </div>

        {settings.blockedDates.length > 0 ? (
          <div className="space-y-3">
            <h3 className="font-medium text-gray-900">Blocked Dates:</h3>
            <div className="grid gap-3">
              {settings.blockedDates.map((date) => (
                <div
                  key={date}
                  className="flex items-center justify-between p-3 bg-red-50 border border-red-200 rounded-lg"
                >
                  <span className="text-red-800 font-medium">
                    {formatDate(date)}
                  </span>
                  <button
                    onClick={() => removeBlockedDate(date)}
                    className="text-red-600 hover:text-red-800 transition-colors"
                  >
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <p className="text-gray-500 italic">No blocked dates set.</p>
        )}
      </div>

      {/* Info Section */}
      <div className="bg-blue-50 p-6 rounded-2xl border border-blue-200">
        <div className="flex items-start">
          <svg className="w-6 h-6 text-blue-600 mt-0.5 mr-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          <div>
            <h3 className="font-medium text-blue-900 mb-2">How it works</h3>
            <ul className="text-sm text-blue-800 space-y-1">
              <li>• Clients won't see blocked days or dates in the booking calendar</li>
              <li>• Working days show when you're generally available</li>
              <li>• Blocked days override working days (useful for weekly offs)</li>
              <li>• Blocked dates are for specific one-time unavailability</li>
              <li>• Changes take effect immediately for new bookings</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AvailabilitySettings;
