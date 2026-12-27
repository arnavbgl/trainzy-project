// Calendar Service for managing calendar events for all parties
// This service could be extended to integrate with Google Calendar, Outlook, etc.

class CalendarService {
  constructor() {
    this.isConfigured = false; // For future Google Calendar API integration
  }

  /**
   * Generate calendar event data for all parties (host, trainer, client)
   * @param {Object} eventData - The session data
   * @returns {Object} - Calendar events for all parties
   */
  generateCalendarEvents(eventData) {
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
      zoomMeeting
    } = eventData;

    // Parse the session date and time slot
    const sessionDateTime = new Date(sessionDate);
    const [time, period] = timeSlot.split(' ');
    const [hours, minutes] = time.split(':').map(Number);
    
    // Convert to 24-hour format
    let hour24 = hours;
    if (period === 'PM' && hours !== 12) {
      hour24 += 12;
    } else if (period === 'AM' && hours === 12) {
      hour24 = 0;
    }
    
    // Set the start time in IST
    sessionDateTime.setHours(hour24, minutes || 0, 0, 0);
    
    // Set end time (1 hour duration)
    const endDateTime = new Date(sessionDateTime.getTime() + (60 * 60 * 1000));
    
    // Convert to UTC for calendar
    const startDateUTC = new Date(sessionDateTime.getTime() - (5.5 * 60 * 60 * 1000));
    const endDateUTC = new Date(endDateTime.getTime() - (5.5 * 60 * 60 * 1000));
    
    // Format dates for ICS
    const formatDateForICS = (date) => {
      return date.toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';
    };
    
    const startDateICS = formatDateForICS(startDateUTC);
    const endDateICS = formatDateForICS(endDateUTC);
    const createdDate = formatDateForICS(new Date());
    
    // Base event data
    const baseEventData = {
      startDateICS,
      endDateICS,
      createdDate,
      sessionDate: sessionDateTime,
      endDate: endDateTime,
      serviceType,
      location,
      bookingId,
      zoomMeeting
    };

