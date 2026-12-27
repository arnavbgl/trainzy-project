import React from 'react';
import { Helmet } from 'react-helmet-async';

const SEO = ({ 
  title, 
  description, 
  keywords,
  image,
  url,
  type = 'website',
  author,
  publishedTime,
  modifiedTime,
  structuredData,
  location,
  specialization,
  trainerName
}) => {
  // Enhanced default values with location-aware SEO
  const getLocationAwareDefaults = () => {
    let baseTitle = 'Find Personal Trainers Near Me | Yoga Instructors & Fitness Coaches';
    let baseDescription = 'Connect with certified fitness professionals near you. Find personal trainers, yoga instructors, and fitness coaches in your area.';
    let baseKeywords = 'personal trainer near me, yoga trainer near me, fitness trainer near me, gym trainer near me, online personal trainer, yoga instructor near me, fitness coach near me';

    // Add location-specific content
    if (location) {
      baseTitle = `Personal Trainers in ${location} | Yoga Instructors & Fitness Coaches Near You`;
      baseDescription = `Find certified personal trainers, yoga instructors, and fitness coaches in ${location}. Book local training sessions with verified professionals near you.`;
      baseKeywords += `, personal trainer ${location}, yoga instructor ${location}, fitness coach ${location}, gym trainer ${location}`;
    }

    // Add specialization-specific content
    if (specialization) {
      const specMap = {
        'yoga': 'Yoga Instructors & Teachers',
        'weight training': 'Weight Training Coaches & Personal Trainers',
        'crossfit': 'CrossFit Trainers & Coaches',
        'pilates': 'Pilates Instructors & Teachers',
        'cardio': 'Cardio Trainers & Fitness Coaches',
        'nutrition': 'Nutrition Coaches & Dietitians',
        'bodybuilding': 'Bodybuilding Coaches & Trainers',
        'dance': 'Dance Fitness Instructors'
      };
      
      const specTitle = specMap[specialization] || `${specialization} Trainers`;
      baseTitle = location 
        ? `${specTitle} in ${location} | Find ${specialization} Near Me`
        : `${specTitle} Near Me | Find ${specialization} Instructors`;
      
      baseDescription = location
        ? `Find certified ${specialization} trainers and instructors in ${location}. Book ${specialization} sessions with verified professionals near you.`
        : `Find certified ${specialization} trainers and instructors near you. Book ${specialization} sessions with verified professionals in your area.`;
      
      baseKeywords += `, ${specialization} trainer near me, ${specialization} instructor near me`;
      if (location) {
        baseKeywords += `, ${specialization} trainer ${location}, ${specialization} instructor ${location}`;
      }
    }

    // Add trainer-specific content
    if (trainerName) {
      baseTitle = location 
        ? `${trainerName} - ${specialization || 'Personal Trainer'} in ${location}`
        : `${trainerName} - ${specialization || 'Personal Trainer'} Near You`;
      
      baseDescription = `Book sessions with ${trainerName}, a certified ${specialization || 'personal trainer'}${location ? ` in ${location}` : ' near you'}. Professional fitness coaching with personalized training programs.`;
    }

    return { baseTitle, baseDescription, baseKeywords };
  };

  const { baseTitle, baseDescription, baseKeywords } = getLocationAwareDefaults();
  
  const defaultTitle = baseTitle;
  const defaultDescription = baseDescription;
  const defaultKeywords = baseKeywords;
  const defaultImage = `${window.location.origin}/og-image.png`;
  const defaultUrl = window.location.href;

  const seoTitle = title ? `${title} | Trainzy` : `${defaultTitle} | Trainzy`;
  const seoDescription = description || defaultDescription;
  const seoKeywords = keywords || defaultKeywords;
  const seoImage = image || defaultImage;
  const seoUrl = url || defaultUrl;

  return (
    <Helmet>
      {/* Basic Meta Tags */}
      <title>{seoTitle}</title>
      <meta name="description" content={seoDescription} />
      <meta name="keywords" content={seoKeywords} />
      <meta name="author" content={author || 'Trainzy'} />
      <link rel="canonical" href={seoUrl} />

      {/* Location-specific meta tags */}
      {location && (
        <>
          <meta name="geo.region" content="IN" />
          <meta name="geo.country" content="India" />
          <meta name="geo.placename" content={location} />
          <meta name="ICBM" content="" />
          <meta name="DC.title" content={seoTitle} />
        </>
      )}

      {/* Enhanced Open Graph Meta Tags */}
      <meta property="og:title" content={seoTitle} />
      <meta property="og:description" content={seoDescription} />
      <meta property="og:image" content={seoImage} />
      <meta property="og:url" content={seoUrl} />
      <meta property="og:type" content={type} />
      <meta property="og:site_name" content="Trainzy" />
      <meta property="og:locale" content="en_US" />
      {location && <meta property="og:locality" content={location} />}
      {publishedTime && <meta property="article:published_time" content={publishedTime} />}
      {modifiedTime && <meta property="article:modified_time" content={modifiedTime} />}

      {/* Enhanced Twitter Card Meta Tags */}
      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:title" content={seoTitle} />
      <meta name="twitter:description" content={seoDescription} />
      <meta name="twitter:image" content={seoImage} />
      <meta name="twitter:site" content="@trainzy" />
      <meta name="twitter:creator" content="@trainzy" />

      {/* Additional SEO Meta Tags */}
      <meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1" />
      <meta name="googlebot" content="index, follow" />
      <meta name="viewport" content="width=device-width, initial-scale=1.0" />
      <meta httpEquiv="Content-Language" content="en" />
      <meta name="format-detection" content="telephone=yes" />
      <meta name="mobile-web-app-capable" content="yes" />
      <meta name="apple-mobile-web-app-capable" content="yes" />
      <meta name="apple-mobile-web-app-status-bar-style" content="default" />
      
      {/* Favicon for dynamic pages */}
      <link rel="icon" type="image/x-icon" href="/favicon.ico" />
      <link rel="shortcut icon" href="/favicon.ico" />
      <link rel="apple-touch-icon" sizes="180x180" href="/favicon.ico" />

      {/* Local Business specific meta tags */}
      {location && (
        <>
          <meta property="business:contact_data:locality" content={location} />
          <meta property="business:contact_data:country_name" content="India" />
        </>
      )}

      {/* Enhanced Structured Data */}
      {structuredData && (
        <script type="application/ld+json">
          {JSON.stringify(structuredData)}
        </script>
      )}

      {/* Additional Local Business Structured Data */}
      {location && !trainerName && (
        <script type="application/ld+json">
          {JSON.stringify({
            "@context": "https://schema.org",
            "@type": "LocalBusiness",
            "name": `Trainzy - ${location}`,
            "description": seoDescription,
            "url": seoUrl,
            "address": {
              "@type": "PostalAddress",
              "addressLocality": location,
              "addressCountry": "India"
            },
            "serviceArea": {
              "@type": "GeoCircle",
              "geoMidpoint": {
                "@type": "GeoCoordinates",
                "addressLocality": location
              },
              "geoRadius": "50000"
            },
            "hasOfferCatalog": {
              "@type": "OfferCatalog",
              "name": "Fitness Training Services",
              "itemListElement": [
                {
                  "@type": "Offer",
                  "itemOffered": {
                    "@type": "Service",
                    "name": "Personal Training",
                    "areaServed": location
                  }
                },
                {
                  "@type": "Offer", 
                  "itemOffered": {
                    "@type": "Service",
                    "name": "Yoga Classes",
                    "areaServed": location
                  }
                }
              ]
            }
          })}
        </script>
      )}

      {/* FAQ Structured Data for common questions */}
      {!trainerName && (
        <script type="application/ld+json">
          {JSON.stringify({
            "@context": "https://schema.org",
            "@type": "FAQPage",
            "mainEntity": [
              {
                "@type": "Question",
                "name": "How do I find a personal trainer near me?",
                "acceptedAnswer": {
                  "@type": "Answer",
                  "text": "Use Trainzy to find certified personal trainers in your area. Browse profiles, read reviews, and book sessions with verified fitness professionals near you."
                }
              },
              {
                "@type": "Question",
                "name": "What types of trainers are available?",
                "acceptedAnswer": {
                  "@type": "Answer",
                  "text": "We have personal trainers, yoga instructors, fitness coaches, weight training specialists, CrossFit trainers, nutrition coaches, and more."
                }
              },
              {
                "@type": "Question",
                "name": "Can I book online training sessions?",
                "acceptedAnswer": {
                  "@type": "Answer",
                  "text": "Yes! Many of our trainers offer online sessions, allowing you to workout from home with professional guidance."
                }
              }
            ]
          })}
        </script>
      )}
    </Helmet>
  );
};

export default SEO;
