import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useClerk } from '@clerk/clerk-react';
import { useUser } from '../contexts/UserContext';
import UserService from '../services/userService';
import PublicApiService from '../services/publicApi';

import Footer from '../components/Footer';
import SEO from '../components/SEO';
import analyticsService from '../services/analytics';
import EmptyTrainerState from '../components/EmptyTrainerState';
import toast from 'react-hot-toast';

const TrainerListingPage = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const clerk = useClerk();
  const { user, isSignedIn } = useUser(); // Use centralized user context
  const [trainers, setTrainers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedSpecialization, setSelectedSpecialization] = useState('all');
  const [selectedServiceType, setSelectedServiceType] = useState('all');
  const [activeFilters, setActiveFilters] = useState([]);
  const [currentLocation, setCurrentLocation] = useState(null);
  const [locationPermissionStatus, setLocationPermissionStatus] = useState('unknown'); // 'granted', 'denied', 'unknown'
  const [pagination, setPagination] = useState({
    currentPage: 1,
    totalPages: 1,
    totalCount: 0,
    hasNextPage: false,
    hasPrevPage: false,
    limit: 5
  });
  const hasFetchedRef = useRef(false);

  // Handle URL parameters on component mount and navigation
  useEffect(() => {
    const urlParams = new URLSearchParams(location.search);
    const serviceParam = urlParams.get('service');
    

    
    if (serviceParam === 'online') {

      // Always set online filter when URL has service=online
      setActiveFilters(prev => {
        const hasOnlineFilter = prev.some(filter => 
          filter.type === 'service' && filter.value === 'online'
        );
        

        
        if (!hasOnlineFilter) {
          // Track analytics only when adding new filter
          if (user?.id) {
            analyticsService.trackEvent('online_training_explored', {
              source: 'url_parameter',
              user_id: user.id,
              category: 'navigation'
            });
          }
          const newFilters = [...prev, { type: 'service', value: 'online', label: 'Online Training' }];

          return newFilters;
        }
        return prev;
      });
      setSelectedServiceType('online');

    } else if (serviceParam === null) {
      // Clear online filter if URL doesn't have service parameter
      setActiveFilters(prev => prev.filter(f => !(f.type === 'service' && f.value === 'online')));
      setSelectedServiceType('all');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.search, location.pathname, user?.id]); // React to URL changes

  const fetchTrainersWithLocation = useCallback(async (location, page = 1) => {
    try {
      setLoading(true);
      
      // Check if online training is selected to expand radius
      const isOnlineSelected = activeFilters.some(filter => filter.type === 'service' && filter.value === 'online');
      const searchRadius = isOnlineSelected ? 500 : 100; // 500km for online, 100km for others
      
      // Prepare parameters with latitude, longitude, pagination, and filters
      const params = {
        latitude: location.lat,
        longitude: location.lng,
        radius: searchRadius,
        page: page,
        limit: 5,
        // Send active filters as JSON string
        filters: activeFilters.length > 0 ? JSON.stringify(activeFilters) : undefined,
        // Also send individual filter parameters for backward compatibility
        specialization: selectedSpecialization !== 'all' ? selectedSpecialization : undefined,
        serviceType: selectedServiceType !== 'all' ? selectedServiceType : undefined
      };
      
      // Remove undefined parameters
      Object.keys(params).forEach(key => params[key] === undefined && delete params[key]);
      
      // Use public API if user is not signed in, otherwise use authenticated API
      const response = isSignedIn 
        ? await UserService.getNearbyTrainers(params)
        : await PublicApiService.getNearbyTrainers(params);
      
      if (response.success) {
        setTrainers(response.data || []);
        if (response.pagination) {
          setPagination(response.pagination);
        }
      } else {
        setError(response.message || 'Failed to fetch trainers');
      }
    } catch (error) {
      console.error('Error fetching trainers:', error);
      setError(error.message || 'Failed to fetch trainers');
      
      // If unauthorized and user is signed in, sign out
      if (isSignedIn && (error.message.includes('401') || error.message.includes('unauthorized'))) {
        clerk.signOut();
      }
    } finally {
      setLoading(false);
    }
  }, [activeFilters, selectedSpecialization, selectedServiceType, clerk, isSignedIn]);
  
  useEffect(() => {
    // Prevent duplicate calls in development (React StrictMode) and auth state changes
    if (hasFetchedRef.current) {
      return;
    }
    hasFetchedRef.current = true;

    // No need to initialize API service - it's handled by UserContext
    const getCurrentLocation = async () => {
      try {
        if (navigator.geolocation) {
          const position = await new Promise((resolve, reject) => {
            navigator.geolocation.getCurrentPosition(
              (pos) => {
                // Track successful location permission
                analyticsService.trackLocationPermission(true);
                setLocationPermissionStatus('granted');
                resolve(pos);
              }, 
              (err) => {
                // Track denied location permission
                analyticsService.trackLocationPermission(false);
                setLocationPermissionStatus('denied');
                reject(err);
              }, 
              {
                enableHighAccuracy: true,
                timeout: 5000,
                maximumAge: 300000
              }
            );
          });
          
          const location = {
            lat: position.coords.latitude,
            lng: position.coords.longitude
          };
          setCurrentLocation(location);
          // Fetch trainers after we have the location
          fetchTrainersWithLocation(location);
        } else {
          // Use default location if geolocation is not available
          analyticsService.trackLocationPermission(false);
          setLocationPermissionStatus('denied');
          const defaultLocation = { lat: 28.623706, lng: 77.396024 }; // Delhi
          setCurrentLocation(defaultLocation);
          
          // Auto-enable online filter when geolocation is not available
          setActiveFilters(prev => {
            const hasOnlineFilter = prev.some(filter => 
              filter.type === 'service' && filter.value === 'online'
            );
            if (!hasOnlineFilter) {
              return [...prev, { type: 'service', value: 'online', label: 'Online Training' }];
            }
            return prev;
          });
          setSelectedServiceType('online');
          
          fetchTrainersWithLocation(defaultLocation);
        }
      } catch (error) {

        // Track geolocation error
        analyticsService.trackLocationPermission(false);
        setLocationPermissionStatus('denied');
        // Use default location on error
        const defaultLocation = { lat: 28.623706, lng: 77.396024 }; // Delhi
        setCurrentLocation(defaultLocation);
        
        // Auto-enable online filter when location is denied
        setActiveFilters(prev => {
          const hasOnlineFilter = prev.some(filter => 
            filter.type === 'service' && filter.value === 'online'
          );
          if (!hasOnlineFilter) {
            return [...prev, { type: 'service', value: 'online', label: 'Online Training' }];
          }
          return prev;
        });
        setSelectedServiceType('online');
        
        fetchTrainersWithLocation(defaultLocation);
      } finally {
        setLoading(false);
      }
    };

    getCurrentLocation();
  }, [isSignedIn, fetchTrainersWithLocation]);

  // Handle page changes
  const handlePageChange = (newPage) => {
    if (currentLocation && newPage >= 1 && newPage <= pagination.totalPages) {
      fetchTrainersWithLocation(currentLocation, newPage);
      // Scroll to top when changing pages
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  // Refetch trainers when filters change
  useEffect(() => {
    if (currentLocation && hasFetchedRef.current) {
      // Reset to page 1 when filters change
      fetchTrainersWithLocation(currentLocation, 1);
    }
  }, [activeFilters, selectedSpecialization, selectedServiceType, currentLocation, fetchTrainersWithLocation]);

  const handleTrainerClick = (trainerId) => {
    // Track trainer view
    const trainer = trainers.find(t => t._id === trainerId || t.id === trainerId);
    analyticsService.trackTrainerView(trainerId, trainer?.name || 'Unknown');
    
    navigate(`/trainer/${trainerId}`);
  };

  const handleBookNow = (trainer, e) => {
    e.stopPropagation();
    
    // Check if user is signed in
    if (!isSignedIn) {
      navigate('/auth');
      return;
    }
    
    // Track booking attempt
    analyticsService.trackBookingAttempt(trainer.id || trainer._id, 'quick_book');
    
    navigate(`/trainer/${trainer.id || trainer._id}`, { state: { openBooking: true } });
  };

  // Filter management functions
  const addFilter = (type, value, label) => {
    const newFilter = { type, value, label };
    if (!activeFilters.some(f => f.type === type && f.value === value)) {
      setActiveFilters([...activeFilters, newFilter]);
      
      // Track filter usage
      analyticsService.trackFilterUse(type, value);
    }
  };

  const removeFilter = (filterToRemove) => {
    setActiveFilters(activeFilters.filter(f => 
      !(f.type === filterToRemove.type && f.value === filterToRemove.value)
    ));
  };

  const clearAllFilters = () => {
    setActiveFilters([]);
    setSelectedSpecialization('all');
    setSelectedServiceType('all');
  };

  // Browser detection utility
  const getBrowserInfo = () => {
    const userAgent = navigator.userAgent.toLowerCase();
    const isMobile = /android|webos|iphone|ipad|ipod|blackberry|iemobile|opera mini/i.test(userAgent);
    
    if (userAgent.includes('chrome') && !userAgent.includes('edg')) {
      return { name: 'Chrome', isMobile };
    } else if (userAgent.includes('safari') && !userAgent.includes('chrome')) {
      return { name: 'Safari', isMobile };
    } else if (userAgent.includes('edg')) {
      return { name: 'Edge', isMobile };
    } else {
      return { name: 'Other', isMobile };
    }
  };



  const handleBecomeTrainer = () => {
    if (!isSignedIn) {
      toast.error('Please sign in to become a trainer');
      return;
    }
    
    analyticsService.trackEvent('become_trainer_clicked', {
      source: 'empty_state',
      user_id: user?.id,
      category: 'conversion'
    });
    
    navigate('/update-portfolio');
  };

  const handleReferFriend = () => {
    const message = `🏋️ Join Trenzy - the best fitness trainer platform! Find amazing trainers or become one yourself. Check it out: ${window.location.origin}`;
    
    analyticsService.trackEvent('refer_friend_clicked', {
      source: 'empty_state',
      user_id: user?.id,
      category: 'sharing'
    });
    
    if (navigator.share) {
      navigator.share({
        title: 'Join Trenzy - Fitness Training Platform',
        text: message,
        url: window.location.origin
      }).catch(() => {
        // Fallback if share fails
        navigator.clipboard.writeText(message).then(() => {
          toast.success('Referral link copied to clipboard!');
        });
      });
    } else {
      // Fallback - copy to clipboard
      navigator.clipboard.writeText(message).then(() => {
        toast.success('Referral link copied to clipboard!');
      }).catch(() => {
        toast.error('Unable to copy link. Please share manually.');
      });
    }
  };

  // Note: Client-side filtering is now handled on the server-side through the API
  // The backend handles filtering and pagination together for better performance
  
  // Track search results when filters change
  useEffect(() => {
    if (trainers.length > 0) {
      const hasActiveFilters = activeFilters.length > 0;
      if (hasActiveFilters) {
        analyticsService.trackEvent('filter_results', {
          results_count: trainers.length,
          total_trainers: pagination.totalCount,
          filter_count: activeFilters.length,
          category: 'engagement'
        });
      }
    }
  }, [trainers.length, pagination.totalCount, activeFilters.length]);

  // Filter options
  const serviceTypeFilters = [
    { value: 'online', label: 'Online Training', icon: '💻' },
    { value: 'personal', label: 'Personal Training', icon: '👤' },
    // { value: 'group', label: 'Group Training', icon: '👥' }
  ];

  const specializationFilters = [
    { value: 'yoga', label: 'Yoga', icon: '🧘' },
    { value: 'weight training', label: 'Weight Training', icon: '🏋️' },
    { value: 'crossfit', label: 'CrossFit', icon: '💪' },
    { value: 'pilates', label: 'Pilates', icon: '🤸' },
    { value: 'cardio', label: 'Cardio', icon: '🏃' },
    { value: 'nutrition', label: 'Nutrition', icon: '🥗' },
    { value: 'bodybuilding', label: 'Bodybuilding', icon: '🏆' },
    { value: 'dance', label: 'Dance Fitness', icon: '💃' }
  ];

  // Helper function to get pricing information from services
  const getPricingInfo = (trainer) => {
    if (trainer.services) {
      const enabledServices = Object.entries(trainer.services)
        .filter(([, service]) => service.enabled)
        .map(([serviceId, service]) => ({
          id: serviceId,
          name: serviceId === 'personal' ? 'Personal' : 
                serviceId === 'group' ? 'Group' : 'Online',
          price: service.price
        }));
      
      if (enabledServices.length > 0) {
        return enabledServices;
      }
    }
    // Fallback to hourlyRate if no services
    return [{ id: 'session', name: 'Session', price: trainer.hourlyRate || '1200' }];
  };


  // Generate location-aware SEO content
  const generateSEOContent = () => {
    const urlParams = new URLSearchParams(location.search);
    const serviceParam = urlParams.get('service');
    
    // Get user's city/location
    const getUserLocation = async () => {
      try {
        if (currentLocation) {
          // Use reverse geocoding to get city name
          const response = await fetch(
            `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${currentLocation.lat}&longitude=${currentLocation.lng}&localityLanguage=en`
          );
          const data = await response.json();
          return data.city || data.locality || data.principalSubdivision || 'your area';
        }
      } catch (error) {

      }
      return null;
    };

    let title = 'Find Personal Trainers Near Me | Yoga Instructors & Fitness Coaches';
    let description = 'Find certified personal trainers, yoga instructors, and fitness coaches near you. Book local & online training sessions with verified professionals.';
    let keywords = 'personal trainer near me, yoga trainer near me, fitness trainer near me, gym trainer near me, yoga instructor near me, fitness coach near me';
    let detectedLocation = null;
    
    // Customize based on active filters
    const specializationFilters = activeFilters.filter(f => f.type === 'specialization');
    const serviceFilters = activeFilters.filter(f => f.type === 'service');
    
    // Handle specialization-specific SEO
    if (specializationFilters.length > 0) {
      const primarySpecialization = specializationFilters[0].value;
      const specLabel = specializationFilters[0].label;
      
      const specTitleMap = {
        'yoga': 'Yoga Instructors & Teachers Near Me',
        'weight training': 'Weight Training Coaches & Personal Trainers Near Me',
        'crossfit': 'CrossFit Trainers & Coaches Near Me',
        'pilates': 'Pilates Instructors & Teachers Near Me',
        'cardio': 'Cardio Trainers & Fitness Coaches Near Me',
        'nutrition': 'Nutrition Coaches & Dietitians Near Me',
        'bodybuilding': 'Bodybuilding Coaches & Trainers Near Me',
        'dance': 'Dance Fitness Instructors Near Me'
      };
      
      title = specTitleMap[primarySpecialization] || `${specLabel} Trainers Near Me`;
      description = `Find certified ${primarySpecialization} trainers and instructors near you. Book ${primarySpecialization} sessions with verified professionals in your area.`;
      keywords = `${primarySpecialization} trainer near me, ${primarySpecialization} instructor near me, ${primarySpecialization} coach near me, find ${primarySpecialization} near me`;
      
      // Add additional specializations to keywords
      if (specializationFilters.length > 1) {
        const additionalSpecs = specializationFilters.slice(1).map(f => f.value).join(', ');
        keywords += `, ${additionalSpecs} trainer near me`;
      }
    }
    
    // Handle service type specific SEO
    if (serviceParam === 'online' || serviceFilters.some(f => f.value === 'online')) {
      if (specializationFilters.length > 0) {
        const spec = specializationFilters[0].value;
        title = `Online ${specializationFilters[0].label} Classes & Virtual Training`;
        description = `Find certified online ${spec} trainers for virtual training sessions. Get professional ${spec} coaching from home with personalized workout plans.`;
        keywords += `, online ${spec} trainer, virtual ${spec} classes, ${spec} training online`;
      } else {
        title = 'Online Personal Trainers & Virtual Fitness Coaching';
        description = 'Find certified online personal trainers and fitness coaches for virtual training sessions. Get fit from home with professional guidance and customized workout plans.';
        keywords += ', online personal trainer, virtual fitness coaching, home workout trainer, online fitness classes';
      }
    }
    
    return { title, description, keywords, location: detectedLocation };
  };

  const seoContent = generateSEOContent();
  
  // Get current location name for SEO
  const [locationName, setLocationName] = useState(null);
  
  useEffect(() => {
    const getLocationName = async () => {
      if (currentLocation && locationPermissionStatus === 'granted') {
        try {
          const response = await fetch(
            `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${currentLocation.lat}&longitude=${currentLocation.lng}&localityLanguage=en`
          );
          const data = await response.json();
          const cityName = data.city || data.locality || data.principalSubdivision;
          if (cityName) {
            setLocationName(cityName);
          }
        } catch (error) {
  
        }
      }
    };
    
    getLocationName();
  }, [currentLocation, locationPermissionStatus]);
  
  // Generate structured data for the listing page
  const structuredData = {
    "@context": "https://schema.org",
    "@type": "WebPage",
    "name": seoContent.title,
    "description": seoContent.description,
    "url": window.location.href,
    "mainEntity": {
      "@type": "ItemList",
      "name": "Fitness Trainers",
      "numberOfItems": pagination.totalCount,
      "itemListElement": trainers.slice(0, 5).map((trainer, index) => ({
        "@type": "ListItem",
        "position": index + 1,
        "item": {
          "@type": "Person",
          "@id": `${window.location.origin}/trainer/${trainer._id || trainer.id}`,
          "name": trainer.name || `${trainer.firstName} ${trainer.lastName}`,
          "jobTitle": "Fitness Trainer",
          "description": trainer.bio || `Professional fitness trainer specializing in ${trainer.specializations?.[0] || 'personal training'}`,
          "image": trainer.listingImage || trainer.profilePicture,
          "address": {
            "@type": "PostalAddress",
            "addressLocality": trainer.city || trainer.location
          },
          "aggregateRating": trainer.rating > 0 ? {
            "@type": "AggregateRating",
            "ratingValue": trainer.rating,
            "ratingCount": trainer.reviewCount || 1
          } : undefined
        }
      }))
    }
  };

  if (loading) {
    return (
      <>
        <SEO 
          title="Loading Trainers"
          description="Finding the best fitness trainers for you..."
        />
        <div className="min-h-screen bg-gray-50 flex items-center justify-center">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-green-600 mx-auto mb-4"></div>
            <p className="text-xl text-gray-600">Loading trainers...</p>
          </div>
        </div>
      </>
    );
  }

  return (
    <>
      <SEO 
        title={seoContent.title}
        description={seoContent.description}
        keywords={seoContent.keywords}
        structuredData={structuredData}
        type="website"
        location={locationName}
        specialization={activeFilters.find(f => f.type === 'specialization')?.value}
      />
      <div className="min-h-screen bg-white">

        {/* Hero Section */}
      <section className="bg-gradient-to-br from-green-50 to-blue-50 py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center">
            <h1 className="text-5xl lg:text-6xl font-bold text-gray-900 mb-6 leading-tight">
              {(() => {
                const specializationFilters = activeFilters.filter(f => f.type === 'specialization');
                const serviceFilters = activeFilters.filter(f => f.type === 'service');
                
                if (specializationFilters.length > 0) {
                  const spec = specializationFilters[0].label;
                  return (
                    <>
                      Find {spec}<br />
                      <span className="text-green-600">Near You</span>
                    </>
                  );
                }
                
                if (serviceFilters.some(f => f.value === 'online')) {
                  return (
                    <>
                      Online Fitness<br />
                      <span className="text-green-600">Trainers & Coaches</span>
                    </>
                  );
                }
                
                return (
                  <>
                    Find Personal Trainers<br />
                    <span className="text-green-600">Near You</span>
                  </>
                );
              })()}
            </h1>
            <p className="text-xl text-gray-600 mb-12 max-w-3xl mx-auto leading-relaxed">
              {(() => {
                const specializationFilters = activeFilters.filter(f => f.type === 'specialization');
                const serviceFilters = activeFilters.filter(f => f.type === 'service');
                
                if (specializationFilters.length > 0) {
                  const spec = specializationFilters[0].value;
                  return `Connect with certified ${spec} trainers and instructors near you. Book professional ${spec} sessions with verified fitness experts in your area.`;
                }
                
                if (serviceFilters.some(f => f.value === 'online')) {
                  return 'Get fit from home with certified online personal trainers and fitness coaches. Virtual training sessions with professional guidance and customized workout plans.';
                }
                
                return 'Connect with certified personal trainers, yoga instructors, and fitness coaches near you. Book local training sessions with verified professionals in your area.';
              })()}
            </p>
          </div>
        </div>
      </section>

      {/* Error Message */}
      {error && (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="bg-red-50 border border-red-200 text-red-700 px-6 py-4 rounded-lg">
            {error}
            <button 
              onClick={() => {
                hasFetchedRef.current = false; // Reset flag for retry
                currentLocation && fetchTrainersWithLocation(currentLocation, pagination.currentPage);
              }}
              className="ml-4 text-red-700 underline hover:no-underline"
            >
              Retry
            </button>
          </div>
        </div>
      )}

      {/* Location Permission Notification */}
      {locationPermissionStatus === 'denied' && (() => {
        const browserInfo = getBrowserInfo();
        const browserName = browserInfo.name;
        const isMobile = browserInfo.isMobile;
        
        // Browser-specific instructions
        const getInstructions = () => {
          if (isMobile) {
            return {
              title: "Mobile Browser",
              steps: [
                "Tap the address bar or menu button",
                "Look for 'Site Settings' or 'Permissions'",
                "Find 'Location' and set to 'Allow'",
                "Refresh this page"
              ]
            };
          }
          
          switch (browserName) {
            case 'Chrome':
              return {
                title: "Google Chrome",
                steps: [
                  "Click the location icon 📍 in the address bar",
                  "Select 'Always allow' and click 'Done'",
                  "Refresh this page"
                ]
              };
            case 'Safari':
              return {
                title: "Safari",
                steps: [
                  "Go to Safari → Settings → Websites → Location",
                  "Find this website and select 'Allow'",
                  "Refresh this page"
                ]
              };
            case 'Edge':
              return {
                title: "Microsoft Edge",
                steps: [
                  "Click the location icon 🔒 in the address bar",
                  "Select 'Always allow' for location",
                  "Refresh this page"
                ]
              };
            default:
              return {
                title: "Your Browser",
                steps: [
                  "Look for a location or lock icon in the address bar",
                  "Click it and allow location access",
                  "Or check your browser's site settings",
                  "Refresh this page"
                ]
              };
          }
        };
        
        const instructions = getInstructions();
        
        return (
          <section className="bg-blue-50 border-b border-blue-200">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 sm:py-6">
              <div className="bg-white rounded-lg p-4 sm:p-6 shadow-sm border border-blue-200">
                <div className="flex flex-col sm:flex-row sm:items-start space-y-4 sm:space-y-0 sm:space-x-4">
                  <div className="flex-shrink-0 self-center sm:self-start">
                    <svg className="w-6 h-6 sm:w-8 sm:h-8 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                    </svg>
                  </div>
                  <div className="flex-1 text-center sm:text-left">
                    <h3 className="text-base sm:text-lg font-semibold text-blue-900 mb-2">
                      Enable Location Access to Find Nearby Trainers
                    </h3>
                    <p className="text-sm text-blue-700 mb-4">
                      We're currently showing online trainers. To find trainers near you, please enable location access.
                    </p>
                    
                    <div className="bg-blue-50 rounded-lg p-3 sm:p-4 mb-4">
                      <h4 className="font-medium text-blue-900 mb-3 text-sm sm:text-base">
                        For {instructions.title}:
                      </h4>
                      <div className="space-y-2 text-sm text-blue-800">
                        {instructions.steps.map((step, index) => (
                          <div key={index} className="flex items-start space-x-2">
                            <span className="flex-shrink-0 w-5 h-5 bg-blue-200 text-blue-800 rounded-full flex items-center justify-center text-xs font-medium">
                              {index + 1}
                            </span>
                            <p className="flex-1">{step}</p>
                          </div>
                        ))}
                      </div>
                    </div>
                    
                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between space-y-3 sm:space-y-0 gap-3">
                      <p className="text-xs sm:text-sm text-blue-600 text-center sm:text-left">
                        💡 <strong>Tip:</strong> After enabling, refresh to see nearby trainers!
                      </p>
                      <button
                        onClick={() => window.location.reload()}
                        className="inline-flex items-center justify-center px-3 py-2 sm:px-4 border border-transparent text-sm font-medium rounded-md text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 transition-colors w-full sm:w-auto"
                      >
                        <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                        </svg>
                        Refresh Page
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </section>
        );
      })()}

      {/* Filter Section */}
      <section className="py-8 bg-gray-50 border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          {/* Filter Tags */}
          <div className="space-y-4">
            {/* Service Type Filters */}
            <div>
              <h3 className="text-sm font-semibold text-gray-700 mb-3">Training Type</h3>
              <div className="flex flex-wrap gap-2">
                {serviceTypeFilters.map((filter) => {
                  const isActive = activeFilters.some(f => f.type === 'service' && f.value === filter.value);
                  return (
                    <button
                      key={filter.value}
                      onClick={() => addFilter('service', filter.value, filter.label)}
                      className={`inline-flex items-center px-4 py-2 border rounded-full text-sm font-medium transition-colors duration-200 ${
                        isActive
                          ? 'bg-green-100 text-green-800 border-green-300'
                          : 'bg-white hover:bg-green-50 text-gray-700 hover:text-green-700 border-gray-300 hover:border-green-300'
                      }`}
                    >
                      <span className="mr-2">{filter.icon}</span>
                      {filter.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Specialization Filters */}
            <div>
              <h3 className="text-sm font-semibold text-gray-700 mb-3">Specializations</h3>
              <div className="flex flex-wrap gap-2">
                {specializationFilters.map((filter) => {
                  const isActive = activeFilters.some(f => f.type === 'specialization' && f.value === filter.value);
                  return (
                    <button
                      key={filter.value}
                      onClick={() => addFilter('specialization', filter.value, filter.label)}
                      className={`inline-flex items-center px-4 py-2 border rounded-full text-sm font-medium transition-colors duration-200 ${
                        isActive
                          ? 'bg-green-100 text-green-800 border-green-300'
                          : 'bg-white hover:bg-green-50 text-gray-700 hover:text-green-700 border-gray-300 hover:border-green-300'
                      }`}
                    >
                      <span className="mr-2">{filter.icon}</span>
                      {filter.label}
                    </button>
                  );
                })}
              </div>
            </div>

                       </div>
           
           {/* Active Filters - Always Visible */}
           {activeFilters.length > 0 && (
             <div className="mt-6 pt-4 border-t border-gray-200">
               <div className="flex items-center justify-between mb-3">
                 <h3 className="text-sm font-semibold text-gray-700">Active Filters</h3>
                 <button
                   onClick={clearAllFilters}
                   className="text-sm text-red-600 hover:text-red-700 font-medium"
                 >
                   Clear All
                 </button>
               </div>
               <div className="flex flex-wrap gap-2">
                 {activeFilters.map((filter, index) => (
                   <span
                     key={index}
                     className="inline-flex items-center px-3 py-1 bg-green-100 text-green-800 rounded-full text-sm font-medium"
                   >
                     {filter.label}
                     <button
                       onClick={() => removeFilter(filter)}
                       className="ml-2 w-4 h-4 text-green-600 hover:text-green-800"
                     >
                       <svg fill="none" stroke="currentColor" viewBox="0 0 24 24">
                         <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                       </svg>
                     </button>
                   </span>
                 ))}
               </div>
             </div>
           )}
         </div>
      </section>

      {/* Trainers List - Full Width Hero Cards */}
      <section className="py-20 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center mb-12">
            <div>
              <h2 className="text-3xl font-bold text-gray-900 mb-2">
                {trainers.length > 0 ? 'Available Trainers' : 'No trainers found'}
              </h2>
              <p className="text-gray-600">
                {(() => {
                  const isOnlineSelected = activeFilters.some(filter => filter.type === 'service' && filter.value === 'online');
                  const radius = isOnlineSelected ? 500 : 20;
                  return `${pagination.totalCount} trainer${pagination.totalCount !== 1 ? 's' : ''} available within ${radius} km`;
                })()}
                {(activeFilters.length > 0 || selectedSpecialization !== 'all' || selectedServiceType !== 'all') && (
                  <span className="text-green-600 font-medium"> (filtered)</span>
                )}
              </p>
              <p className="text-sm text-gray-500 mt-1">
                Showing {trainers.length > 0 ? ((pagination.currentPage - 1) * pagination.limit + 1) : 0} - {Math.min(pagination.currentPage * pagination.limit, pagination.totalCount)} of {pagination.totalCount} trainers
                {activeFilters.length > 0 && (
                  <span className="text-green-600"> • {activeFilters.length} filter{activeFilters.length !== 1 ? 's' : ''} active</span>
                )}
                {activeFilters.some(filter => filter.type === 'service' && filter.value === 'online') && (
                  <span className="text-blue-600"> • Expanded radius for online training</span>
                )}
              </p>
                          </div>
            </div>

          {trainers.length > 0 ? (
            <>
              <div className="space-y-8">
                {trainers.map((trainer) => (
                  <div 
                    key={trainer._id || trainer.id}
                    className="bg-white rounded-2xl shadow-lg hover:shadow-2xl transition-all duration-300 overflow-hidden border border-gray-100"
                  >
                    {/* Full Width Hero Layout */}
                    <div className="grid grid-cols-1 lg:grid-cols-3 min-h-[400px]">
                      {/* Left - Hero Image */}
                      <div className="lg:col-span-1 relative bg-gradient-to-br from-green-100 to-blue-100">
                        <img 
                          src={trainer.listingImage || trainer.profilePicture || 'https://images.unsplash.com/photo-1571019613454-1cb2f99b2d8b?ixlib=rb-4.0.3&auto=format&fit=crop&w=500&q=80'} 
                          alt={trainer.name || `${trainer.firstName} ${trainer.lastName}`} 
                          className="w-full h-full object-cover cursor-pointer hover:scale-105 transition-transform duration-300"
                          onClick={() => handleTrainerClick(trainer._id || trainer.id)}
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/30 to-transparent"></div>
                        
                        {/* Rating Badge */}
                        <div className="absolute top-4 right-4 bg-white rounded-full px-3 py-1 flex items-center shadow-lg">
                          <svg className="w-4 h-4 text-yellow-400 mr-1" fill="currentColor" viewBox="0 0 20 20">
                            <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                          </svg>
                          <span className="text-sm font-semibold text-gray-800">{trainer.rating > 0 ? trainer.rating.toFixed(1) : '4.2'}</span>
                        </div>

                                                {/* Specialization Badges */}
                          <div className="absolute bottom-4 left-4">
                            {(() => {
                              // Get up to 2 random specializations from the array
                              const specs = trainer.specializations || [];
                              if (specs.length === 0) {
                                // Fallback to single specialization or default
                                return (
                                  <span className="inline-block bg-green-600 text-white text-sm font-medium px-4 py-2 rounded-full shadow-lg">
                                    {trainer.specialization || 'Personal Trainer'}
                                  </span>
                                );
                              }
                              
                              // Take up to 2 random specializations
                              const shuffled = [...specs].sort(() => 0.5 - Math.random());
                              const selectedSpecs = shuffled.slice(0, 2);
                              
                              return (
                                <div className="flex flex-wrap gap-2">
                                  {selectedSpecs.map((spec, index) => (
                                    <span key={index} className="inline-block bg-green-600 text-white text-sm font-medium px-3 py-1 rounded-full shadow-lg">
                                      {spec}
                                    </span>
                                  ))}
                                </div>
                              );
                            })()}
                          </div>
                      </div>

                      {/* Center - Main Details */}
                      <div className="lg:col-span-1 p-8 flex flex-col justify-between">
                        <div>
                          <h3 className="text-2xl font-bold text-gray-900 mb-3 cursor-pointer hover:text-green-600 transition-colors"
                              onClick={() => handleTrainerClick(trainer._id || trainer.id)}>
                            {trainer.name || `${trainer.firstName} ${trainer.lastName}`}
                          </h3>
                          
                          <div className="flex items-center text-gray-600 mb-4">
                            <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                            </svg>
                            <span className="text-sm">{trainer.location || 'Mumbai'}</span>
                            <span className="mx-3">•</span>
                            <span className="text-sm">{trainer.experience || '5+'} years</span>
                            {trainer.distance !== null && trainer.distance !== undefined && trainer.distance >= 0 ? (
                              <>
                                <span className="mx-3">•</span>
                                <span className="text-sm text-green-600 font-medium">{trainer.distance} km away</span>
                              </>
                            ) : (
                              <>
                                <span className="mx-3">•</span>
                                <span className="text-sm text-gray-500">Distance not available</span>
                              </>
                            )}
                          </div>

                          <p className="text-gray-700 text-sm leading-relaxed mb-6">
                            {trainer.bio || trainer.description || 'Experienced fitness trainer dedicated to helping you achieve your health and wellness goals.'}
                          </p>

                          {/* Gym Details (optional) */}
                          {(trainer.gymInfo?.name || trainer.gymInfo?.address || (trainer.gymInfo?.coordinates?.lat && trainer.gymInfo?.coordinates?.lng)) && (
                            <div className="mb-6 p-3 bg-gray-50 border border-gray-200 rounded-lg">
                              {trainer.gymInfo?.name && (
                                <div className="flex items-start text-gray-800 text-sm mb-1">
                                  <span className="mr-2">🏋️</span>
                                  <span className="font-medium">{trainer.gymInfo.name}</span>
                                </div>
                              )}
                              {trainer.gymInfo?.address && (
                                <div className="flex items-start text-gray-600 text-sm mb-1">
                                  <span className="mr-2">📍</span>
                                  <span className="whitespace-pre-line">{trainer.gymInfo.address}</span>
                                </div>
                              )}
                              {/* Directions link removed for now */}
                            </div>
                          )}

                          {/* Certifications */}
                          {trainer.certifications && trainer.certifications.length > 0 && (
                            <div className="mb-6">
                              <h4 className="text-sm font-semibold text-gray-900 mb-2">Certifications</h4>
                              <div className="flex flex-wrap gap-2">
                                {trainer.certifications.slice(0, 2).map((cert, index) => (
                                  <span key={index} className="text-xs bg-green-50 text-green-700 px-2 py-1 rounded-full">
                                    {cert}
                                  </span>
                                ))}
                              </div>
                            </div>
                          )}

                          {/* Stats Row */}
                          <div className="grid grid-cols-3 gap-4 mb-6">
                            <div className="text-center">
                              <div className="text-xl font-bold text-gray-900">{trainer.rating > 0 ? trainer.rating.toFixed(1) : '4.2'}</div>
                              <div className="text-xs text-gray-500">Rating</div>
                            </div>
                            <div className="text-center">
                              <div className="text-xl font-bold text-green-600">{trainer.reviews || trainer.totalReviews || '0'}</div>
                              <div className="text-xs text-gray-500">Reviews</div>
                            </div>
                            <div className="text-center">
                              <div className="text-xl font-bold text-blue-600">{trainer.experience || '5+'}</div>
                              <div className="text-xs text-gray-500">Years of Experience</div>
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* Right - Booking Options */}
                      <div className="lg:col-span-1 p-8 bg-gray-50 flex flex-col justify-between">
                        <div>
                          <h4 className="text-lg font-semibold text-gray-900 mb-4">Available Times</h4>
                          <div className="grid grid-cols-3 gap-2 mb-6">
                            {(trainer.availableSlots || ['Morning (6 AM - 10 AM)', 'Evening (5 PM - 9 PM)']).slice(0, 6).map((slot, index) => (
                              <div key={index} className="flex items-center text-gray-700 bg-green-50 px-2 py-1.5 rounded-md border border-green-200">
                                <svg className="w-3 h-3 text-green-500 mr-2 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                                </svg>
                                <span className="text-xs font-medium">{slot}</span>
                              </div>
                            ))}
                            {(trainer.availableSlots || []).length > 6 && (
                              <div className="text-xs text-gray-500 italic col-span-full">
                                +{(trainer.availableSlots || []).length - 6} more times
                              </div>
                            )}
                          </div>

                          <div className="mb-6">
                            <h4 className="text-sm font-semibold text-gray-900 mb-3">Pricing</h4>
                            <div className="space-y-2">
                              {getPricingInfo(trainer).map((service, index) => (
                                <div key={index} className="flex justify-between items-center p-3 bg-white rounded-lg border border-gray-200">
                                  <span className="text-sm font-medium text-gray-700">{service.name}</span>
                                  <span className="text-lg font-bold text-green-600">₹{service.price}</span>
                                </div>
                              ))}
                            </div>
                          </div>
                        </div>

                        {/* Action Buttons */}
                        <div className="space-y-3">
                          <button 
                            onClick={(e) => handleBookNow(trainer, e)}
                            className="w-full bg-green-600 hover:bg-green-700 text-white py-3 rounded-full font-semibold transition duration-300 transform hover:scale-105"
                          >
                            Book Session
                          </button>
                          <button 
                            onClick={() => handleTrainerClick(trainer._id || trainer.id)}
                            className="w-full border-2 border-green-600 text-green-600 hover:bg-green-600 hover:text-white py-3 rounded-full font-semibold transition duration-300"
                          >
                            View Full Profile
                          </button>
                          <p className="text-center text-gray-500 text-xs">
                            Free cancellation up to 24 hours before session
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
              
              {/* Pagination Controls */}
              {pagination.totalPages > 1 && (
                <div className="flex justify-center items-center space-x-4 mt-12">
                  <button
                    onClick={() => handlePageChange(pagination.currentPage - 1)}
                    disabled={!pagination.hasPrevPage}
                    className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                      pagination.hasPrevPage
                        ? 'bg-green-600 text-white hover:bg-green-700'
                        : 'bg-gray-200 text-gray-400 cursor-not-allowed'
                    }`}
                  >
                    Previous
                  </button>
                  
                  <div className="flex space-x-2">
                    {(() => {
                      const pages = [];
                      const startPage = Math.max(1, pagination.currentPage - 2);
                      const endPage = Math.min(pagination.totalPages, pagination.currentPage + 2);
                      
                      for (let i = startPage; i <= endPage; i++) {
                        pages.push(
                          <button
                            key={i}
                            onClick={() => handlePageChange(i)}
                            className={`px-3 py-2 rounded-lg font-medium transition-colors ${
                              i === pagination.currentPage
                                ? 'bg-green-600 text-white'
                                : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                            }`}
                          >
                            {i}
                          </button>
                        );
                      }
                      return pages;
                    })()}
                  </div>
                  
                  <button
                    onClick={() => handlePageChange(pagination.currentPage + 1)}
                    disabled={!pagination.hasNextPage}
                    className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                      pagination.hasNextPage
                        ? 'bg-green-600 text-white hover:bg-green-700'
                        : 'bg-gray-200 text-gray-400 cursor-not-allowed'
                    }`}
                  >
                    Next
                  </button>
                </div>
              )}
            </>
          ) : (
            <EmptyTrainerState 
              onBecomeTrainer={handleBecomeTrainer}
              onReferFriend={handleReferFriend}
            />
          )}
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 bg-gradient-to-r from-green-500 to-emerald-600 text-white">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="text-4xl font-bold mb-6">Ready to Start Your Fitness Journey?</h2>
          <p className="text-xl text-green-100 mb-8 leading-relaxed">
            Join thousands of satisfied clients who have transformed their lives with our expert trainers.
            Your perfect fitness coach is just one click away.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <button 
              onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
              className="bg-white text-green-700 hover:bg-gray-100 px-8 py-4 rounded-full font-semibold text-lg transition duration-300 shadow-lg"
            >
              Browse Trainers
            </button>
          </div>
        </div>
      </section>


      <Footer />

      </div>
    </>
  );
};

export default TrainerListingPage;