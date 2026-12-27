import React, { useState, useEffect } from 'react';
import ApiService from '../../services/api';
import toast from 'react-hot-toast';

const Schedule = ({ trainerData, onUpdate }) => {
  const [formData, setFormData] = useState({
    availability: trainerData?.availability || {},
    serviceAreas: trainerData?.serviceAreas || [],
    maxStudentsPerSession: trainerData?.maxStudentsPerSession || '',
    equipmentProvided: trainerData?.equipmentProvided || []
  });
  const [saving, setSaving] = useState(false);

  const timeSlots = [
    '06:00', '07:00', '08:00', '09:00', '10:00', '11:00', '12:00',
    '13:00', '14:00', '15:00', '16:00', '17:00', '18:00', '19:00', '20:00', '21:00'
  ];

  const equipmentOptions = [
    'Dumbbells', 'Resistance Bands', 'Yoga Mats', 'Kettlebells', 'TRX', 
    'Medicine Balls', 'Foam Rollers', 'Jump Ropes', 'Suspension Trainers'
  ];

  useEffect(() => {
    if (trainerData) {
      setFormData({
        availability: trainerData.availability || {},
        serviceAreas: trainerData.serviceAreas || [],
        maxStudentsPerSession: trainerData.maxStudentsPerSession || '',
        equipmentProvided: trainerData.equipmentProvided || []
      });
    }
  }, [trainerData]);

  const handleAvailabilityChange = (day, field, value) => {
    setFormData(prev => ({
      ...prev,
      availability: {
        ...prev.availability,
        [day]: {
          ...prev.availability[day],
          [field]: value
        }
      }
    }));
  };

  const handleTimeSlotToggle = (day, timeSlot) => {
    setFormData(prev => {
      const currentSlots = prev.availability[day]?.slots || [];
      const newSlots = currentSlots.includes(timeSlot)
        ? currentSlots.filter(slot => slot !== timeSlot)
        : [...currentSlots, timeSlot].sort();
      
      return {
        ...prev,
        availability: {
          ...prev.availability,
          [day]: {
            ...prev.availability[day],
            slots: newSlots
          }
        }
      };
    });
  };

  const handleSave = async () => {
    try {
      setSaving(true);
      const response = await ApiService.updateTrainerSchedule(formData);
      if (response.success) {
        onUpdate(response.data);
        toast.success('Schedule updated successfully!', {
          duration: 4000,
          position: 'top-right',
        });
      }
    } catch (error) {
      console.error('Error updating schedule:', error);
      toast.error('Failed to update schedule. Please try again.', {
        duration: 4000,
        position: 'top-right',
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-gray-900">Schedule & Availability</h1>
      
      {/* Weekly Availability */}
      <div className="bg-white p-6 rounded-2xl shadow-md">
        <h3 className="text-lg font-semibold mb-4">Weekly Availability</h3>
        <div className="space-y-4">
          {['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'].map((day) => (
            <div key={day} className="border border-gray-200 rounded-lg p-4">
              <div className="flex items-center mb-3">
                <input
                  type="checkbox"
                  checked={formData.availability[day]?.available || false}
                  onChange={(e) => handleAvailabilityChange(day, 'available', e.target.checked)}
                  className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                />
                <span className="ml-2 text-sm font-medium text-gray-900 capitalize">{day}</span>
              </div>
              
              {formData.availability[day]?.available && (
                <div className="grid grid-cols-4 md:grid-cols-8 gap-2">
                  {timeSlots.map((slot) => (
                    <button
                      key={slot}
                      type="button"
                      onClick={() => handleTimeSlotToggle(day, slot)}
                      className={`px-2 py-1 text-xs rounded transition duration-300 ${
                        formData.availability[day]?.slots?.includes(slot)
                          ? 'bg-blue-600 text-white'
                          : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                      }`}
                    >
                      {slot}
                    </button>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Session Settings */}
      <div className="bg-white p-6 rounded-2xl shadow-md">
        <h3 className="text-lg font-semibold mb-4">Session Settings</h3>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Max Students Per Session</label>
          <select
            value={formData.maxStudentsPerSession}
            onChange={(e) => setFormData(prev => ({ ...prev, maxStudentsPerSession: e.target.value }))}
            className="w-full p-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500"
          >
            <option value="">Select max students</option>
            <option value="1">1 (One-on-One)</option>
            <option value="2-5">2-5 (Small Group)</option>
            <option value="6-10">6-10 (Medium Group)</option>
            <option value="10+">10+ (Large Group)</option>
          </select>
        </div>
      </div>

      <button 
        onClick={handleSave}
        disabled={saving}
        className="bg-blue-600 text-white px-6 py-3 rounded-xl hover:bg-blue-700 transition-colors disabled:opacity-50"
      >
        {saving ? 'Saving...' : 'Save Schedule'}
      </button>
    </div>
  );
};

export default Schedule;