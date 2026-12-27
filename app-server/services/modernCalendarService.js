// Modern Calendar Service using structured data and calendar URLs
// This creates calendar events that auto-detect in email clients

class ModernCalendarService {
  constructor() {
    this.supportedProviders = ['google', 'outlook', 'apple', 'yahoo'];
  }

  /**
   * Generate structured data for email auto-detection
   * This is what Gmail, Outlook, etc. use to automatically show "Add to Calendar" buttons
   */
  generateStructuredData(eventData) {
    const {
      sessionDate,
      timeSlot,
      trainerName,
      userName,
      trainerEmail,
      userEmail,
      serviceType,
      location,
      bookingId,
      zoomMeeting,
      recipientType // 'client', 'trainer', or 'host'
    } = eventData;

    // Parse session time
    const sessionDateTime = this.parseSessionDateTime(sessionDate, timeSlot);
    const endDateTime = new Date(sessionDateTime.getTime() + (60 * 60 * 1000)); // 1 hour duration

    // Generate title based on recipient
    let eventTitle;
    let eventDescription;
    
    if (recipientType === 'client') {
      eventTitle = `Fitness Session with ${trainerName}`;
      eventDescription = `Your personal training session with ${trainerName}`;
    } else if (recipientType === 'trainer') {
      eventTitle = `Training Session with ${userName}`;
      eventDescription = `Personal training session with your client ${userName}`;
    } else {
      eventTitle = `Fitness Session: ${trainerName} → ${userName}`;
      eventDescription = `System tracking for fitness session between ${trainerName} and ${userName}`;
    }

    // JSON-LD structured data (Gmail's required format)
    const jsonLD = {
      "@context": "http://schema.org",
      "@type": "Event",
      "name": eventTitle,
      "description": eventDescription,
      "startDate": sessionDateTime.toISOString(),
      "endDate": endDateTime.toISOString(),
      "eventStatus": "https://schema.org/EventScheduled",
      "eventAttendanceMode": zoomMeeting ? "https://schema.org/OnlineEventAttendanceMode" : "https://schema.org/OfflineEventAttendanceMode",
      "location": zoomMeeting ? {
        "@type": "VirtualLocation",
        "name": "Zoom Meeting",
        "url": recipientType === 'trainer' && zoomMeeting.startUrl ? zoomMeeting.startUrl : zoomMeeting.joinUrl,
        "description": `Meeting ID: ${zoomMeeting.meetingId}${zoomMeeting.meetingPassword ? `, Password: ${zoomMeeting.meetingPassword}` : ''}`
      } : {
        "@type": "Place",
        "name": location,
        "address": location
      },
      "organizer": {
        "@type": "Organization",
        "name": "Trainzy",
        "email": "trainzy.fit@gmail.com",
        "url": "https://trainzy.com"
      },
      "offers": {
        "@type": "Offer",
        "price": "1500",
        "priceCurrency": "INR",
        "availability": "https://schema.org/InStock"
      },
      "performer": {
        "@type": "Person",
        "name": trainerName,
        "email": trainerEmail
      }
    };

    // Add attendee based on recipient type
    if (recipientType === 'client') {
      jsonLD.attendee = [{
        "@type": "Person",
        "name": userName,
        "email": userEmail
      }];
    } else if (recipientType === 'trainer') {
      jsonLD.attendee = [{
        "@type": "Person", 
        "name": userName,
        "email": userEmail
      }];
    } else {
      jsonLD.attendee = [
        {
          "@type": "Person",
          "name": trainerName,
          "email": trainerEmail
        },
        {
          "@type": "Person",
          "name": userName,
          "email": userEmail
        }
      ];
    }

    // Additional properties for Zoom meetings
    if (zoomMeeting) {
      jsonLD.location.identifier = zoomMeeting.meetingId;
      if (zoomMeeting.meetingPassword) {
        jsonLD.location.accessCode = zoomMeeting.meetingPassword;
      }
    }

    return jsonLD;
  }