    return {
      // Calendar event for the system host (trainzy.fit@gmail.com)
      hostEvent: this.generateHostCalendarEvent({
        ...baseEventData,
        trainerName,
        userName,
        trainerEmail,
        userEmail
      }),
      
      // Calendar event for the trainer
      trainerEvent: this.generateTrainerCalendarEvent({
        ...baseEventData,
        trainerName,
        userName,
        userEmail
      }),
      
      // Calendar event for the client
      clientEvent: this.generateClientCalendarEvent({
        ...baseEventData,
        trainerName,
        userName,
        trainerEmail
      })
    };
  }

  /**
   * Generate calendar event for the host (trainzy.fit@gmail.com)
   */
  generateHostCalendarEvent(data) {
    const { startDateICS, endDateICS, createdDate, trainerName, userName, userEmail, trainerEmail, serviceType, location, bookingId, zoomMeeting } = data;
    
    const title = `Fitness Session: ${trainerName} → ${userName}`;
    const description = this.generateDescription({
      type: 'host',
      trainerName,
      userName,
      userEmail,
      trainerEmail,
      serviceType,
      location,
      bookingId,
      zoomMeeting
    });

    return this.generateICSContent({
      startDateICS,
      endDateICS,
      createdDate,
      title,
      description,
      location: zoomMeeting ? zoomMeeting.joinUrl : location,
      organizer: 'trainzy.fit@gmail.com',
      attendees: [
        { name: trainerName, email: trainerEmail },
        { name: userName, email: userEmail }
      ],
      uid: `trainzy-host-${bookingId}@trainzy.com`
    });
  }

  /**
   * Generate calendar event for the trainer
   */
  generateTrainerCalendarEvent(data) {
    const { startDateICS, endDateICS, createdDate, trainerName, userName, userEmail, serviceType, location, bookingId, zoomMeeting } = data;
    
    const title = `Training Session with ${userName}`;
    const description = this.generateDescription({
      type: 'trainer',
      trainerName,
      userName,
      userEmail,
      serviceType,
      location,
      bookingId,
      zoomMeeting
    });

    return this.generateICSContent({
      startDateICS,
      endDateICS,
      createdDate,
      title,
      description,
      location: zoomMeeting ? zoomMeeting.startUrl : location,
      organizer: 'trainzy.fit@gmail.com',
      attendees: [
        { name: userName, email: userEmail }
      ],
      uid: `trainzy-trainer-${bookingId}@trainzy.com`
    });
  }

  /**
   * Generate calendar event for the client
   */
  generateClientCalendarEvent(data) {
    const { startDateICS, endDateICS, createdDate, trainerName, userName, trainerEmail, serviceType, location, bookingId, zoomMeeting } = data;
    
    const title = `Fitness Session with ${trainerName}`;
    const description = this.generateDescription({
      type: 'client',
      trainerName,
      userName,
      trainerEmail,
      serviceType,
      location,
      bookingId,
      zoomMeeting
    });

    return this.generateICSContent({
      startDateICS,
      endDateICS,
      createdDate,
      title,
      description,
      location: zoomMeeting ? zoomMeeting.joinUrl : location,
      organizer: 'trainzy.fit@gmail.com',
      attendees: [
        { name: trainerName, email: trainerEmail }
      ],
      uid: `trainzy-client-${bookingId}@trainzy.com`
    });
  }

  /**
   * Generate description based on the recipient type
   */
  generateDescription({ type, trainerName, userName, userEmail, trainerEmail, serviceType, location, bookingId, zoomMeeting }) {
    let description = `Fitness Training Session\\n\\n`;
    
    if (type === 'host') {
      description += `Host: Trainzy Platform\\n`;
      description += `Trainer: ${trainerName} (${trainerEmail})\\n`;
      description += `Client: ${userName} (${userEmail})\\n`;
    } else if (type === 'trainer') {
      description += `You are hosting this session\\n`;
      description += `Client: ${userName}\\n`;
      description += `Client Email: ${userEmail}\\n`;
    } else if (type === 'client') {
      description += `Your trainer: ${trainerName}\\n`;
      description += `Trainer Email: ${trainerEmail}\\n`;
    }
    
    description += `Service: ${serviceType}\\n`;
    description += `Location: ${location}\\n`;
    
    if (zoomMeeting) {
      description += `\\nZoom Meeting Details:\\n`;
      description += `Meeting ID: ${zoomMeeting.meetingId}\\n`;
      if (zoomMeeting.meetingPassword) {
        description += `Password: ${zoomMeeting.meetingPassword}\\n`;
      }
      
      if (type === 'trainer') {
        description += `Host Start URL: ${zoomMeeting.startUrl}\\n`;
        description += `Join URL: ${zoomMeeting.joinUrl}\\n`;
      } else {
        description += `Join URL: ${zoomMeeting.joinUrl}\\n`;
      }
    }
    
    description += `\\nBooking ID: ${bookingId}\\n\\n`;
    description += `Booked via Trainzy - Your Fitness Partner`;
    
    return description;
  }

  /**
   * Generate ICS content
   */
  generateICSContent({ startDateICS, endDateICS, createdDate, title, description, location, organizer, attendees, uid }) {
    const icsContent = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//Trainzy//Booking System//EN',
      'CALSCALE:GREGORIAN',
      'METHOD:REQUEST',
      'BEGIN:VEVENT',
      `UID:${uid}`,
      `DTSTART:${startDateICS}`,
      `DTEND:${endDateICS}`,
      `DTSTAMP:${createdDate}`,
      `CREATED:${createdDate}`,
      `LAST-MODIFIED:${createdDate}`,
      `SUMMARY:${title}`,
      `DESCRIPTION:${description}`,
      `LOCATION:${location}`,
      `ORGANIZER;CN=Trainzy:mailto:${organizer}`,
    ];

    // Add attendees
    attendees.forEach(attendee => {
      icsContent.push(`ATTENDEE;CN=${attendee.name};ROLE=REQ-PARTICIPANT;PARTSTAT=ACCEPTED;RSVP=TRUE:mailto:${attendee.email}`);
    });

    icsContent.push(
      'STATUS:CONFIRMED',
      'TRANSP:OPAQUE',
      'SEQUENCE:0',
      'BEGIN:VALARM',
      'TRIGGER:-PT10M',
      'ACTION:DISPLAY',
      'DESCRIPTION:Fitness session reminder - 10 minutes',
      'END:VALARM',
      'BEGIN:VALARM',
      'TRIGGER:-PT1H',
      'ACTION:DISPLAY',
      'DESCRIPTION:Fitness session reminder - 1 hour',
      'END:VALARM',
      'END:VEVENT',
      'END:VCALENDAR'
    );
    
    return icsContent.join('\r\n');
  }
}

export default new CalendarService();
