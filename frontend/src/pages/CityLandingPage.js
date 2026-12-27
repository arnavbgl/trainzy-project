import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useUser } from '../contexts/UserContext';
import PublicApiService from '../services/publicApi';
import UserService from '../services/userService';
import Footer from '../components/Footer';
import SEO from '../components/SEO';
import analyticsService from '../services/analytics';

const CityLandingPage = () => {
  const { city, specialization } = useParams();
  const navigate = useNavigate();
  const { user, isSignedIn } = useUser();
  const [trainers, setTrainers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // City coordinates for major Indian cities
  const cityCoordinates = {
    'mumbai': { lat: 19.0760, lng: 72.8777, name: 'Mumbai' },
    'delhi': { lat: 28.7041, lng: 77.1025, name: 'Delhi' },
    'bangalore': { lat: 12.9716, lng: 77.5946, name: 'Bangalore' },
    'pune': { lat: 18.5204, lng: 73.8567, name: 'Pune' },
    'hyderabad': { lat: 17.3850, lng: 78.4867, name: 'Hyderabad' },
    'chennai': { lat: 13.0827, lng: 80.2707, name: 'Chennai' },
    'kolkata': { lat: 22.5726, lng: 88.3639, name: 'Kolkata' },
    'ahmedabad': { lat: 23.0225, lng: 72.5714, name: 'Ahmedabad' },
    'jaipur': { lat: 26.9124, lng: 75.7873, name: 'Jaipur' },
    'lucknow': { lat: 26.8467, lng: 80.9462, name: 'Lucknow' }
  };

  const cityInfo = cityCoordinates[city?.toLowerCase()];
  const specializationMap = {
    'yoga': 'Yoga',
    'personal-trainer': 'Personal Training',
    'weight-training': 'Weight Training',
    'crossfit': 'CrossFit',
    'pilates': 'Pilates',
    'cardio': 'Cardio',
    'nutrition': 'Nutrition',
    'bodybuilding': 'Bodybuilding',
    'dance': 'Dance Fitness'
  };

  const specializationLabel = specializationMap[specialization] || '';

  useEffect(() => {
    if (cityInfo) {
      fetchTrainers();
    } else {
      setError('City not found');
      setLoading(false);
    }
  }, [city, specialization, cityInfo]);

  const fetchTrainers = async () => {
    try {
      setLoading(true);
      
      const params = {
        latitude: cityInfo.lat,
        longitude: cityInfo.lng,
        radius: 50, // 50km radius for city-specific searches
        page: 1,
        limit: 10
      };

      // Add specialization filter if specified
      if (specialization && specializationLabel) {
        params.filters = JSON.stringify([{
          type: 'specialization',
          value: specializationLabel.toLowerCase(),
          label: specializationLabel
        }]);
      }

      const response = isSignedIn 
        ? await UserService.getNearbyTrainers(params)
        : await PublicApiService.getNearbyTrainers(params);

      if (response.success) {
        setTrainers(response.data || []);
      } else {
        setError(response.message || 'Failed to fetch trainers');
      }
    } catch (error) {
      console.error('Error fetching trainers:', error);
      setError('Failed to fetch trainers');
    } finally {
      setLoading(false);
    }
  };

  const generateSEOContent = () => {
    if (!cityInfo) {
      return {
        title: 'City Not Found',
        description: 'The requested city page could not be found.',
        keywords: 'fitness trainer, personal trainer'
      };
    }

    const cityName = cityInfo.name;
    let title, description, keywords;

    if (specializationLabel) {
      title = `${specializationLabel} Trainers in ${cityName} | Find ${specializationLabel} Instructors Near You`;
      description = `Find certified ${specializationLabel.toLowerCase()} trainers and instructors in ${cityName}. Book professional ${specializationLabel.toLowerCase()} sessions with verified fitness experts. Browse top-rated ${specializationLabel.toLowerCase()} trainers in ${cityName}.`;
      keywords = `${specializationLabel.toLowerCase()} trainer ${cityName.toLowerCase()}, ${specializationLabel.toLowerCase()} instructor ${cityName.toLowerCase()}, ${specializationLabel.toLowerCase()} classes ${cityName.toLowerCase()}, find ${specializationLabel.toLowerCase()} ${cityName.toLowerCase()}`;
    } else {
      title = `Personal Trainers in ${cityName} | Fitness Coaches & Gym Trainers Near You`;
      description = `Find certified personal trainers, fitness coaches, and gym trainers in ${cityName}. Book professional training sessions with verified fitness experts. Browse top-rated trainers in ${cityName} for yoga, weight training, and more.`;
      keywords = `personal trainer ${cityName.toLowerCase()}, fitness trainer ${cityName.toLowerCase()}, gym trainer ${cityName.toLowerCase()}, yoga instructor ${cityName.toLowerCase()}, fitness coach ${cityName.toLowerCase()}`;
    }

    return { title, description, keywords };
  };

  const seoContent = generateSEOContent();

  const handleTrainerClick = (trainerId) => {
    analyticsService.trackTrainerView(trainerId, 'city_landing_page');
    navigate(`/trainer/${trainerId}`);
  };

  const handleBookNow = (trainer, e) => {
    e.stopPropagation();
    
    if (!isSignedIn) {
      navigate('/auth');
      return;
    }
    
    analyticsService.trackBookingAttempt(trainer.id || trainer._id, 'city_landing');
    navigate(`/trainer/${trainer.id || trainer._id}`, { state: { openBooking: true } });
  };

  const handleFindAllTrainers = () => {
    let url = '/trainers';
    const params = new URLSearchParams();
    
    if (specializationLabel) {
      params.append('specialization', specializationLabel.toLowerCase());
    }
    
    if (params.toString()) {
      url += '?' + params.toString();
    }
    
    navigate(url);
  };

  // Generate structured data
  const structuredData = {
    "@context": "https://schema.org",
    "@type": "LocalBusiness",
    "name": `Trainzy - ${cityInfo?.name || city}`,
    "description": seoContent.description,
    "url": window.location.href,
    "address": {
      "@type": "PostalAddress",
      "addressLocality": cityInfo?.name || city,
      "addressCountry": "India"
    },
    "geo": cityInfo ? {
      "@type": "GeoCoordinates",
      "latitude": cityInfo.lat,
      "longitude": cityInfo.lng
    } : undefined,
    "serviceArea": {
      "@type": "GeoCircle",
      "geoMidpoint": {
        "@type": "GeoCoordinates",
        "latitude": cityInfo?.lat,
        "longitude": cityInfo?.lng
      },
      "geoRadius": "50000"
    },
    "hasOfferCatalog": {
      "@type": "OfferCatalog",
      "name": "Fitness Training Services",
      "itemListElement": specializationLabel ? [{
        "@type": "Offer",
        "itemOffered": {
          "@type": "Service",
          "name": specializationLabel,
          "areaServed": cityInfo?.name || city
        }
      }] : [
        {
          "@type": "Offer",
          "itemOffered": {
            "@type": "Service",
            "name": "Personal Training",
            "areaServed": cityInfo?.name || city
          }
        },
        {
          "@type": "Offer",
          "itemOffered": {
            "@type": "Service",
            "name": "Yoga Classes",
            "areaServed": cityInfo?.name || city
          }
        }
      ]
    }
  };

  if (loading) {
    return (
      <>
        <SEO 
          title={`Loading ${cityInfo?.name || city} Trainers...`}
          description={`Finding the best fitness trainers in ${cityInfo?.name || city}...`}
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

  if (error || !cityInfo) {
    return (
      <>
        <SEO 
          title="City Not Found | Trainzy"
          description="The requested city page could not be found. Explore our other locations for fitness trainers."
        />
        <div className="min-h-screen bg-gray-50 flex items-center justify-center">
          <div className="text-center">
            <h1 className="text-2xl font-bold text-gray-900 mb-4">City Not Found</h1>
            <p className="text-gray-600 mb-8">We don't have trainers listed for this city yet.</p>
            <button 
              onClick={() => navigate('/trainers')}
              className="bg-green-600 text-white px-6 py-3 rounded-lg hover:bg-green-700 transition-colors"
            >
              Explore All Trainers
            </button>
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
        location={cityInfo.name}
        specialization={specializationLabel?.toLowerCase()}
      />
      
      <div className="min-h-screen bg-white">
        {/* Hero Section */}
        <section className="bg-gradient-to-br from-green-50 to-blue-50 py-20">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center">
              <h1 className="text-5xl lg:text-6xl font-bold text-gray-900 mb-6 leading-tight">
                {specializationLabel ? (
                  <>
                    Find {specializationLabel}<br />
                    <span className="text-green-600">Trainers in {cityInfo.name}</span>
                  </>
                ) : (
                  <>
                    Personal Trainers in<br />
                    <span className="text-green-600">{cityInfo.name}</span>
                  </>
                )}
              </h1>
              <p className="text-xl text-gray-600 mb-12 max-w-3xl mx-auto leading-relaxed">
                {specializationLabel 
                  ? `Connect with certified ${specializationLabel.toLowerCase()} trainers and instructors in ${cityInfo.name}. Book professional ${specializationLabel.toLowerCase()} sessions with verified fitness experts in your area.`
                  : `Connect with certified personal trainers, yoga instructors, and fitness coaches in ${cityInfo.name}. Book local training sessions with verified professionals near you.`
                }
              </p>
            </div>
          </div>
        </section>

        {/* Trainers Section */}
        <section className="py-20 bg-white">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex justify-between items-center mb-12">
              <div>
                <h2 className="text-3xl font-bold text-gray-900 mb-2">
                  {specializationLabel 
                    ? `${specializationLabel} Trainers in ${cityInfo.name}`
                    : `Fitness Trainers in ${cityInfo.name}`
                  }
                </h2>
                <p className="text-gray-600">
                  {trainers.length} trainer{trainers.length !== 1 ? 's' : ''} available in {cityInfo.name}
                </p>
              </div>
            </div>

            {trainers.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 mb-12">
                {trainers.slice(0, 6).map((trainer) => (
                  <div 
                    key={trainer._id || trainer.id}
                    className="bg-white rounded-2xl shadow-lg hover:shadow-xl transition-all duration-300 overflow-hidden border border-gray-100 cursor-pointer"
                    onClick={() => handleTrainerClick(trainer._id || trainer.id)}
                  >
                    <div className="h-48 bg-gradient-to-br from-green-100 to-blue-100 relative">
                      <img 
                        src={trainer.listingImage || trainer.profilePicture || 'https://images.unsplash.com/photo-1571019613454-1cb2f99b2d8b?ixlib=rb-4.0.3&auto=format&fit=crop&w=500&q=80'} 
                        alt={trainer.name || `${trainer.firstName} ${trainer.lastName}`} 
                        className="w-full h-full object-cover"
                      />
                      <div className="absolute top-4 right-4 bg-white rounded-full px-3 py-1 flex items-center shadow-lg">
                        <svg className="w-4 h-4 text-yellow-400 mr-1" fill="currentColor" viewBox="0 0 20 20">
                          <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                        </svg>
                        <span className="text-sm font-semibold text-gray-800">
                          {trainer.rating > 0 ? trainer.rating.toFixed(1) : '4.2'}
                        </span>
                      </div>
                    </div>
                    
                    <div className="p-6">
                      <h3 className="text-xl font-bold text-gray-900 mb-2">
                        {trainer.name || `${trainer.firstName} ${trainer.lastName}`}
                      </h3>
                      
                      <div className="flex items-center text-gray-600 mb-3">
                        <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                        </svg>
                        <span className="text-sm">{trainer.location || cityInfo.name}</span>
                      </div>

                      <p className="text-gray-700 text-sm mb-4 line-clamp-2">
                        {trainer.bio || `Experienced ${specializationLabel || 'fitness'} trainer in ${cityInfo.name}`}
                      </p>

                      <div className="flex justify-between items-center">
                        <span className="text-lg font-bold text-green-600">
                          ₹{trainer.hourlyRate || '1200'}/session
                        </span>
                        <button 
                          onClick={(e) => handleBookNow(trainer, e)}
                          className="bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700 transition-colors text-sm font-medium"
                        >
                          Book Now
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-20">
                <h3 className="text-2xl font-bold text-gray-900 mb-4">
                  No {specializationLabel || 'fitness'} trainers found in {cityInfo.name}
                </h3>
                <p className="text-gray-600 mb-8">
                  We're working on expanding our network. Check back soon or explore other cities.
                </p>
                <button 
                  onClick={handleFindAllTrainers}
                  className="bg-green-600 text-white px-6 py-3 rounded-lg hover:bg-green-700 transition-colors"
                >
                  Explore All Trainers
                </button>
              </div>
            )}

            {/* Call to Action */}
            {trainers.length > 0 && (
              <div className="text-center">
                <button 
                  onClick={handleFindAllTrainers}
                  className="bg-green-600 text-white px-8 py-4 rounded-lg hover:bg-green-700 transition-colors font-semibold"
                >
                  View All {specializationLabel || 'Fitness'} Trainers
                </button>
              </div>
            )}
          </div>
        </section>

        {/* City Info Section */}
        <section className="py-20 bg-gray-50">
          <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
            <h2 className="text-3xl font-bold text-gray-900 mb-8">
              Why Choose Fitness Trainers in {cityInfo.name}?
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              <div className="text-center">
                <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
                  <svg className="w-8 h-8 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                  </svg>
                </div>
                <h3 className="text-xl font-semibold text-gray-900 mb-2">Local Expertise</h3>
                <p className="text-gray-600">
                  Trainers who understand the local fitness culture and preferences in {cityInfo.name}
                </p>
              </div>
              <div className="text-center">
                <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
                  <svg className="w-8 h-8 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                </div>
                <h3 className="text-xl font-semibold text-gray-900 mb-2">Verified Professionals</h3>
                <p className="text-gray-600">
                  All trainers are background-checked and certified for your safety and success
                </p>
              </div>
              <div className="text-center">
                <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
                  <svg className="w-8 h-8 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                </div>
                <h3 className="text-xl font-semibold text-gray-900 mb-2">Flexible Scheduling</h3>
                <p className="text-gray-600">
                  Book sessions that fit your schedule with convenient timing options
                </p>
              </div>
            </div>
          </div>
        </section>
      </div>
      
      <Footer />
    </>
  );
};

export default CityLandingPage;
