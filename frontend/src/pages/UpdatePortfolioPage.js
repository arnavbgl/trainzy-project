import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import useAuthenticatedApi from '../hooks/useAuthenticatedApi';
import toast, { Toaster } from 'react-hot-toast';
import { MapContainer, TileLayer, Marker, Popup, useMapEvents, useMap } from 'react-leaflet';
import L from 'leaflet';

// Add custom CSS for mobile improvements
const customStyles = `
  .scrollbar-hide {
    -ms-overflow-style: none;
    scrollbar-width: none;
  }
  .scrollbar-hide::-webkit-scrollbar {
    display: none;
  }
`;

// Inject styles
if (typeof document !== 'undefined' && !document.getElementById('portfolio-mobile-styles')) {
  const style = document.createElement('style');
  style.id = 'portfolio-mobile-styles';
  style.textContent = customStyles;
  document.head.appendChild(style);
}

const UpdatePortfolioPage = () => {
  const navigate = useNavigate();
  const { apiService, isAuthenticated, user } = useAuthenticatedApi();
  
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [activeSection, setActiveSection] = useState('basic');
  const [showPreview, setShowPreview] = useState(true);
  const [portfolioStatus, setPortfolioStatus] = useState('pending');
  const [validationErrors, setValidationErrors] = useState({});
  
  const [portfolioData, setPortfolioData] = useState({
    // Basic Information
    name: '',
    title: '',
    heroHeadlineLine1: '',
    heroHeadlineLine2: '',
    heroDescription: '',
    bio: '',
    city: '',
    location: {
      type: 'Point',
      coordinates: [0, 0] // [longitude, latitude] in GeoJSON format
    },
    experience: '',
    happyClients: '',
    
    // Specializations
    specializations: [],
    certifications: [],
    
    // Media
    heroImage1: '',
    heroImage2: '',
    profileImage: '',
    listingImage: '',
    
    // Services
    services: {
      personal: { enabled: false, price: '' },
      group: { enabled: false, price: '' },
      online: { enabled: false, price: '' }
    },
    
    // Training Locations - which locations trainer offers
    trainingLocations: {
      myGym: false,          // Client comes to trainer's gym
      clientHome: false      // Trainer goes to client's home  
    },
    
    // Testimonials
    testimonials: [],
    
    // Blog Posts
    blogPosts: [],
    
    // Contact & Social
    phone: '',
    email: '',
    website: '',
    instagram: '',
    youtube: '',
    
    // Additional Info
    availableTimes: [],
    achievements: [],
    sessionTypes: [],
    
    // Gym Information
    gymInfo: {
      name: '',
      address: '',
      coordinates: { lat: '', lng: '' },
      membershipRequired: false,
      membershipDetails: ''
    }
  });

  // Compute profile completion progress and missing items
  const profileCompletion = React.useMemo(() => {
    const data = portfolioData || {};
    let totalChecks = 0;
    let passedChecks = 0;
    const missingItems = [];

    const addCheck = (condition, label) => {
      totalChecks += 1;
      if (condition) passedChecks += 1; else missingItems.push(label);
    };

    const hasName = !!(data.name && data.name.trim().length >= 2);
    const hasTitle = !!(data.title && data.title.trim().length >= 5);
    const hasBio = !!(data.bio && data.bio.trim().length >= 50);
    const hasCity = !!(data.city && data.city.trim().length >= 2);
    const hasProfileImage = !!data.profileImage;
    const hasListingImage = !!data.listingImage;
    const hasHero1 = !!data.heroImage1;
    const hasHero2 = !!data.heroImage2;
    const hasSpecializations = Array.isArray(data.specializations) && data.specializations.length > 0;
    const enabledServices = data.services ? Object.values(data.services).filter(s => s && s.enabled) : [];
    const hasEnabledService = enabledServices.length > 0;
    const allEnabledServicesPriced = enabledServices.every(s => parseFloat(s.price) >= 50);
    const hasAvailableTimes = Array.isArray(data.availableTimes) && data.availableTimes.length > 0;
    const hasExperience = !!(data.experience && data.experience.trim().length > 0);
    const hasAnyAchievementOrCert = (
      (Array.isArray(data.certifications) && data.certifications.filter(x => x && x.trim()).length > 0) ||
      (Array.isArray(data.achievements) && data.achievements.filter(x => x && x.trim()).length > 0)
    );
    const phoneValid = !!data.phone; // validation already enforced elsewhere; presence counts
    const emailPresent = !!data.email;
    const websiteOrSocial = !!(data.website || data.instagram || data.youtube);
    const personalEnabled = !!(data.services && data.services.personal && data.services.personal.enabled);
    const gymCoordsPresent = !!(data.gymInfo && data.gymInfo.coordinates && data.gymInfo.coordinates.lat && data.gymInfo.coordinates.lng);

    addCheck(hasName, 'Add your full name');
    addCheck(hasTitle, 'Add your professional title');
    addCheck(hasBio, 'Write a bio (min 50 chars)');
    addCheck(hasCity, 'Set your city/location');
    addCheck(hasProfileImage, 'Upload profile image');
    addCheck(hasListingImage, 'Upload listing image');
    addCheck(hasHero1, 'Upload hero image 1');
    addCheck(hasHero2, 'Upload hero image 2');
    addCheck(hasSpecializations, 'Select at least one specialization');
    addCheck(hasEnabledService, 'Enable at least one service');
    addCheck(allEnabledServicesPriced, 'Set price for enabled services (≥ ₹50)');
    addCheck(hasAvailableTimes, 'Select available time slots');
    addCheck(hasExperience, 'Add your experience');
    addCheck(hasAnyAchievementOrCert, 'Add certifications or achievements');
    addCheck(phoneValid, 'Add a phone number');
    addCheck(emailPresent, 'Add an email');
    addCheck(websiteOrSocial, 'Add a website or social link');
    if (personalEnabled) {
      addCheck(gymCoordsPresent, 'Set gym location');
    }

    const percent = totalChecks > 0 ? Math.round((passedChecks / totalChecks) * 100) : 0;
    return { percent, missingItems };
  }, [portfolioData]);

  const specializationOptions = [
    'Weight Training', 'Yoga & Pilates', 'CrossFit', 'Cardio', 'Bodybuilding', 
    'Nutrition & Diet', 'Dance Fitness', 'Sports Training', 'Rehabilitation', 
    'Martial Arts', 'Swimming', 'Running', 'Cycling', 'Functional Training',
    'Strength Training', 'HIIT', 'Flexibility Training', 'Core Training'
  ];

  const predefinedServices = [
    { id: 'personal', name: 'Personal Training', defaultPrice: '1500' },
    // { id: 'group', name: 'Group Training', defaultPrice: '800' },
    { id: 'online', name: 'Online Training', defaultPrice: '1000' }
  ];

  const availableTimeOptions = [
    '6:00 AM', '7:00 AM', '8:00 AM', '9:00 AM', '10:00 AM', '11:00 AM',
    '12:00 PM', '1:00 PM', '2:00 PM', '3:00 PM', '4:00 PM',
    '5:00 PM', '6:00 PM', '7:00 PM', '8:00 PM', '9:00 PM'
  ];

  // Helper function to validate numeric fields
  const validateNumericField = (value, min = 0, max = Infinity) => {
    if (!value && value !== 0) return null; // Allow empty values
    
    const numValue = parseInt(value, 10);
    if (isNaN(numValue)) return 'Please enter a valid number';
    if (numValue < min) return `Value must be at least ${min}`;
    if (numValue > max) return `Value must be at most ${max}`;
    
    return null;
  };

  // Validation functions
  const validateField = (field, value) => {
    const errors = {};
    
    switch (field) {
      case 'name':
        if (!value || value.trim().length < 2) {
          errors.name = 'Name must be at least 2 characters long';
        }
        break;
      case 'title':
        if (!value || value.trim().length < 5) {
          errors.title = 'Professional title must be at least 5 characters long';
        }
        break;
      case 'bio':
        if (!value || value.trim().length < 50) {
          errors.bio = 'Bio must be at least 50 characters long';
        } else if (value.length > 1000) {
          errors.bio = 'Bio must not exceed 1000 characters';
        }
        break;
      case 'city':
        if (!value || value.trim().length < 2) {
          errors.city = 'City is required';
        }
        break;
      case 'experience':
        const experienceError = validateNumericField(value, 0, 50);
        if (experienceError) {
          errors.experience = experienceError;
        }
        break;
      case 'happyClients':
        const happyClientsError = validateNumericField(value, 0, 10000);
        if (happyClientsError) {
          errors.happyClients = happyClientsError;
        }
        break;
      case 'phone':
        const phoneRegex = /^[+]?[\d\s\-\(\)]{10,15}$/;
        if (value && !phoneRegex.test(value)) {
          errors.phone = 'Please enter a valid phone number';
        }
        break;
      case 'email':
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (value && !emailRegex.test(value)) {
          errors.email = 'Please enter a valid email address';
        }
        break;
      case 'website':
        const urlRegex = /^(https?:\/\/)?([\da-z\.-]+)\.([a-z\.]{2,6})([\/\w \.-]*)*\/?$/;
        if (value && !urlRegex.test(value)) {
          errors.website = 'Please enter a valid website URL';
        }
        break;
      case 'instagram':
        if (value && !value.startsWith('@') && !value.includes('instagram.com')) {
          errors.instagram = 'Instagram handle should start with @ or be a full URL';
        }
        break;
      case 'youtube':
        if (value && !value.includes('youtube.com') && !value.includes('youtu.be')) {
          errors.youtube = 'Please enter a valid YouTube URL';
        }
        break;
      default:
        break;
    }
    
    return errors;
  };

  const validateServices = (services) => {
    const errors = {};
    
    Object.keys(services).forEach(serviceId => {
      const service = services[serviceId];
      if (service.enabled) {
        // Check if price is empty or invalid
        if (!service.price || service.price.trim() === '') {
          errors[`service_${serviceId}`] = 'Service price is required';
        } else {
          const price = parseFloat(service.price);
          if (isNaN(price) || price < 50) {
            errors[`service_${serviceId}`] = 'Service price must be at least ₹50';
          }
        }
      }
    });
    
    return errors;
  };

  const validateRequiredFields = (data) => {
    const errors = {};
    const requiredFields = ['name', 'title', 'bio', 'city'];
    
    requiredFields.forEach(field => {
      if (!data[field] || data[field].trim() === '') {
        errors[field] = `${field.charAt(0).toUpperCase() + field.slice(1)} is required`;
      }
    });

    // Check if at least one specialization is selected
    if (!data.specializations || data.specializations.length === 0) {
      errors.specializations = 'Please select at least one specialization';
    }

    // Check if at least one service is enabled
    const enabledServices = Object.values(data.services).filter(service => service.enabled);
    if (enabledServices.length === 0) {
      errors.services = 'Please enable at least one service';
    }

    // Validate image requirements
    if (!data.profileImage) {
      errors.profileImage = 'Profile image is required';
    }
    if (!data.listingImage) {
      errors.listingImage = 'Listing image is required';
    }

    return errors;
  };

  const validateAllFields = (data) => {
    const errors = {
      ...validateRequiredFields(data),
      ...validateServices(data.services)
    };

    // Validate individual fields
    Object.keys(data).forEach(field => {
      const fieldErrors = validateField(field, data[field]);
      Object.assign(errors, fieldErrors);
    });

    return errors;
  };

  useEffect(() => {
    if (isAuthenticated) {
      fetchPortfolioData();
      // Get user's current location with fallback
      getCurrentLocationWithFallback();
    }
  }, [isAuthenticated]);

  const getCurrentLocationWithFallback = async () => {
    // First try to get current location
    if (navigator.geolocation) {
      try {
        const position = await new Promise((resolve, reject) => {
          navigator.geolocation.getCurrentPosition(
            resolve,
            reject,
            { enableHighAccuracy: true, timeout: 10000, maximumAge: 300000 }
          );
        });
        
        setPortfolioData(prev => ({
          ...prev,
          location: {
            type: 'Point',
            coordinates: [position.coords.longitude, position.coords.latitude]
          }
        }));
      
        
      } catch (error) {
        console.error('Error getting location:', error);
      }
    }
  };


  const requestLocationPermission = () => {
    if (navigator.geolocation) {
      getCurrentLocationWithFallback();
    } else {
      toast.error('Location services not supported by your browser.', {
        duration: 4000,
        position: 'top-right',
      });
    }
  };

  const fetchPortfolioData = async () => {
    try {
      setLoading(true);
      
      // Get profile data from API
      const response = await apiService.get('api/trainer/profile-data');
      
      if (!response.success) {
        throw new Error(response.data.message || 'Failed to fetch portfolio data');
      }

      const { user, trainer } = response.data;
      
      // Set portfolio status
      setPortfolioStatus(trainer?.portfolioStatus || 'pending');
      
      // Transform API data to match our portfolio structure
      const transformedData = {
        _id: trainer?._id || '',
        // Basic Information
        name: trainer?.name || '',
        title: trainer?.title || 'Certified Personal Trainer',
        heroHeadlineLine1: trainer?.heroHeadlineLine1 || 'We Train To Live',
        heroHeadlineLine2: trainer?.heroHeadlineLine2 || 'A Healthy Life',
        heroDescription: trainer?.heroDescription || `Meet ${user?.firstName + ' ' + user?.lastName || ''}, your dedicated fitness coach specializing in weight training. Transform your body and mind with personalized training sessions designed just for you.`,
        bio: trainer?.bio || '',
        city: trainer?.city || '',
        location: trainer?.location || {
          type: 'Point',
          coordinates: [0, 0]
        },
        experience: trainer?.experience || '',
        happyClients: trainer?.happyClients || '',
        
        // Specializations
        specializations: trainer?.specializations || [],
        certifications: trainer?.certifications || [],
        achievements: trainer?.achievements || [],
        
        // Media
        heroImage1: trainer?.heroImage1 || '',
        heroImage2: trainer?.heroImage2 || '',
        profileImage: trainer?.profileImage || '',
        listingImage: trainer?.listingImage || '',
        
        // Services
        services: trainer?.services || {
          personal: { enabled: false, price: '' },
          group: { enabled: false, price: '' },
          online: { enabled: false, price: '' }
        },
        
        // Contact & Social
        phone: trainer?.phone || '',
        email: user?.email || '',
        website: trainer?.website || '',
        instagram: trainer?.instagram || '',
        youtube: trainer?.youtube || '',
        
        // Additional Info
        availableTimes: trainer?.availableTimes || [],
        sessionTypes: trainer?.sessionTypes || [],
        
        // Training Locations
        trainingLocations: trainer?.trainingLocations || {
          myGym: true,
          clientHome: true
        },
        
          // Gym Information
        gymInfo: trainer?.gymInfo || {
          name: '',
          address: '',
          coordinates: { lat: '', lng: '' },
          membershipRequired: false,
          membershipDetails: ''
        }
      };

      setPortfolioData(transformedData);
      
    } catch (error) {
      console.error('Error fetching portfolio data:', error);
      toast.error(error.message || 'Failed to fetch portfolio data. Please try again.', {
        duration: 4000,
        position: 'top-right',
      });
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (field, value) => {
    setPortfolioData(prev => ({ ...prev, [field]: value }));
    
    // Clear validation error for this field when user starts typing
    if (validationErrors[field]) {
      setValidationErrors(prev => ({
        ...prev,
        [field]: undefined
      }));
    }
    
    // Real-time validation for certain fields
    if (['name', 'title', 'bio', 'city', 'experience', 'happyClients', 'phone', 'email', 'website', 'instagram', 'youtube'].includes(field)) {
      const fieldErrors = validateField(field, value);
      if (Object.keys(fieldErrors).length > 0) {
        setValidationErrors(prev => ({
          ...prev,
          ...fieldErrors
        }));
      }
    }
  };

  const handleArrayChange = (field, value, checked) => {
    setPortfolioData(prev => ({
      ...prev,
      [field]: checked 
        ? [...prev[field], value]
        : prev[field].filter(item => item !== value)
    }));
  };

  const handleServiceToggle = (serviceId, enabled) => {
    setPortfolioData(prev => ({
      ...prev,
      services: {
        ...prev.services,
        [serviceId]: {
          ...prev.services[serviceId],
          enabled: enabled
        }
      }
    }));
  };

  const handleServicePriceChange = (serviceId, price) => {
    setPortfolioData(prev => ({
      ...prev,
      services: {
        ...prev.services,
        [serviceId]: {
          ...prev.services[serviceId],
          price: price
        }
      }
    }));

    // Clear validation error for this service when user starts typing
    const serviceErrorKey = `service_${serviceId}`;
    if (validationErrors[serviceErrorKey]) {
      setValidationErrors(prev => ({
        ...prev,
        [serviceErrorKey]: undefined
      }));
    }

    // Real-time validation for service pricing
    if (price && price.trim() !== '') {
      const priceNum = parseFloat(price);
      if (isNaN(priceNum) || priceNum < 50) {
        setValidationErrors(prev => ({
          ...prev,
          [serviceErrorKey]: 'Service price must be at least ₹50'
        }));
      }
    }
    // Note: We don't show "required" error in real-time, only on save attempt
  };

  const handleGymInfoChange = (field, value) => {
    setPortfolioData(prev => ({
      ...prev,
      gymInfo: {
        ...prev.gymInfo,
        [field]: value
      }
    }));
  };

  const handleTestimonialChange = (index, field, value) => {
    setPortfolioData(prev => ({
      ...prev,
      testimonials: prev.testimonials.map((testimonial, i) => 
        i === index ? { ...testimonial, [field]: value } : testimonial
      )
    }));
  };

  const addTestimonial = () => {
    setPortfolioData(prev => ({
      ...prev,
      testimonials: [...prev.testimonials, { name: '', text: '', rating: 5 }]
    }));
  };

  const removeTestimonial = (index) => {
    setPortfolioData(prev => ({
      ...prev,
      testimonials: prev.testimonials.filter((_, i) => i !== index)
    }));
  };

  const handleSave = async () => {
    try {
      setSaving(true);
      
      // Validate all fields before saving
      const errors = validateAllFields(portfolioData);
      
      if (Object.keys(errors).length > 0) {
        setValidationErrors(errors);
        
        // Find the first section with errors to navigate user there
        const errorFields = Object.keys(errors);
        let targetSection = 'basic';
        
        if (errorFields.some(field => ['specializations'].includes(field))) {
          targetSection = 'specializations';
        } else if (errorFields.some(field => ['profileImage', 'listingImage', 'heroImage1', 'heroImage2'].includes(field))) {
          targetSection = 'media';
        } else if (errorFields.some(field => field.startsWith('service_') || field === 'services')) {
          targetSection = 'services';
        } else if (errorFields.some(field => ['phone', 'email', 'website', 'instagram', 'youtube'].includes(field))) {
          targetSection = 'contact';
        }
        
        setActiveSection(targetSection);
        
        toast.error('Please fix the validation errors before saving.', {
          duration: 4000,
          position: 'top-right',
        });
        return;
      }

      if(portfolioData.gymInfo?.coordinates?.lng && portfolioData.gymInfo?.coordinates?.lat){
        portfolioData.location = {
          type: 'Point',
          coordinates: [portfolioData.gymInfo.coordinates.lng, portfolioData.gymInfo.coordinates.lat]
        };
      }

      const response = await apiService.updateTrainerPortfolio(portfolioData);
      
      toast.success(response.message || 'Portfolio updated successfully! Changes will be reflected after admin approval.', {
        duration: 4000,
        position: 'top-right',
      });
      
      // Clear validation errors on successful save
      setValidationErrors({});
      
    } catch (error) {
      console.error('Error saving portfolio:', error);
      
      // Handle backend validation errors
      if (error.response?.data?.errors) {
        setValidationErrors(error.response.data.errors);
        
        // Find the first section with errors to navigate user there
        const errorFields = Object.keys(error.response.data.errors);
        let targetSection = 'basic';
        
        if (errorFields.some(field => ['specializations'].includes(field))) {
          targetSection = 'specializations';
        } else if (errorFields.some(field => ['profileImage', 'listingImage', 'heroImage1', 'heroImage2'].includes(field))) {
          targetSection = 'media';
        } else if (errorFields.some(field => field.startsWith('service_') || field === 'services')) {
          targetSection = 'services';
        } else if (errorFields.some(field => ['phone', 'email', 'website', 'instagram', 'youtube'].includes(field))) {
          targetSection = 'contact';
        }
        
        setActiveSection(targetSection);
        
        toast.error(error.response.data.message || 'Please fix the validation errors before saving.', {
          duration: 4000,
          position: 'top-right',
        });
      } else {
        toast.error(error.message || 'Failed to save portfolio. Please try again.', {
          duration: 4000,
          position: 'top-right',
        });
      }
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-green-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading portfolio data...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Toaster />
      {/* Header */}
      <div className="bg-white shadow-sm">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="py-4 sm:py-6">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between space-y-4 sm:space-y-0">
              <div className="flex-1">
                <button 
                  onClick={() => navigate('/')}
                  className="text-green-600 hover:text-green-700 flex items-center mb-2"
                >
                  <svg className="w-5 h-5 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
                  </svg>
                  Back to Details
                </button>
                <h1 className="text-2xl sm:text-3xl font-bold text-gray-900">Update Portfolio</h1>
                <p className="text-gray-600 mt-1 text-sm sm:text-base">Manage your trainer profile and portfolio information</p>

                {/* Profile completion bar */}
                <div className="mt-3 sm:mt-4">
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-xs sm:text-sm text-gray-700 font-medium">Profile completion</span>
                    <span className="text-xs sm:text-sm text-gray-600">{profileCompletion.percent}%</span>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-2">
                    <div
                      className="bg-green-600 h-2 rounded-full transition-all"
                      style={{ width: `${profileCompletion.percent}%` }}
                    />
                  </div>
                  {profileCompletion.missingItems.length > 0 && (
                    <div className="mt-2 text-xs text-gray-600">
                      <span className="font-medium">Next steps:</span> {profileCompletion.missingItems.slice(0,3).join(', ')}{profileCompletion.missingItems.length > 3 ? '…' : ''}
                    </div>
                  )}
                </div>
              </div>
              <div className="flex flex-col sm:flex-row space-y-2 sm:space-y-0 sm:space-x-3">
                {/* Portfolio Status Display */}
                <div className="flex items-center space-x-2">
                  <span className="text-sm text-gray-600">Portfolio Status:</span>
                  <span className={`px-3 py-1 rounded-full text-xs font-medium ${
                    portfolioStatus === 'approved' 
                      ? 'bg-green-100 text-green-800' 
                      : portfolioStatus === 'rejected' 
                      ? 'bg-red-100 text-red-800'
                      : portfolioStatus === 'pending_review'
                      ? 'bg-blue-100 text-blue-800'
                      : 'bg-yellow-100 text-yellow-800'
                  }`}>
                    {portfolioStatus === 'approved' ? '✅ Approved' : 
                     portfolioStatus === 'rejected' ? '❌ Rejected' :
                     portfolioStatus === 'pending_review' ? '⏳ Under Review' : 
                     '⏳ Pending'}
                  </span>
                </div>
                <button
                  onClick={handleSave}
                  disabled={saving}
                  className="w-full sm:w-auto px-6 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50 transition-colors text-sm font-medium"
                >
                  {saving ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="bg-white border-b">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <nav className="flex overflow-x-auto space-x-4 sm:space-x-8 scrollbar-hide">
            {[
              { id: 'basic', name: 'Basic Info' },
              { id: 'specializations', name: 'Skills & Certifications' },
              { id: 'media', name: 'Photos & Gallery' },
              { id: 'services', name: 'Services & Pricing' },
              ...(portfolioData.services.personal.enabled ? [{ id: 'gym', name: 'Gym Information' }] : []),
              // { id: 'testimonials', name: 'Testimonials' },
              { id: 'contact', name: 'Contact & Social' }
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveSection(tab.id)}
                className={`py-4 px-2 sm:px-1 border-b-2 font-medium text-xs sm:text-sm whitespace-nowrap flex-shrink-0 ${
                  activeSection === tab.id
                    ? 'border-green-500 text-green-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
              >
                {tab.name}
              </button>
            ))}
          </nav>
        </div>
      </div>

      {/* Content Area */}
      <div className="max-w-full mx-auto px-4 sm:px-6 lg:px-8 py-4 sm:py-8">
        <div className={`flex gap-4 sm:gap-8 ${showPreview ? 'flex-col lg:flex-row' : ''}`}>
          {/* Edit Form */}
          <div className={showPreview ? 'lg:w-1/2' : 'max-w-6xl mx-auto'}>
            {activeSection === 'basic' && (
              <BasicInfoSection 
                data={portfolioData} 
                onChange={handleInputChange}
                availableTimeOptions={availableTimeOptions}
                onArrayChange={handleArrayChange}
                onRequestLocation={requestLocationPermission}
                validationErrors={validationErrors}
              />
            )}
            {activeSection === 'specializations' && (
              <SpecializationsSection 
                data={portfolioData} 
                onChange={handleInputChange}
                onArrayChange={handleArrayChange}
                specializationOptions={specializationOptions}
                validationErrors={validationErrors}
              />
            )}
            {activeSection === 'media' && (
              <MediaSection 
                data={portfolioData} 
                onChange={handleInputChange}
                apiService={apiService}
                validationErrors={validationErrors}
              />
            )}
            {activeSection === 'services' && (
              <ServicesSection 
                data={portfolioData} 
                predefinedServices={predefinedServices}
                onServiceToggle={handleServiceToggle}
                onServicePriceChange={handleServicePriceChange}
                validationErrors={validationErrors}
              />
            )}
            {activeSection === 'gym' && portfolioData.services.personal.enabled && (
              <GymInfoSection 
                data={portfolioData} 
                onChange={handleGymInfoChange}
                validationErrors={validationErrors}
              />
            )}
            {activeSection === 'testimonials' && (
              <TestimonialsSection 
                data={portfolioData} 
                onChange={handleTestimonialChange}
                onAdd={addTestimonial}
                onRemove={removeTestimonial}
                validationErrors={validationErrors}
              />
            )}
            {activeSection === 'contact' && (
              <ContactSection 
                data={portfolioData} 
                onChange={handleInputChange}
                validationErrors={validationErrors}
              />
            )}
          </div>

          {/* Live Preview */}
          {showPreview && (
            <div className="lg:w-1/2">
              <div className="sticky top-4 sm:top-8">
                <div className="bg-white rounded-xl shadow-lg border border-gray-200">
                  <div className="bg-gray-50 px-4 py-3 rounded-t-xl border-b border-gray-200">
                    <h3 className="text-base sm:text-lg font-semibold text-gray-900 flex items-center">
                      <svg className="w-4 h-4 sm:w-5 sm:h-5 mr-2 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                      </svg>
                      Live Preview
                    </h3>
                  </div>
                  <div className="p-2 sm:p-4 max-h-screen overflow-y-auto">
                    <ProfilePreview data={portfolioData} />
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

// Input field with validation error display
const InputField = ({ label, type = "text", value, onChange, placeholder, error, required = false, className = "", ...props }) => (
  <div className={className}>
    <label className="block text-sm font-medium text-gray-700 mb-2">
      {label} {required && <span className="text-red-500">*</span>}
    </label>
    <input
      type={type}
      value={value}
      onChange={onChange}
      className={`w-full p-3 border rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent text-sm sm:text-base ${
        error ? 'border-red-500' : 'border-gray-300'
      }`}
      placeholder={placeholder}
      {...props}
    />
    {error && <p className="text-red-500 text-sm mt-1">{error}</p>}
  </div>
);

// Textarea field with validation error display
const TextareaField = ({ label, value, onChange, placeholder, error, required = false, className = "", ...props }) => (
  <div className={className}>
    <label className="block text-sm font-medium text-gray-700 mb-2">
      {label} {required && <span className="text-red-500">*</span>}
    </label>
    <textarea
      value={value}
      onChange={onChange}
      className={`w-full p-3 border rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent text-sm sm:text-base ${
        error ? 'border-red-500' : 'border-gray-300'
      }`}
      placeholder={placeholder}
      {...props}
    />
    {error && <p className="text-red-500 text-sm mt-1">{error}</p>}
  </div>
);

// Basic Info Section Component
const BasicInfoSection = ({ data, onChange, availableTimeOptions, onArrayChange, onRequestLocation, validationErrors }) => (
  <div className="space-y-4 sm:space-y-6">
    <h2 className="text-xl sm:text-2xl font-bold text-gray-900">Basic Information</h2>
    
    <div className="bg-white rounded-xl shadow-sm p-4 sm:p-6">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6">
        <InputField
          label="Full Name"
          value={data.name}
          onChange={(e) => onChange('name', e.target.value)}
          placeholder="John Doe"
          error={validationErrors.name}
          required
          className="sm:col-span-2 md:col-span-1"
        />
        <InputField
          label="Professional Title"
          value={data.title}
          onChange={(e) => onChange('title', e.target.value)}
          placeholder="Certified Personal Trainer"
          error={validationErrors.title}
          required
          className="sm:col-span-2 md:col-span-1"
        />
        <div className="sm:col-span-2 md:col-span-1">
          <label className="block text-sm font-medium text-gray-700 mb-2">Hero Headline - Line 1</label>
          <input
            type="text"
            value={data.heroHeadlineLine1}
            onChange={(e) => onChange('heroHeadlineLine1', e.target.value)}
            className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent text-sm sm:text-base"
            placeholder="We Train To Live"
          />
        </div>
        <div className="sm:col-span-2 md:col-span-1">
          <label className="block text-sm font-medium text-gray-700 mb-2">Hero Headline - Line 2</label>
          <input
            type="text"
            value={data.heroHeadlineLine2}
            onChange={(e) => onChange('heroHeadlineLine2', e.target.value)}
            className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent text-sm sm:text-base"
            placeholder="A Healthy Life"
          />
        </div>
        <div className="sm:col-span-2 md:col-span-1">
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Location <span className="text-red-500">*</span>
          </label>
          <div className="relative">
            <input
              type="text"
              value={data.city}
              onChange={(e) => onChange('city', e.target.value)}
              className={`w-full p-3 border rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent pr-10 text-sm sm:text-base ${
                validationErrors.city ? 'border-red-500' : 'border-gray-300'
              }`}
              placeholder="Mumbai, Maharashtra"
            />
            <button
              type="button"
              onClick={() => onRequestLocation()}
              className="absolute right-2 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-green-600 transition-colors"
              title="Detect current location"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
              </svg>
            </button>
          </div>
          {validationErrors.city && <p className="text-red-500 text-sm mt-1">{validationErrors.city}</p>}
          
        </div>
        <div className="sm:col-span-2 md:col-span-1">
          <label className="block text-sm font-medium text-gray-700 mb-2">Years of Experience</label>
          <input
            type="text"
            value={data.experience}
            onChange={(e) => onChange('experience', e.target.value)}
            className={`w-full p-3 border rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent text-sm sm:text-base ${
              validationErrors.experience ? 'border-red-500' : 'border-gray-300'
            }`}
            placeholder="5"
            min="0"
            max="50"
          />
          {validationErrors.experience && <p className="text-red-500 text-sm mt-1">{validationErrors.experience}</p>}
          <p className="text-xs text-gray-500 mt-1">Enter years of experience (0-50)</p>
        </div>
        <div className="sm:col-span-2 md:col-span-1">
          <label className="block text-sm font-medium text-gray-700 mb-2">Happy Clients Served</label>
          <input
            type="text"
            value={data.happyClients}
            onChange={(e) => onChange('happyClients', e.target.value)}
            className={`w-full p-3 border rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent text-sm sm:text-base ${
              validationErrors.happyClients ? 'border-red-500' : 'border-gray-300'
            }`}
            placeholder="150"
            min="0"
            max="10000"
          />
          {validationErrors.happyClients && <p className="text-red-500 text-sm mt-1">{validationErrors.happyClients}</p>}
          <p className="text-xs text-gray-500 mt-1">Enter number of clients served (0-10,000)</p>
        </div>
      </div>
      
      <div className="mt-4 sm:mt-6">
        <label className="block text-sm font-medium text-gray-700 mb-2">Hero Section Description</label>
        <textarea
          value={data.heroDescription}
          onChange={(e) => onChange('heroDescription', e.target.value)}
          rows={3}
          className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent text-sm sm:text-base"
          placeholder="Meet [Your Name], your dedicated fitness coach specializing in [specialization]. Transform your body and mind with personalized training sessions designed just for you."
        />
      </div>

      <TextareaField
        label="Bio"
        value={data.bio}
        onChange={(e) => onChange('bio', e.target.value)}
        rows={4}
        placeholder="Tell potential clients about yourself, your experience, and your training philosophy... (minimum 50 characters)"
        error={validationErrors.bio}
        required
        className="mt-4 sm:mt-6"
      />

      <div className="mt-4 sm:mt-6">
        <label className="block text-sm font-medium text-gray-700 mb-3">Available Time Slots</label>
        <p className="text-xs text-gray-500 mb-4">Select the time slots when you're available to train clients. Clients will only be able to book during these times.</p>
        
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
          {availableTimeOptions.map((timeSlot) => {
            const isSelected = data.availableTimes.includes(timeSlot);
            return (
              <button
                key={timeSlot}
                type="button"
                onClick={() => onArrayChange('availableTimes', timeSlot, !isSelected)}
                className={`px-3 py-2 rounded-lg border-2 font-medium transition-all duration-200 text-sm ${
                  isSelected
                    ? 'bg-green-700 border-green-700 text-white shadow-lg'
                    : 'bg-white border-gray-300 hover:bg-green-700 hover:border-green-700 hover:text-white text-green-700'
                }`}
              >
                {timeSlot}
              </button>
            );
          })}
        </div>
        
        {data.availableTimes.length > 0 && (
          <div className="mt-4 p-3 bg-green-50 border border-green-200 rounded-lg">
            <p className="text-sm text-green-800">
              <span className="font-medium">Selected {data.availableTimes.length} time slots:</span> {data.availableTimes.join(', ')}
            </p>
          </div>
        )}
      </div>

      {/* Training Locations Section */}
      <div className="mt-6 sm:mt-8">
        <label className="block text-sm font-medium text-gray-700 mb-3">Training Locations</label>
        <p className="text-xs text-gray-500 mb-4">Select where you provide training services. Clients will only see these options when booking.</p>
        
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="flex items-start space-x-3 p-4 border-2 border-gray-200 rounded-lg hover:border-green-300 transition-colors">
            <input
              type="checkbox"
              id="myGym"
              checked={data.trainingLocations?.myGym || false}
              onChange={(e) => onChange('trainingLocations', { 
                ...data.trainingLocations, 
                myGym: e.target.checked 
              })}
              className="mt-1 h-4 w-4 text-green-600 focus:ring-green-500 border-gray-300 rounded"
            />
            <div className="flex-1">
              <label htmlFor="myGym" className="block text-sm font-medium text-gray-900 cursor-pointer">
                My Gym/Studio
              </label>
              <p className="text-xs text-gray-500 mt-1">Client comes to your gym or training facility</p>
            </div>
          </div>

          <div className="flex items-start space-x-3 p-4 border-2 border-gray-200 rounded-lg hover:border-green-300 transition-colors">
            <input
              type="checkbox"
              id="clientHome"
              checked={data.trainingLocations?.clientHome || false}
              onChange={(e) => onChange('trainingLocations', { 
                ...data.trainingLocations, 
                clientHome: e.target.checked 
              })}
              className="mt-1 h-4 w-4 text-green-600 focus:ring-green-500 border-gray-300 rounded"
            />
            <div className="flex-1">
              <label htmlFor="clientHome" className="block text-sm font-medium text-gray-900 cursor-pointer">
                Client's Home
              </label>
              <p className="text-xs text-gray-500 mt-1">You travel to client's home for training</p>
            </div>
          </div>
        </div>
        
        {/* Selected locations summary */}
        {Object.values(data.trainingLocations || {}).some(Boolean) && (
          <div className="mt-4 p-3 bg-blue-50 border border-blue-200 rounded-lg">
            <p className="text-sm text-blue-800">
              <span className="font-medium">Available training locations:</span>{' '}
              {Object.entries(data.trainingLocations || {})
                .filter(([_, enabled]) => enabled)
                .map(([key, _]) => {
                  const labels = {
                    myGym: 'My Gym/Studio',
                    clientHome: 'Client\'s Home'
                  };
                  return labels[key];
                })
                .join(', ')}
            </p>
          </div>
        )}
      </div>
    </div>
  </div>
);

// Specializations Section Component
const SpecializationsSection = ({ data, onChange, onArrayChange, specializationOptions, validationErrors }) => (
  <div className="space-y-4 sm:space-y-6">
    <h2 className="text-xl sm:text-2xl font-bold text-gray-900">Skills & Certifications</h2>
    
    <div className="bg-white rounded-xl shadow-sm p-4 sm:p-6">
      <div className="mb-4 sm:mb-6">
        <label className="block text-sm font-medium text-gray-700 mb-3">
          Specializations <span className="text-red-500">*</span>
        </label>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {specializationOptions.map((spec) => (
            <label key={spec} className="flex items-center">
              <input
                type="checkbox"
                checked={data.specializations.includes(spec)}
                onChange={(e) => onArrayChange('specializations', spec, e.target.checked)}
                className="rounded border-gray-300 text-green-600 focus:ring-green-500 flex-shrink-0"
              />
              <span className="ml-2 text-sm text-gray-700">{spec}</span>
            </label>
          ))}
        </div>
        {validationErrors.specializations && (
          <p className="text-red-500 text-sm mt-2">{validationErrors.specializations}</p>
        )}
      </div>

      <div className="mb-4 sm:mb-6">
        <label className="block text-sm font-medium text-gray-700 mb-3">Certifications (Max 3)</label>
        <div className="space-y-3">
          {data.certifications.slice(0, 3).map((cert, index) => (
            <div key={index} className="flex flex-col sm:flex-row sm:items-center space-y-3 sm:space-y-0 sm:space-x-3">
              <input
                type="text"
                value={cert}
                onChange={(e) => {
                  const newCerts = [...data.certifications];
                  newCerts[index] = e.target.value;
                  onChange('certifications', newCerts);
                }}
                className="flex-1 p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent text-sm sm:text-base"
                placeholder="e.g., ACE Personal Trainer"
              />
              <button
                onClick={() => {
                  const newCerts = data.certifications.filter((_, i) => i !== index);
                  onChange('certifications', newCerts);
                }}
                className="text-red-600 hover:text-red-800 text-sm font-medium px-3 py-2 border border-red-200 rounded-lg hover:bg-red-50 transition-colors"
              >
                Remove
              </button>
            </div>
          ))}
          {data.certifications.length < 3 && (
            <button
              onClick={() => onChange('certifications', [...data.certifications, ''])}
              className="text-green-600 hover:text-green-700 text-sm font-medium px-4 py-2 border border-green-200 rounded-lg hover:bg-green-50 transition-colors"
            >
              + Add Certification
            </button>
          )}
        </div>
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-3">Achievements (Max 3)</label>
        <div className="space-y-3">
          {data.achievements.slice(0, 3).map((achievement, index) => (
            <div key={index} className="flex flex-col sm:flex-row sm:items-center space-y-3 sm:space-y-0 sm:space-x-3">
              <input
                type="text"
                value={achievement}
                onChange={(e) => {
                  const newAchievements = [...data.achievements];
                  newAchievements[index] = e.target.value;
                  onChange('achievements', newAchievements);
                }}
                className="flex-1 p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent text-sm sm:text-base"
                placeholder="e.g., Top Rated Trainer 2023"
              />
              <button
                onClick={() => {
                  const newAchievements = data.achievements.filter((_, i) => i !== index);
                  onChange('achievements', newAchievements);
                }}
                className="text-red-600 hover:text-red-800 text-sm font-medium px-3 py-2 border border-red-200 rounded-lg hover:bg-red-50 transition-colors"
              >
                Remove
              </button>
            </div>
          ))}
          {data.achievements.length < 3 && (
            <button
              onClick={() => onChange('achievements', [...data.achievements, ''])}
              className="text-green-600 hover:text-green-700 text-sm font-medium px-4 py-2 border border-green-200 rounded-lg hover:bg-green-50 transition-colors"
            >
              + Add Achievement
            </button>
          )}
        </div>
      </div>
    </div>
  </div>
);

// S3 Direct Upload Component
const ImageUploadField = ({ label, value, onChange, fieldName, previewClass = "w-full h-32", apiService }) => {
  const [uploading, setUploading] = React.useState(false);
  const [uploadProgress, setUploadProgress] = React.useState(0);
  const [error, setError] = React.useState(null);

  const uploadToS3 = async (file) => {
    try {
      setUploading(true);
      setError(null);
      setUploadProgress(0);

      // Step 1: Get signed URL from backend using ApiService
      const { uploadUrl, fileUrl } = await apiService.getUploadUrl(file.type, fieldName);

      // Step 2: Upload directly to S3 with progress tracking
      await apiService.uploadToS3(uploadUrl, file, setUploadProgress);

      // Step 3: Optionally save to backend (you can skip this if not needed)
      // try {
      //   await apiService.saveUserImage(fileUrl, fieldName);
      // } catch (saveError) {
      //   console.warn('Failed to save image URL to backend:', saveError);
      //   // Don't fail the upload if saving to backend fails
      // }

      // Update the UI with the new image URL
      onChange(fieldName, fileUrl);
      setUploading(false);
      setUploadProgress(0);
      return fileUrl;

    } catch (err) {
      console.error('Upload Error:', err);
      setError(err.message || 'Failed to upload image');
      setUploading(false);
      setUploadProgress(0);
      throw err;
    }
  };

  const handleFileUpload = async (event) => {
    const file = event.target.files[0];
    if (!file) return;

    // Validate file type
    if (!file.type.startsWith('image/')) {
      setError('Please select a valid image file');
      return;
    }

    // Validate file size (max 5MB)
    if (file.size > 5 * 1024 * 1024) {
      setError('Image size must be less than 5MB');
      return;
    }

    try {
      await uploadToS3(file);
    } catch (err) {
      setError(err.message || 'Upload failed');
      console.error('Upload failed:', err);
    }

    // Clear the input
    event.target.value = '';
  };

  const clearError = () => setError(null);

  return (
    <div>
      <label className="block text-sm font-medium text-gray-700 mb-2">
        {label}
      </label>
      
      {/* Upload Button */}
      <div className="mb-3">
        <input
          type="file"
          id={`upload-${fieldName}`}
          accept="image/*"
          onChange={handleFileUpload}
          className="hidden"
          disabled={uploading}
        />
        <label
          htmlFor={`upload-${fieldName}`}
          className={`inline-flex items-center px-4 py-2 border border-gray-300 rounded-lg shadow-sm text-sm font-medium ${
            uploading 
              ? 'bg-gray-100 text-gray-400 cursor-not-allowed' 
              : 'text-gray-700 bg-white hover:bg-gray-50 cursor-pointer'
          }`}
        >
          {uploading ? (
            <>
              <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-green-600 mr-2"></div>
              Uploading... {uploadProgress}%
            </>
          ) : (
            <>
              <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
              </svg>
              Upload Image
            </>
          )}
        </label>
      </div>

      {/* Upload Progress */}
      {uploading && (
        <div className="mb-3">
          <div className="bg-gray-200 rounded-full h-2">
            <div 
              className="bg-green-600 h-2 rounded-full transition-all duration-300"
              style={{ width: `${uploadProgress}%` }}
            ></div>
          </div>
          <p className="text-xs text-gray-500 mt-1">Uploading to server... {uploadProgress}%</p>
        </div>
      )}

      {/* Error Message */}
      {error && (
        <div className="mb-3 p-3 bg-red-50 border border-red-200 rounded-lg">
          <div className="flex items-center justify-between">
            <div className="flex items-center">
              <svg className="w-4 h-4 text-red-600 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              <p className="text-sm text-red-600">{error}</p>
            </div>
            <button onClick={clearError} className="text-red-400 hover:text-red-600">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
        </div>
      )}

      {/* Preview */}
      {value && (
        <div className="relative">
          <img 
            src={value} 
            alt={`${fieldName} Preview`} 
            className={`mt-3 object-cover rounded-lg ${previewClass}`}
            onError={() => setError('Failed to load image')}
          />
          <button
            onClick={() => onChange(fieldName, '')}
            className="absolute top-2 right-2 bg-red-600 text-white rounded-full p-1 hover:bg-red-700 transition-colors"
            title="Remove image"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
          {/* {value.includes('amazonaws.com') && (
            <div className="mt-2 p-2 bg-green-50 border border-green-200 rounded-lg">
              <p className="text-xs text-green-600 flex items-center">
                <svg className="w-3 h-3 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                </svg>
                Uploaded Successfully
              </p>
            </div>
          )} */}
        </div>
      )}

      {/* Help Text */}
      <div className="mt-2 text-xs text-gray-500">
        <p>• Supported formats: JPG, PNG, GIF</p>
        <p>• Maximum file size: 5MB</p>
        <p>• Images uploaded directly to secure AWS S3 storage</p>
        <p>• Fast upload with real-time progress tracking</p>
      </div>
    </div>
  );
};

// Media Section Component
const MediaSection = ({ data, onChange, apiService, validationErrors }) => (
  <div className="space-y-4 sm:space-y-6">
    <h2 className="text-xl sm:text-2xl font-bold text-gray-900">Photos & Gallery</h2>
    <p className="text-gray-600 text-sm sm:text-base">Upload 4 specific images for your trainer profile. Each image serves a different purpose.</p>
    
    <div className="bg-white rounded-xl shadow-sm p-4 sm:p-6">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6">
        {/* Hero Section Images */}
        <div>
          <ImageUploadField
            label={<>Hero Image 1 <span className="text-green-600">(Main hero image)</span></>}
            value={data.heroImage1}
            onChange={onChange}
            fieldName="heroImage1"
            apiService={apiService}
          />
          {validationErrors.heroImage1 && <p className="text-red-500 text-sm mt-1">{validationErrors.heroImage1}</p>}
        </div>

        <div>
          <ImageUploadField
            label={<>Hero Image 2 <span className="text-green-600">(Secondary hero image)</span></>}
            value={data.heroImage2}
            onChange={onChange}
            fieldName="heroImage2"
            apiService={apiService}
          />
          {validationErrors.heroImage2 && <p className="text-red-500 text-sm mt-1">{validationErrors.heroImage2}</p>}
        </div>

        <div>
          <ImageUploadField
            label={<>Profile Image <span className="text-blue-600 text-red-500">* (Circular profile photo)</span></>}
            value={data.profileImage}
            onChange={onChange}
            fieldName="profileImage"
            previewClass="w-24 h-24 rounded-full mx-auto"
            apiService={apiService}
          />
          {validationErrors.profileImage && <p className="text-red-500 text-sm mt-1">{validationErrors.profileImage}</p>}
        </div>

        <div>
          <ImageUploadField
            label={<>Listing Image <span className="text-purple-600 text-red-500">* (For trainer directory)</span></>}
            value={data.listingImage}
            onChange={onChange}
            fieldName="listingImage"
            apiService={apiService}
          />
          {validationErrors.listingImage && <p className="text-red-500 text-sm mt-1">{validationErrors.listingImage}</p>}
        </div>
      </div>

      <div className="mt-4 sm:mt-6 p-3 sm:p-4 bg-gray-50 rounded-lg">
        <h3 className="text-sm font-semibold text-gray-900 mb-2">Upload Options:</h3>
        <ul className="text-xs sm:text-sm text-gray-600 space-y-1 mb-3">
          <li>• <span className="font-medium">Upload File:</span> Click "Upload Image" to select from your device</li>
        </ul>
        
        <h3 className="text-sm font-semibold text-gray-900 mb-2">Image Usage Guide:</h3>
        <ul className="text-xs sm:text-sm text-gray-600 space-y-1">
          <li><span className="text-green-600 font-medium">Hero Images:</span> Displayed prominently on your profile page (rotated layout)</li>
          <li><span className="text-blue-600 font-medium">Profile Image:</span> Circular avatar used in trainer cards and profile sections</li>
          <li><span className="text-purple-600 font-medium">Listing Image:</span> Thumbnail shown in trainer directory and search results</li>
        </ul>
      </div>
    </div>
  </div>
);

// Services Section Component
const ServicesSection = ({ data, predefinedServices, onServiceToggle, onServicePriceChange, validationErrors }) => (
  <div className="space-y-4 sm:space-y-6">
    <h2 className="text-xl sm:text-2xl font-bold text-gray-900">Services & Pricing</h2>
    
    {validationErrors.services && (
      <div className="bg-red-50 border border-red-200 rounded-lg p-4">
        <p className="text-red-800 text-sm">{validationErrors.services}</p>
      </div>
    )}
    
    <div className="bg-white rounded-xl shadow-sm p-4 sm:p-6">
      <div className="space-y-4 sm:space-y-6">
        {predefinedServices.map((service) => {
          const serviceError = validationErrors[`service_${service.id}`];
          return (
            <div key={service.id} className="border border-gray-200 rounded-lg p-3 sm:p-4">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between mb-4 space-y-2 sm:space-y-0">
                <div className="flex items-center">
                  <input
                    type="checkbox"
                    id={`service-${service.id}`}
                    checked={data.services[service.id]?.enabled || false}
                    onChange={(e) => onServiceToggle(service.id, e.target.checked)}
                    className="rounded border-gray-300 text-green-600 focus:ring-green-500 mr-3 flex-shrink-0"
                  />
                  <label htmlFor={`service-${service.id}`} className="text-base sm:text-lg font-medium text-gray-900">
                    {service.name}
                  </label>
                </div>
                {data.services[service.id]?.enabled && (
                  <span className="text-sm text-green-600 font-medium ml-6 sm:ml-0">Enabled</span>
                )}
              </div>
              
              {data.services[service.id]?.enabled && (
                <div className="mt-4">
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Price per session (₹) <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="number"
                    value={data.services[service.id]?.price || ''}
                    onChange={(e) => onServicePriceChange(service.id, e.target.value)}
                    className={`w-full sm:w-48 p-3 border rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent text-sm sm:text-base ${
                      serviceError ? 'border-red-500' : 'border-gray-300'
                    }`}
                    placeholder={service.defaultPrice}
                    min="50"
                  />
                  {serviceError && <p className="text-red-500 text-sm mt-1">{serviceError}</p>}
                  <p className="text-xs text-gray-500 mt-1">Minimum price: ₹50</p>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  </div>
);

// Testimonials Section Component
const TestimonialsSection = ({ data, onChange, onAdd, onRemove }) => (
  <div className="space-y-6">
    <h2 className="text-2xl font-bold text-gray-900">Testimonials</h2>
    
    <div className="bg-white rounded-xl shadow-sm p-6">
      <div className="space-y-4">
        {data.testimonials.map((testimonial, index) => (
          <div key={index} className="p-4 border border-gray-200 rounded-lg">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Client Name</label>
                <input
                  type="text"
                  value={testimonial.name}
                  onChange={(e) => onChange(index, 'name', e.target.value)}
                  className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
                  placeholder="Sarah Johnson"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Rating</label>
                <select
                  value={testimonial.rating}
                  onChange={(e) => onChange(index, 'rating', parseInt(e.target.value))}
                  className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
                >
                  {[1, 2, 3, 4, 5].map(rating => (
                    <option key={rating} value={rating}>{rating} Star{rating > 1 ? 's' : ''}</option>
                  ))}
                </select>
              </div>
            </div>
            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-700 mb-2">Testimonial</label>
              <textarea
                value={testimonial.text}
                onChange={(e) => onChange(index, 'text', e.target.value)}
                rows={3}
                className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
                placeholder="Amazing trainer! Helped me achieve my fitness goals..."
              />
            </div>
            <button
              onClick={() => onRemove(index)}
              className="text-red-600 hover:text-red-800 text-sm"
            >
              Remove Testimonial
            </button>
          </div>
        ))}
        
        <button
          onClick={onAdd}
          className="w-full p-4 border-2 border-dashed border-gray-300 rounded-lg text-gray-600 hover:border-green-300 hover:text-green-600 transition-colors"
        >
          + Add Testimonial
        </button>
      </div>
    </div>
  </div>
);

// Leaflet Map Location Picker Component
const LocationPicker = ({ coordinates, onLocationChange }) => {
  const [currentLocation, setCurrentLocation] = React.useState(null);
  const [loading, setLoading] = React.useState(true);
  const [map, setMap] = React.useState(null);

  // Get current location on component mount
  React.useEffect(() => {
    const getCurrentLocation = async () => {
      try {
        if (navigator.geolocation) {
          const position = await new Promise((resolve, reject) => {
            navigator.geolocation.getCurrentPosition(resolve, reject, {
              enableHighAccuracy: true,
              timeout: 5000,
              maximumAge: 300000
            });
          });
          
          setCurrentLocation({
            lat: position.coords.latitude,
            lng: position.coords.longitude
          });
        }
      } catch (error) {
      } finally {
        setLoading(false);
      }
    };

    getCurrentLocation();
  }, []);

  const handleCurrentLocationClick = () => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const pos = {
            lat: position.coords.latitude,
            lng: position.coords.longitude
          };
          setCurrentLocation(pos);
          
          // Update coordinates and center map
          onLocationChange({
            lat: pos.lat.toFixed(6),
            lng: pos.lng.toFixed(6)
          });
          
          if (map) {
            map.setView([pos.lat, pos.lng], 15);
          }
          
          toast.success('Using your current location!', {
            duration: 3000,
            position: 'top-right',
          });
        },
        () => {
          toast.error('Unable to get your current location. Please enable location services.', {
            duration: 4000,
            position: 'top-right',
          });
        }
      );
    }
  };

  if (loading) {
    return (
      <div className="w-full h-80 bg-gray-100 rounded-lg flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-green-600 mx-auto mb-4"></div>
          <p className="text-gray-600 font-medium">Loading Interactive Map...</p>
          <p className="text-gray-500 text-sm mt-2">Getting your location...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 sm:p-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between mb-3 space-y-2 sm:space-y-0">
          <div className="flex items-center">
            <svg className="w-4 h-4 sm:w-5 sm:h-5 text-blue-600 mr-2 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
            </svg>
            <h3 className="font-medium text-blue-900 text-sm sm:text-base">Select Gym Location</h3>
          </div>
          <button
            onClick={handleCurrentLocationClick}
            className="flex items-center justify-center text-xs sm:text-sm bg-blue-600 text-white px-3 py-2 rounded-lg hover:bg-blue-700 transition-colors w-full sm:w-auto"
          >
            <svg className="w-3 h-3 sm:w-4 sm:h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
            </svg>
            Use My Location
          </button>
        </div>
        
        <p className="text-xs sm:text-sm text-blue-700 mb-3">
          <strong>Click anywhere on the map</strong> to place a pin at your gym location. You can also drag the pin to adjust the position.
        </p>
      </div>
      
      <LeafletMapComponent 
        coordinates={coordinates}
        onLocationChange={onLocationChange}
        currentLocation={currentLocation}
        setMap={setMap}
      />
      
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between text-xs sm:text-sm text-gray-600 space-y-2 sm:space-y-0">
        <div className="flex items-center space-x-3 sm:space-x-4">
          <div className="flex items-center">
            <div className="w-3 h-3 bg-blue-500 rounded-full mr-2"></div>
            <span>Your Location</span>
          </div>
          <div className="flex items-center">
            <div className="w-3 h-3 bg-red-600 rounded-full mr-2"></div>
            <span>Gym Location</span>
          </div>
        </div>
        {coordinates.lat && coordinates.lng && (
          <div className="text-gray-700 font-mono text-xs bg-gray-100 px-2 py-1 rounded">
            📍 {coordinates.lat}, {coordinates.lng}
          </div>
        )}
      </div>
      
      {coordinates.lat && coordinates.lng && (
        <div className="bg-green-50 border border-green-200 rounded-lg p-3">
          <div className="flex items-center">
            <svg className="w-4 h-4 text-green-600 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
            </svg>
            <p className="text-sm text-green-700">
              <strong>Gym location set!</strong> Pin placed at coordinates: {coordinates.lat}, {coordinates.lng}
            </p>
          </div>
        </div>
      )}
    </div>
  );
};

// Separate Leaflet Map Component
const LeafletMapComponent = ({ coordinates, onLocationChange, currentLocation, setMap }) => {

  // Fix for default markers in React-Leaflet
  React.useEffect(() => {
    delete L.Icon.Default.prototype._getIconUrl;
    L.Icon.Default.mergeOptions({
      iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon-2x.png',
      iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png',
      shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png',
    });
  }, []);

  // Custom red marker for gym location
  const gymIcon = L.divIcon({
    className: 'custom-gym-marker',
    html: `<div style="background-color: #DC2626; width: 25px; height: 25px; border-radius: 50% 50% 50% 0; transform: rotate(-45deg); border: 3px solid #fff; box-shadow: 0 2px 4px rgba(0,0,0,0.3);"></div>`,
    iconSize: [25, 25],
    iconAnchor: [12, 24]
  });

  // Custom blue marker for current location
  const currentLocationIcon = L.divIcon({
    className: 'custom-current-marker',
    html: `<div style="background-color: #3B82F6; width: 15px; height: 15px; border-radius: 50%; border: 3px solid #fff; box-shadow: 0 2px 4px rgba(0,0,0,0.3);"></div>`,
    iconSize: [15, 15],
    iconAnchor: [7, 7]
  });

  // Component to handle map clicks
  const MapClickHandler = () => {
    useMapEvents({
      click(e) {
        const { lat, lng } = e.latlng;
        onLocationChange({
          lat: lat.toFixed(6),
          lng: lng.toFixed(6)
        });
        toast.success('Gym location pin placed!', {
          duration: 2000,
          position: 'top-right',
        });
      }
    });
    return null;
  };

  // Component to get map instance
  const MapInstanceGetter = () => {
    const map = useMap();
    React.useEffect(() => {
      setMap(map);
    }, [map]);
    return null;
  };

  // Determine center position
  const centerPosition = React.useMemo(() => {
    if (coordinates.lat && coordinates.lng) {
      return [parseFloat(coordinates.lat), parseFloat(coordinates.lng)];
    }
    if (currentLocation) {
      return [currentLocation.lat, currentLocation.lng];
    }
    return [19.0760, 72.8777]; // Default to Mumbai
  }, [coordinates.lat, coordinates.lng, currentLocation]);

  return (
    <div className="w-full h-64 sm:h-80 rounded-lg overflow-hidden border-2 border-gray-300 shadow-md">
      <MapContainer
        center={centerPosition}
        zoom={15}
        style={{ height: '100%', width: '100%' }}
        zoomControl={true}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        
        <MapClickHandler />
        <MapInstanceGetter />
        
        {/* Current location marker */}
        {currentLocation && (
          <Marker 
            position={[currentLocation.lat, currentLocation.lng]} 
            icon={currentLocationIcon}
          >
            <Popup>Your Current Location</Popup>
          </Marker>
        )}
        
        {/* Selected gym location marker */}
        {coordinates.lat && coordinates.lng && (
          <Marker 
            position={[parseFloat(coordinates.lat), parseFloat(coordinates.lng)]} 
            icon={gymIcon}
            draggable={true}
            eventHandlers={{
              dragend: (e) => {
                const { lat, lng } = e.target.getLatLng();
                onLocationChange({
                  lat: lat.toFixed(6),
                  lng: lng.toFixed(6)
                });
                toast.success('Gym location updated!', {
                  duration: 2000,
                  position: 'top-right',
                });
              }
            }}
          >
            <Popup>
              Selected Gym Location
              <br />
              Drag to adjust position
            </Popup>
          </Marker>
        )}
      </MapContainer>
    </div>
  );
};

// Gym Info Section Component
const GymInfoSection = ({ data, onChange }) => (
  <div className="space-y-4 sm:space-y-6">
    <h2 className="text-xl sm:text-2xl font-bold text-gray-900">Gym Information</h2>
    <p className="text-gray-600 text-sm sm:text-base">Provide details about the gym where you conduct personal training sessions.</p>
    
    <div className="bg-white rounded-xl shadow-sm p-4 sm:p-6">
      <div className="grid grid-cols-1 gap-4 sm:gap-6">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">Gym Name</label>
          <input
            type="text"
            value={data.gymInfo.name}
            onChange={(e) => onChange('name', e.target.value)}
            className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent text-sm sm:text-base"
            placeholder="Gold's Gym"
          />
        </div>
        
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">Gym Address</label>
          <textarea
            value={data.gymInfo.address}
            onChange={(e) => onChange('address', e.target.value)}
            rows={3}
            className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent text-sm sm:text-base"
            placeholder="123 Fitness Street, Andheri West, Mumbai, Maharashtra 400053"
          />
          <p className="text-xs sm:text-sm text-gray-500 mt-1">
            Enter the complete address of the gym where you provide personal training services.
          </p>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">Select Gym Location</label>
          <LocationPicker
            coordinates={data.gymInfo.coordinates}
            onLocationChange={(coords) => onChange('coordinates', coords)}
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-4">
            <div>
              <label className="block text-xs text-gray-500 mb-1">Latitude</label>
              <input
                type="text"
                value={data.gymInfo.coordinates.lat}
                onChange={(e) => onChange('coordinates', { ...data.gymInfo.coordinates, lat: e.target.value })}
                className="w-full p-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent text-sm"
                placeholder="19.1136"
                readOnly
              />
            </div>
            <div>
              <label className="block text-xs text-gray-500 mb-1">Longitude</label>
              <input
                type="text"
                value={data.gymInfo.coordinates.lng}
                onChange={(e) => onChange('coordinates', { ...data.gymInfo.coordinates, lng: e.target.value })}
                className="w-full p-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent text-sm"
                placeholder="72.9067"
                readOnly
              />
            </div>
          </div>
          <p className="text-xs sm:text-sm text-gray-500 mt-2">
            📍 Click on the map to select the gym location. The map will center on your current location by default.
          </p>
        </div>

        <div className="border-t pt-4 sm:pt-6">
          <div className="space-y-4">
            <div className="flex items-start">
              <input
                type="checkbox"
                id="membershipRequired"
                checked={data.gymInfo.membershipRequired}
                onChange={(e) => onChange('membershipRequired', e.target.checked)}
                className="rounded border-gray-300 text-green-600 focus:ring-green-500 mt-1 flex-shrink-0"
              />
              <label htmlFor="membershipRequired" className="ml-2 text-sm font-medium text-gray-700">
                Clients need to be members of this gym for training
              </label>
            </div>
            
            {data.gymInfo.membershipRequired && (
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Membership Details</label>
                <textarea
                  value={data.gymInfo.membershipDetails}
                  onChange={(e) => onChange('membershipDetails', e.target.value)}
                  rows={3}
                  className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent text-sm sm:text-base"
                  placeholder="Explain membership requirements, costs, how clients can join, day passes available, etc."
                />
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  </div>
);

// Contact Section Component
const ContactSection = ({ data, onChange, validationErrors }) => (
  <div className="space-y-4 sm:space-y-6">
    <h2 className="text-xl sm:text-2xl font-bold text-gray-900">Contact & Social Media</h2>
    
    <div className="bg-white rounded-xl shadow-sm p-4 sm:p-6">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6">
        <InputField
          label="Phone Number"
          type="tel"
          value={data.phone}
          onChange={(e) => onChange('phone', e.target.value)}
          placeholder="+91 9876543210"
          error={validationErrors.phone}
          className="sm:col-span-2 md:col-span-1"
        />
        
        <InputField
          label="Email"
          type="email"
          value={data.email}
          onChange={(e) => onChange('email', e.target.value)}
          placeholder="trainer@example.com"
          error={validationErrors.email}
          className="sm:col-span-2 md:col-span-1"
        />
        
        <InputField
          label="Website"
          type="url"
          value={data.website}
          onChange={(e) => onChange('website', e.target.value)}
          placeholder="https://yourwebsite.com"
          error={validationErrors.website}
          className="sm:col-span-2 md:col-span-1"
        />
        
        <InputField
          label="Instagram Handle"
          value={data.instagram}
          onChange={(e) => onChange('instagram', e.target.value)}
          placeholder="@johnfitness"
          error={validationErrors.instagram}
          className="sm:col-span-2 md:col-span-1"
        />
        
        <InputField
          label="YouTube Channel"
          type="url"
          value={data.youtube}
          onChange={(e) => onChange('youtube', e.target.value)}
          placeholder="https://youtube.com/c/YourChannel"
          error={validationErrors.youtube}
          className="sm:col-span-2"
        />
      </div>
    </div>
  </div>
);

// Profile Preview Component
const ProfilePreview = ({ data }) => {
  // Calculate dummy stats for preview
  const dummyRating = 4.8;
  const happyClientsCount = data.happyClients || '150+';
  const availableSlots = data.availableTimes.length > 0 ? 
    data.availableTimes : 
    ['Morning (6 AM - 10 AM)', 'Evening (5 PM - 8 PM)'];

  return (
    <div className="bg-white min-h-screen">
      {/* Hero Section Preview */}
      <section className="bg-gradient-to-br from-green-50 to-blue-50 py-4 sm:py-8">
        <div className="px-2 sm:px-4">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6 items-center">
            {/* Left Content */}
            <div>
              <h1 className="text-xl sm:text-2xl lg:text-3xl font-bold text-gray-900 mb-3 sm:mb-4 leading-tight">
                {data.heroHeadlineLine1 || 'We Train To Live'}<br />
                <span className="text-green-600">{data.heroHeadlineLine2 || 'A Healthy Life'}</span>
              </h1>
              <p className="text-sm sm:text-base lg:text-lg text-gray-600 mb-4 sm:mb-6 leading-relaxed">
                {data.heroDescription || `Meet ${data.name || 'Your Name'}, your dedicated fitness coach${data.specializations.length > 0 ? ` specializing in ${data.specializations[0].toLowerCase()}` : ''}. Transform your body and mind with personalized training sessions designed just for you.`}
              </p>
              
              <div className="flex flex-col sm:flex-row gap-2 sm:gap-3 mb-4 sm:mb-6">
                <button className="bg-green-600 hover:bg-green-700 text-white px-4 sm:px-6 py-2 sm:py-3 rounded-full font-semibold transition duration-300 text-sm sm:text-base">
                  Get Started
                </button>
              </div>
            </div>

            {/* Right Images */}
            <div className="relative">
              <div className="flex items-center justify-center space-x-2 sm:space-x-4">
                {data.heroImage1 && (
                  <img 
                    src={data.heroImage1} 
                    alt="Hero Image 1"
                    className="w-24 h-32 sm:w-32 sm:h-40 object-cover rounded-2xl shadow-lg transform rotate-3"
                  />
                )}
                {data.heroImage2 && (
                  <img 
                    src={data.heroImage2} 
                    alt="Hero Image 2"
                    className="w-24 h-32 sm:w-32 sm:h-40 object-cover rounded-2xl shadow-lg transform -rotate-3"
                  />
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Stats Section Preview */}
      <section className="py-4 sm:py-8 bg-white">
        <div className="px-2 sm:px-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
            <div className="text-center p-3 sm:p-4 bg-green-50 rounded-xl">
              <div className="text-xl sm:text-2xl font-bold text-green-600 mb-1">{dummyRating}</div>
              <div className="text-gray-600 text-xs sm:text-sm font-medium">Client Rating</div>
              <div className="flex justify-center text-yellow-400 mt-1 text-sm">
                {'★'.repeat(Math.floor(dummyRating))}
                {'☆'.repeat(5 - Math.floor(dummyRating))}
              </div>
            </div>
            <div className="text-center p-3 sm:p-4 bg-blue-50 rounded-xl">
              <div className="text-xl sm:text-2xl font-bold text-blue-600 mb-1">{happyClientsCount}</div>
              <div className="text-gray-600 text-xs sm:text-sm font-medium">Happy Clients</div>
            </div>
            <div className="text-center p-3 sm:p-4 bg-purple-50 rounded-xl">
              <div className="text-xl sm:text-2xl font-bold text-purple-600 mb-1">{data.experience?.replace('+ years', '+') || '5+'}</div>
              <div className="text-gray-600 text-xs sm:text-sm font-medium">Years Experience</div>
            </div>
          </div>
        </div>
      </section>

      {/* Trainer Profile Section Preview */}
      <section className="py-4 sm:py-8 bg-gray-50">
        <div className="px-2 sm:px-4">
          <div className="text-center mb-4 sm:mb-8">
            <h2 className="text-lg sm:text-2xl font-bold text-gray-900 mb-2">Meet Your Trainer</h2>
            <div className="w-8 sm:w-12 h-1 bg-green-600 mx-auto"></div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-6">
            {/* Trainer Card */}
            <div className="lg:col-span-1 text-center">
              <div className="bg-white rounded-xl p-4 sm:p-6 shadow-lg">
                {data.profileImage && (
                  <img 
                    src={data.profileImage}
                    alt={data.name || 'Profile'}
                    className="w-16 h-16 sm:w-20 sm:h-20 rounded-full mx-auto mb-3 sm:mb-4 object-cover border-2 border-green-100"
                  />
                )}
                <h3 className="text-lg sm:text-xl font-bold text-gray-900 mb-1">{data.name || 'Your Name'}</h3>
                <p className="text-green-600 font-semibold mb-2 sm:mb-3 text-sm sm:text-base">{data.title || 'Professional Title'}</p>
                <div className="flex justify-center text-yellow-400 mb-2 text-sm">
                  {'★'.repeat(Math.floor(dummyRating))}
                  {'☆'.repeat(5 - Math.floor(dummyRating))}
                </div>
                <p className="text-gray-600 text-xs sm:text-sm mb-3 sm:mb-4">40+ reviews</p>
                <button className="bg-green-600 hover:bg-green-700 text-white px-4 sm:px-6 py-2 rounded-full font-semibold transition duration-300 w-full text-sm sm:text-base">
                  Book Session
                </button>
              </div>
            </div>

            {/* Bio and Details */}
            <div className="lg:col-span-2">
              <div className="bg-white rounded-xl p-4 sm:p-6 shadow-lg">
                <h3 className="text-lg sm:text-xl font-bold text-gray-900 mb-3 sm:mb-4">About {data.name || 'Your Name'}</h3>
                <p className="text-gray-700 mb-4 sm:mb-6 leading-relaxed text-sm sm:text-base">
                  {data.bio || 'Your bio will appear here. Share your experience, training philosophy, and what makes you unique as a trainer.'}
                </p>

                {/* Gym Information */}
                {(data.gymInfo?.name || data.gymInfo?.address) && (
                  <div className="mb-4 sm:mb-6 p-3 sm:p-4 bg-gray-50 border border-gray-200 rounded-lg">
                    <h4 className="text-base sm:text-lg font-semibold text-gray-900 mb-2">Gym Information</h4>
                    {data.gymInfo?.name && (
                      <div className="flex items-start text-gray-800 text-sm mb-1">
                        <span className="mr-2">🏋️</span>
                        <span className="font-medium">{data.gymInfo.name}</span>
                      </div>
                    )}
                    {data.gymInfo?.address && (
                      <div className="flex items-start text-gray-600 text-sm mb-1">
                        <span className="mr-2">📍</span>
                        <span className="whitespace-pre-line">{data.gymInfo.address}</span>
                      </div>
                    )}
                    {data.gymInfo?.membershipRequired && (
                      <div className="mt-2 p-2 bg-amber-50 border border-amber-200 rounded text-sm">
                        <span className="text-amber-700 font-medium">⚠️ Gym Membership Required</span>
                        {data.gymInfo?.membershipDetails && (
                          <p className="text-amber-600 mt-1 text-xs">{data.gymInfo.membershipDetails}</p>
                        )}
                      </div>
                    )}
                  </div>
                )}

                {/* Specializations */}
                {data.specializations.length > 0 && (
                  <div className="mb-4 sm:mb-6">
                    <h4 className="text-base sm:text-lg font-semibold text-gray-900 mb-2 sm:mb-3">Specializations</h4>
                    <div className="flex flex-wrap gap-1 sm:gap-2">
                      {data.specializations.map((spec, index) => (
                        <span key={index} className="bg-blue-100 text-blue-800 px-2 sm:px-3 py-1 rounded-full text-xs sm:text-sm">
                          {spec}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {/* Certifications */}
                {data.certifications.length > 0 && (
                  <div className="mb-4 sm:mb-6">
                    <h4 className="text-base sm:text-lg font-semibold text-gray-900 mb-2 sm:mb-3">Certifications</h4>
                    <div className="grid grid-cols-1 gap-2 sm:gap-3">
                      {data.certifications.filter(cert => cert.trim()).map((cert, index) => (
                        <div key={index} className="flex items-center p-2 sm:p-3 bg-green-50 rounded-lg">
                          <div className="w-2 h-2 bg-green-600 rounded-full mr-2 flex-shrink-0"></div>
                          <span className="text-gray-700 text-xs sm:text-sm">{cert}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Achievements */}
                {data.achievements.length > 0 && (
                  <div className="mb-4 sm:mb-6">
                    <h4 className="text-base sm:text-lg font-semibold text-gray-900 mb-2 sm:mb-3">Achievements</h4>
                    <div className="grid grid-cols-1 gap-2 sm:gap-3">
                      {data.achievements.filter(achievement => achievement.trim()).map((achievement, index) => (
                        <div key={index} className="flex items-center p-2 sm:p-3 bg-blue-50 rounded-lg">
                          <div className="w-2 h-2 bg-blue-600 rounded-full mr-2 flex-shrink-0"></div>
                          <span className="text-gray-700 text-xs sm:text-sm">{achievement}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Pricing and Availability */}
                <div className="grid grid-cols-1 gap-4 sm:gap-6">
                  <div>
                    <h4 className="text-base sm:text-lg font-semibold text-gray-900 mb-2 sm:mb-3">Services & Pricing</h4>
                    <div className="space-y-2 sm:space-y-3">
                      {Object.entries(data.services)
                        .filter(([, service]) => service.enabled)
                        .map(([serviceId, service]) => {
                          const serviceName = serviceId === 'personal' ? 'Personal Training' : 
                                            serviceId === 'group' ? 'Group Training' : 'Online Training';
                          return (
                            <div key={serviceId} className="bg-green-50 rounded-lg p-2 sm:p-3">
                              <div className="flex justify-between items-center">
                                <span className="text-xs sm:text-sm font-medium text-gray-900">{serviceName}</span>
                                <span className="text-base sm:text-lg font-bold text-green-600">₹{service.price}</span>
                              </div>
                            </div>
                          );
                        })}
                      {Object.values(data.services).every(service => !service.enabled) && (
                        <div className="bg-gray-50 rounded-lg p-2 sm:p-3">
                          <span className="text-xs sm:text-sm text-gray-500">No services enabled</span>
                        </div>
                      )}
                    </div>
                  </div>
                  <div>
                    <h4 className="text-base sm:text-lg font-semibold text-gray-900 mb-2 sm:mb-3">Available Times</h4>
                    <div className="grid grid-cols-3 gap-2">
                      {availableSlots.slice(0, 6).map((slot, index) => (
                        <div key={index} className="flex items-center text-gray-700 text-xs sm:text-sm bg-green-50 px-2 py-1 rounded-md border border-green-200">
                          <svg className="w-3 h-3 text-green-500 mr-1 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                          </svg>
                          <span className="font-medium">{slot}</span>
                        </div>
                      ))}
                      {availableSlots.length > 6 && (
                        <div className="text-xs text-gray-500 italic col-span-full">
                          +{availableSlots.length - 6} more times
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>


     

    

      {/* Contact & Additional Info */}
      {/* <section className="py-8 bg-white">
        <div className="px-4">
          <div className="bg-gray-50 rounded-xl p-6">
            <h3 className="text-xl font-bold text-gray-900 mb-4">Contact Information</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-3">
                {data.phone && (
                  <div className="flex items-center text-gray-700">
                    <svg className="w-5 h-5 mr-3 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
                    </svg>
                    {data.phone}
                  </div>
                )}
                {data.email && (
                  <div className="flex items-center text-gray-700">
                    <svg className="w-5 h-5 mr-3 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                    </svg>
                    {data.email}
                  </div>
                )}
                {data.location && (
                  <div className="flex items-center text-gray-700">
                    <svg className="w-5 h-5 mr-3 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                    </svg>
                    {data.location}
                  </div>
                )}
              </div>
              <div className="space-y-3">
                {data.workingHours && (
                  <div>
                    <span className="font-medium text-gray-900">Working Hours: </span>
                    <span className="text-gray-700">{data.workingHours}</span>
                  </div>
                )}
                {data.languages.length > 0 && (
                  <div>
                    <span className="font-medium text-gray-900">Languages: </span>
                    <span className="text-gray-700">{data.languages.join(', ')}</span>
                  </div>
                )}
                {data.instagram && (
                  <div className="flex items-center text-gray-700">
                    <svg className="w-5 h-5 mr-3 text-green-600" fill="currentColor" viewBox="0 0 24 24">
                      <path d="M12.017 0C5.396 0 .029 5.367.029 11.987c0 6.621 5.367 11.988 11.988 11.988s11.988-5.367 11.988-11.988C24.005 5.367 18.638.001 12.017.001zM8.449 16.988c-1.297 0-2.448-.49-3.342-1.297-.894-.808-1.297-1.781-1.297-2.92 0-1.139.403-2.112 1.297-2.92.894-.807 2.045-1.297 3.342-1.297s2.448.49 3.342 1.297c.894.808 1.297 1.781 1.297 2.92 0 1.139-.403 2.112-1.297 2.92-.894.807-2.045 1.297-3.342 1.297z"/>
                    </svg>
                    {data.instagram}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </section> */}
    </div>
  );
};

export default UpdatePortfolioPage;