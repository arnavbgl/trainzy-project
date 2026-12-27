import React, { useState, useEffect } from 'react';
import ApiService from '../../services/api';
import toast from 'react-hot-toast';

const Profile = ({ trainerData, onUpdate }) => {
  const [formData, setFormData] = useState({
    specialization: trainerData?.specialization || [],
    certifications: trainerData?.certifications || [],
    experienceYears: trainerData?.experienceYears || '',
    hourlyRate: trainerData?.hourlyRate || '',
    bio: trainerData?.bio || ''
  });
  const [saving, setSaving] = useState(false);

  const specializations = [
    'Weight Training', 'Yoga & Pilates', 'CrossFit', 'Cardio', 'Bodybuilding', 
    'Nutrition & Diet', 'Dance Fitness', 'Sports Training', 'Rehabilitation', 
    'Martial Arts', 'Swimming', 'Running', 'Cycling'
  ];


  useEffect(() => {
    if (trainerData) {
      setFormData({
        specialization: trainerData.specialization || [],
        certifications: trainerData.certifications || [],
        experienceYears: trainerData.experienceYears || '',
        hourlyRate: trainerData.hourlyRate || '',
        bio: trainerData.bio || ''
      });
    }
  }, [trainerData]);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleArrayChange = (field, value, checked) => {
    setFormData(prev => ({
      ...prev,
      [field]: checked 
        ? [...prev[field], value]
        : prev[field].filter(item => item !== value)
    }));
  };

  const handleCertificationChange = (index, value) => {
    const newCerts = [...formData.certifications];
    newCerts[index] = value;
    setFormData(prev => ({ ...prev, certifications: newCerts }));
  };

  const addCertification = () => {
    setFormData(prev => ({ ...prev, certifications: [...prev.certifications, ''] }));
  };

  const removeCertification = (index) => {
    const newCerts = formData.certifications.filter((_, i) => i !== index);
    setFormData(prev => ({ ...prev, certifications: newCerts }));
  };

  const handleSave = async () => {
    try {
      setSaving(true);
      const response = await ApiService.updateTrainerProfile(formData);
      if (response.success) {
        onUpdate(response.data);
        toast.success('Profile updated successfully!', {
          duration: 4000,
          position: 'top-right',
        });
      }
    } catch (error) {
      console.error('Error updating profile:', error);
      toast.error('Failed to update profile. Please try again.', {
        duration: 4000,
        position: 'top-right',
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-gray-900">Profile Management</h1>
      
      {/* Specializations */}
      <div className="bg-white p-6 rounded-2xl shadow-md">
        <h3 className="text-lg font-semibold mb-4">Specializations</h3>
        <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
          {specializations.map((spec) => (
            <label key={spec} className="flex items-center">
              <input
                type="checkbox"
                checked={formData.specialization.includes(spec)}
                onChange={(e) => handleArrayChange('specialization', spec, e.target.checked)}
                className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
              />
              <span className="ml-2 text-sm text-gray-700">{spec}</span>
            </label>
          ))}
        </div>
      </div>

      {/* Experience and Pricing */}
      <div className="bg-white p-6 rounded-2xl shadow-md">
        <h3 className="text-lg font-semibold mb-4">Experience & Pricing</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Years of Experience</label>
            <input
              type="number"
              name="experienceYears"
              value={formData.experienceYears}
              onChange={handleInputChange}
              className="w-full p-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500"
              placeholder="Years of experience"
              min="0"
              max="50"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Hourly Rate (₹)</label>
            <input
              type="number"
              name="hourlyRate"
              value={formData.hourlyRate}
              onChange={handleInputChange}
              className="w-full p-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500"
              placeholder="Enter hourly rate"
              min="100"
              max="10000"
            />
          </div>
        </div>
      </div>

      {/* Bio */}
      <div className="bg-white p-6 rounded-2xl shadow-md">
        <h3 className="text-lg font-semibold mb-4">About You</h3>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Bio</label>
          <textarea
            name="bio"
            value={formData.bio}
            onChange={handleInputChange}
            rows={4}
            className="w-full p-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500"
            placeholder="Tell clients about yourself..."
          />
        </div>
      </div>

      <button 
        onClick={handleSave}
        disabled={saving}
        className="bg-blue-600 text-white px-6 py-3 rounded-xl hover:bg-blue-700 transition-colors disabled:opacity-50"
      >
        {saving ? 'Saving...' : 'Save Profile'}
      </button>
    </div>
  );
};

export default Profile;