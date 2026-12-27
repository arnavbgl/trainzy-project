import ReactGA from 'react-ga4';

class AnalyticsService {
  constructor() {
    this.isInitialized = false;
    this.measurementId = process.env.REACT_APP_GA_MEASUREMENT_ID;
  }

  // Initialize Google Analytics
  initialize() {
    if (!this.measurementId) {
      console.warn('Google Analytics Measurement ID not found in environment variables');
      return false;
    }

    if (this.isInitialized) {
      return true;
    }

    try {
      ReactGA.initialize(this.measurementId, {
        // Enable debug mode in development
        debug: process.env.NODE_ENV === 'development',
        // Additional configuration options
        gtagOptions: {
          anonymize_ip: true, // Anonymize IP addresses for privacy
          allow_google_signals: false, // Disable Google Signals
          allow_ad_personalization_signals: false // Disable ad personalization
        }
      });

      this.isInitialized = true;
      return true;
    } catch (error) {
      console.error('Failed to initialize Google Analytics:', error);
      return false;
    }
  }

  // Track page views
  trackPageView(path, title) {
    if (!this.isInitialized) return;

    try {
      ReactGA.send({ 
        hitType: 'pageview', 
        page: path,
        title: title || document.title
      });
    } catch (error) {
      console.error('Failed to track page view:', error);
    }
  }

  // Track custom events
  trackEvent(eventName, parameters = {}) {
    if (!this.isInitialized) return;

    try {
      ReactGA.event(eventName, parameters);
    } catch (error) {
      console.error('Failed to track event:', error);
    }
  }

  // Specific event tracking methods for your app
  trackTrainerView(trainerId, trainerName) {
    this.trackEvent('trainer_view', {
      trainer_id: trainerId,
      trainer_name: trainerName,
      category: 'engagement'
    });
  }

  trackBookingAttempt(trainerId, serviceType) {
    this.trackEvent('booking_attempt', {
      trainer_id: trainerId,
      service_type: serviceType,
      category: 'conversion'
    });
  }

  trackBookingComplete(trainerId, serviceType, amount) {
    this.trackEvent('booking_complete', {
      trainer_id: trainerId,
      service_type: serviceType,
      value: amount,
      currency: 'INR',
      category: 'conversion'
    });
  }

  trackSearch(searchTerm, resultsCount) {
    this.trackEvent('search', {
      search_term: searchTerm,
      results_count: resultsCount,
      category: 'engagement'
    });
  }

  trackFilterUse(filterType, filterValue) {
    this.trackEvent('filter_use', {
      filter_type: filterType,
      filter_value: filterValue,
      category: 'engagement'
    });
  }

  trackSignUp(method = 'email') {
    this.trackEvent('sign_up', {
      method: method,
      category: 'conversion'
    });
  }

  trackLogin(method = 'email') {
    this.trackEvent('login', {
      method: method,
      category: 'engagement'
    });
  }

  trackChatInitiated(trainerId) {
    this.trackEvent('chat_initiated', {
      trainer_id: trainerId,
      category: 'engagement'
    });
  }

  trackLocationPermission(granted) {
    this.trackEvent('location_permission', {
      granted: granted,
      category: 'user_interaction'
    });
  }

  // Track user timing (performance metrics)
  trackTiming(category, variable, value, label) {
    if (!this.isInitialized) return;

    try {
      ReactGA.gtag('event', 'timing_complete', {
        name: variable,
        value: value,
        event_category: category,
        event_label: label
      });
    } catch (error) {
      console.error('Failed to track timing:', error);
    }
  }

  // Track exceptions/errors
  trackException(description, fatal = false) {
    if (!this.isInitialized) return;

    try {
      ReactGA.gtag('event', 'exception', {
        description: description,
        fatal: fatal
      });
    } catch (error) {
      console.error('Failed to track exception:', error);
    }
  }

  // Set user properties (for user segmentation)
  setUserProperty(property, value) {
    if (!this.isInitialized) return;

    try {
      ReactGA.gtag('config', this.measurementId, {
        custom_map: { [property]: value }
      });
    } catch (error) {
      console.error('Failed to set user property:', error);
    }
  }

  // Set user ID (for cross-device tracking)
  setUserId(userId) {
    if (!this.isInitialized) return;

    try {
      ReactGA.gtag('config', this.measurementId, {
        user_id: userId
      });
    } catch (error) {
      console.error('Failed to set user ID:', error);
    }
  }
}

// Create singleton instance
const analyticsService = new AnalyticsService();

export default analyticsService; 