  /**
   * Generate calendar URLs for different providers
   * These create "Add to Calendar" buttons that work across platforms
   */
  generateCalendarUrls(eventData) {
    const {
      sessionDate,
      timeSlot,
      trainerName,
      userName,
      serviceType,
      location,
      bookingId,
      zoomMeeting,
      recipientType
    } = eventData;

    const sessionDateTime = this.parseSessionDateTime(sessionDate, timeSlot);
    const endDateTime = new Date(sessionDateTime.getTime() + (60 * 60 * 1000));

    // Generate title and description based on recipient
    let eventTitle, eventDescription;
    
    if (recipientType === 'client') {
      eventTitle = `Fitness Session with ${trainerName}`;
      eventDescription = `Your ${serviceType} session with ${trainerName}. Booking ID: ${bookingId}`;
    } else if (recipientType === 'trainer') {
      eventTitle = `Training Session with ${userName}`;
      eventDescription = `${serviceType} session with your client ${userName}. Booking ID: ${bookingId}`;
    } else {
      eventTitle = `Fitness Session: ${trainerName} → ${userName}`;
      eventDescription = `System tracking: ${serviceType} session. Booking ID: ${bookingId}`;
    }

    // Add Zoom details to description
    if (zoomMeeting) {
      eventDescription += `\n\nZoom Meeting Details:`;
      eventDescription += `\nMeeting ID: ${zoomMeeting.meetingId}`;
      if (zoomMeeting.meetingPassword) {
        eventDescription += `\nPassword: ${zoomMeeting.meetingPassword}`;
      }
      eventDescription += `\nJoin URL: ${zoomMeeting.joinUrl}`;
      
      if (recipientType === 'trainer' && zoomMeeting.startUrl) {
        eventDescription += `\nHost Start URL: ${zoomMeeting.startUrl}`;
      }
    }

    // Format dates for URLs
    const formatDateForUrl = (date) => {
      return date.toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';
    };

    const startDateFormatted = formatDateForUrl(sessionDateTime);
    const endDateFormatted = formatDateForUrl(endDateTime);

    return {
      google: this.generateGoogleCalendarUrl({
        title: eventTitle,
        description: eventDescription,
        location: zoomMeeting ? zoomMeeting.joinUrl : location,
        startDate: startDateFormatted,
        endDate: endDateFormatted
      }),
      
      outlook: this.generateOutlookCalendarUrl({
        title: eventTitle,
        description: eventDescription,
        location: zoomMeeting ? zoomMeeting.joinUrl : location,
        startDate: sessionDateTime.toISOString(),
        endDate: endDateTime.toISOString()
      }),
      
      yahoo: this.generateYahooCalendarUrl({
        title: eventTitle,
        description: eventDescription,
        location: zoomMeeting ? zoomMeeting.joinUrl : location,
        startDate: startDateFormatted,
        endDate: endDateFormatted
      }),
      
      apple: this.generateAppleCalendarUrl({
        title: eventTitle,
        description: eventDescription,
        location: zoomMeeting ? zoomMeeting.joinUrl : location,
        startDate: startDateFormatted,
        endDate: endDateFormatted
      })
    };
  }

  /**
   * Generate Google Calendar URL
   */
  generateGoogleCalendarUrl({ title, description, location, startDate, endDate }) {
    const params = new URLSearchParams({
      action: 'TEMPLATE',
      text: title,
      details: description,
      location: location,
      dates: `${startDate}/${endDate}`
    });

    return `https://calendar.google.com/calendar/render?${params.toString()}`;
  }

  /**
   * Generate Outlook Calendar URL
   */
  generateOutlookCalendarUrl({ title, description, location, startDate, endDate }) {
    const params = new URLSearchParams({
      path: '/calendar/action/compose',
      rru: 'addevent',
      subject: title,
      body: description,
      location: location,
      startdt: startDate,
      enddt: endDate
    });

    return `https://outlook.live.com/calendar/0/deeplink/compose?${params.toString()}`;
  }

  /**
   * Generate Yahoo Calendar URL
   */
  generateYahooCalendarUrl({ title, description, location, startDate, endDate }) {
    const params = new URLSearchParams({
      v: '60',
      title: title,
      desc: description,
      in_loc: location,
      st: startDate,
      et: endDate
    });

    return `https://calendar.yahoo.com/?${params.toString()}`;
  }

  /**
   * Generate Apple Calendar URL (uses data: URL for .ics)
   */
  generateAppleCalendarUrl({ title, description, location, startDate, endDate }) {
    // For Apple Calendar, we create a minimal ICS data URL
    const icsContent = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//Trainzy//Booking System//EN',
      'BEGIN:VEVENT',
      `DTSTART:${startDate}`,
      `DTEND:${endDate}`,
      `SUMMARY:${title}`,
      `DESCRIPTION:${description.replace(/\n/g, '\\n')}`,
      `LOCATION:${location}`,
      'END:VEVENT',
      'END:VCALENDAR'
    ].join('\r\n');

