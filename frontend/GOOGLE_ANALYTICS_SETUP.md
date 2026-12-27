# Google Analytics Setup Guide

## 1. Create Google Analytics Property

1. Go to [Google Analytics](https://analytics.google.com/)
2. Create a new account or use existing one
3. Create a new GA4 property for your website
4. Get your **Measurement ID** (format: G-XXXXXXXXXX)

## 2. Environment Configuration

Add your Google Analytics Measurement ID to your environment variables:

```bash
# In your .env file
REACT_APP_GA_MEASUREMENT_ID=G-XXXXXXXXXX
```

Replace `G-XXXXXXXXXX` with your actual Measurement ID from Google Analytics.

## 3. What's Already Configured

The Google Analytics integration is already set up in your app with the following features:

### Automatic Tracking
- **Page Views**: Automatically tracks all page visits and route changes
- **User Sessions**: Tracks user engagement and session duration

### Custom Events Tracked
- **Trainer Views**: When users click on trainer profiles
- **Booking Attempts**: When users try to book sessions
- **Booking Completions**: When bookings are successfully completed
- **Filter Usage**: When users apply filters (online, yoga, etc.)
- **Location Permission**: Whether users grant or deny location access
- **Search Results**: Number of trainers found after filtering

### Performance Tracking
- **Page Load Times**: Monitors app performance
- **Error Tracking**: Captures JavaScript errors and exceptions

## 4. Privacy Features

The implementation includes privacy-friendly settings:
- IP anonymization enabled
- Google Signals disabled
- Ad personalization disabled
- GDPR-compliant configuration

## 5. Development vs Production

- **Development**: Debug mode enabled for testing
- **Production**: Optimized tracking without debug logs

## 6. Verify Setup

1. Add your Measurement ID to the environment variables
2. Restart your development server
3. Check browser console for "Google Analytics initialized" message
4. Visit different pages and apply filters
5. Check Google Analytics Real-Time reports to see data flowing

## 7. Custom Events Available

You can track additional custom events using:

```javascript
import analyticsService from './services/analytics';

// Track custom events
analyticsService.trackEvent('custom_event_name', {
  parameter1: 'value1',
  parameter2: 'value2'
});

// Track specific user actions
analyticsService.trackTrainerView(trainerId, trainerName);
analyticsService.trackBookingAttempt(trainerId, serviceType);
analyticsService.trackFilterUse(filterType, filterValue);
```

## 8. Troubleshooting

- Ensure `REACT_APP_GA_MEASUREMENT_ID` is set correctly
- Check browser console for any error messages
- Verify the Measurement ID format (should start with 'G-')
- Make sure the Google Analytics property is configured for web tracking

## 9. Analytics Reports You'll See

Once configured, you'll have access to:
- **User behavior flow** through your trainer booking process
- **Popular trainers** and specializations
- **Geographic distribution** of users
- **Conversion rates** from viewing to booking
- **Filter usage patterns** to optimize UX
- **Mobile vs desktop** usage analytics 