    return `data:text/calendar;charset=utf8,${encodeURIComponent(icsContent)}`;
  }

  /**
   * Generate email structured markup for auto-detection
   * This is embedded in the email HTML and helps email clients auto-detect events
   */
  generateEmailMarkup(eventData) {
    const jsonLD = this.generateStructuredData(eventData);
    const calendarUrls = this.generateCalendarUrls(eventData);

    return {
      // JSON-LD script tag for email
      jsonLDScript: `<script type="application/ld+json">${JSON.stringify(jsonLD, null, 2)}</script>`,
      
      // Calendar URLs for manual buttons
      calendarUrls,
      
      // Microdata markup for email body
      microdataMarkup: this.generateMicrodataMarkup(eventData)
    };
  }

  /**
   * Generate microdata markup (alternative to JSON-LD)
   */
  generateMicrodataMarkup(eventData) {
    const {
      sessionDate,
      timeSlot,
      trainerName,
      userName,
      serviceType,
      location,
      zoomMeeting,
      recipientType
    } = eventData;

    const sessionDateTime = this.parseSessionDateTime(sessionDate, timeSlot);
    const endDateTime = new Date(sessionDateTime.getTime() + (60 * 60 * 1000));

    let eventTitle;
    if (recipientType === 'client') {
      eventTitle = `Fitness Session with ${trainerName}`;
    } else if (recipientType === 'trainer') {
      eventTitle = `Training Session with ${userName}`;
    } else {
      eventTitle = `Fitness Session: ${trainerName} → ${userName}`;
    }

    return `
      <div itemscope itemtype="http://schema.org/Event" style="display: none;">
        <span itemprop="name">${eventTitle}</span>
        <span itemprop="description">${eventData.serviceType} session</span>
        <time itemprop="startDate" datetime="${sessionDateTime.toISOString()}">${sessionDateTime.toDateString()} ${eventData.timeSlot}</time>
        <time itemprop="endDate" datetime="${endDateTime.toISOString()}">${endDateTime.toISOString()}</time>
        <span itemprop="eventStatus" content="https://schema.org/EventScheduled">Scheduled</span>
        <span itemprop="eventAttendanceMode" content="${zoomMeeting ? 'https://schema.org/OnlineEventAttendanceMode' : 'https://schema.org/OfflineEventAttendanceMode'}">
          ${zoomMeeting ? 'Online' : 'In-person'}
        </span>
        <div itemprop="location" itemscope itemtype="http://schema.org/${zoomMeeting ? 'VirtualLocation' : 'Place'}">
          <span itemprop="name">${zoomMeeting ? 'Zoom Meeting' : location}</span>
          ${zoomMeeting ? `
            <span itemprop="url">${recipientType === 'trainer' && zoomMeeting.startUrl ? zoomMeeting.startUrl : zoomMeeting.joinUrl}</span>
            <span itemprop="description">Meeting ID: ${zoomMeeting.meetingId}${zoomMeeting.meetingPassword ? ', Password: ' + zoomMeeting.meetingPassword : ''}</span>
          ` : `<span itemprop="address">${location}</span>`}
        </div>
        <div itemprop="organizer" itemscope itemtype="http://schema.org/Organization">
          <span itemprop="name">Trainzy</span>
          <span itemprop="email">trainzy.fit@gmail.com</span>
          <span itemprop="url">https://trainzy.com</span>
        </div>
        <div itemprop="performer" itemscope itemtype="http://schema.org/Person">
          <span itemprop="name">${eventData.trainerName}</span>
          <span itemprop="email">${eventData.trainerEmail}</span>
        </div>
        <div itemprop="offers" itemscope itemtype="http://schema.org/Offer">
          <span itemprop="price">1500</span>
          <span itemprop="priceCurrency">INR</span>
          <span itemprop="availability" content="https://schema.org/InStock">Available</span>
        </div>
      </div>
    `;
  }

  /**
   * Parse session date and time into a proper Date object
   */
  parseSessionDateTime(sessionDate, timeSlot) {
    const sessionDateTime = new Date(sessionDate);
    const [time, period] = timeSlot.split(' ');
    const [hours, minutes] = time.split(':').map(Number);
    
    let hour24 = hours;
    if (period === 'PM' && hours !== 12) {
      hour24 += 12;
    } else if (period === 'AM' && hours === 12) {
      hour24 = 0;
    }
    
    sessionDateTime.setHours(hour24, minutes || 0, 0, 0);
    return sessionDateTime;
  }
}

export default new ModernCalendarService();
