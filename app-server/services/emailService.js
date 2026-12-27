import nodemailer from 'nodemailer';
import modernCalendarService from './modernCalendarService.js';

// Helper function to generate ICS calendar file content
function generateCalendarInvite(eventData) {
  // Parse the session date and time slot
  const sessionDate = new Date(eventData.sessionDate);
  
  // Parse time slot (e.g., "10:00 AM", "2:30 PM")
  const timeSlot = eventData.timeSlot || '10:00 AM';
  const [time, period] = timeSlot.split(' ');
  const [hours, minutes] = time.split(':').map(Number);
  
  // Convert to 24-hour format
  let hour24 = hours;
  if (period === 'PM' && hours !== 12) {
    hour24 += 12;
  } else if (period === 'AM' && hours === 12) {
    hour24 = 0;
  }
  
  // Create date in IST timezone (UTC+5:30)
  // Since the date comes from user input in IST, we need to handle it properly
  const startDate = new Date(sessionDate);
  startDate.setHours(hour24, minutes || 0, 0, 0);
  
  // Convert IST to UTC for calendar invitation
  // IST is UTC+5:30, so we subtract 5.5 hours to get UTC
  const startDateUTC = new Date(startDate.getTime() - (5.5 * 60 * 60 * 1000));
  
  // Set end time (1 hour duration)
  const endDateUTC = new Date(startDateUTC.getTime() + (60 * 60 * 1000));
  
  // Format dates for ICS (YYYYMMDDTHHMMSSZ format in UTC)
  const formatDateForICS = (date) => {
    return date.toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';
  };
  
  const startDateICS = formatDateForICS(startDateUTC);
  const endDateICS = formatDateForICS(endDateUTC);
  const createdDate = formatDateForICS(new Date());
  
  // Generate unique UID for the event
  const uid = `trainzy-${eventData.bookingId}@trainzy.fit`;
  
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
    `SUMMARY:Fitness Session - ${eventData.trainerName} & ${eventData.userName}`,
    `DESCRIPTION:Fitness Training Session\\n\\n` +
    `Service: ${eventData.serviceType}\\n` +
    `Trainer: ${eventData.trainerName}\\n` +
    `Client: ${eventData.userName}\\n` +
    `Location: ${eventData.location}\\n` +
    (eventData.zoomMeeting ? 
      `Meeting ID: ${eventData.zoomMeeting.meetingId}\\n` +
      `Join URL: ${eventData.zoomMeeting.joinUrl}\\n` +
      (eventData.zoomMeeting.meetingPassword ? `Password: ${eventData.zoomMeeting.meetingPassword}\\n` : '')
    : '') +
    `Booking ID: ${eventData.bookingId}\\n\\n` +
    `Booked via Trainzy - Your Fitness Partner`,
    `LOCATION:${eventData.zoomMeeting ? eventData.zoomMeeting.joinUrl : eventData.location}`,
    `ORGANIZER;CN=Trainzy:mailto:trainzy.fit@gmail.com`,
    `ATTENDEE;CN=${eventData.userName};ROLE=REQ-PARTICIPANT;PARTSTAT=ACCEPTED;RSVP=TRUE:mailto:${eventData.userEmail}`,
    `ATTENDEE;CN=${eventData.trainerName};ROLE=REQ-PARTICIPANT;PARTSTAT=ACCEPTED;RSVP=TRUE:mailto:${eventData.trainerEmail}`,
    'STATUS:CONFIRMED',
    'TRANSP:OPAQUE',
    'SEQUENCE:0',
    'BEGIN:VALARM',
    'TRIGGER:-PT15M',
    'ACTION:DISPLAY',
    'DESCRIPTION:Fitness session reminder - 15 minutes',
    'END:VALARM',
    'BEGIN:VALARM',
    'TRIGGER:-PT1H',
    'ACTION:DISPLAY', 
    'DESCRIPTION:Fitness session reminder - 1 hour',
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR'
  ].join('\r\n');
  
  return icsContent;
}

class EmailService {
  constructor() {
    this.transporter = null;
    this.initializeTransporter();
  }

  initializeTransporter() {
    // Configure email service based on environment variables
    if (process.env.EMAIL_SERVICE === 'gmail') {
      this.transporter = nodemailer.createTransport({
        service: 'gmail',
        auth: {
          user: process.env.EMAIL_USER,
          pass: process.env.EMAIL_PASS // Use App Password for Gmail
        }
      });
    } else if (process.env.SMTP_HOST) {
      // Generic SMTP configuration
      this.transporter = nodemailer.createTransport({
        host: process.env.SMTP_HOST,
        port: process.env.SMTP_PORT || 587,
        secure: process.env.SMTP_SECURE === 'true',
        auth: {
          user: process.env.SMTP_USER,
          pass: process.env.SMTP_PASS
        }
      });
    } else {
      // Fallback for development - use Ethereal Email (test email service)
      this.initializeEthereal();
    }
  }

  async initializeEthereal() {
    try {
      const testAccount = await nodemailer.createTestAccount();
      this.transporter = nodemailer.createTransport({
        host: 'smtp.ethereal.email',
        port: 587,
        secure: false,
        auth: {
          user: testAccount.user,
          pass: testAccount.pass
        }
      });
      console.log('📧 Email service initialized with Ethereal (test mode)');
      console.log('📧 Test account:', testAccount.user);
    } catch (error) {
      console.error('Failed to create Ethereal test account:', error);
    }
  }

  // Generate HTML email template
  generateEmailTemplate(type, data) {
    const baseStyle = `
      <style>
        body { font-family: 'Arial', sans-serif; line-height: 1.6; margin: 0; padding: 0; background-color: #f4f4f4; }
        .container { max-width: 600px; margin: 0 auto; background-color: #ffffff; padding: 0; }
        .header { background: linear-gradient(135deg, #10b981, #059669); color: white; padding: 30px; text-align: center; }
        .header h1 { margin: 0; font-size: 28px; font-weight: bold; }
        .header p { margin: 10px 0 0 0; opacity: 0.9; }
        .content { padding: 30px; }
        .booking-card { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 12px; padding: 25px; margin: 20px 0; }
        .detail-row { display: flex; justify-content: space-between; padding: 8px 0; border-bottom: 1px solid #e2e8f0; }
        .detail-row:last-child { border-bottom: none; }
        .detail-label { font-weight: 600; color: #374151; }
        .detail-value { color: #1f2937; }
        .highlight { background: #10b981; color: white; padding: 15px; border-radius: 8px; margin: 20px 0; text-align: center; }
        .footer { background: #1f2937; color: white; padding: 20px; text-align: center; font-size: 14px; }
        .button { background: #10b981; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; display: inline-block; margin: 10px 0; }
        .warning { background: #fef3c7; border: 1px solid #f59e0b; border-radius: 8px; padding: 15px; margin: 15px 0; }
        .warning-icon { color: #f59e0b; margin-right: 8px; }
      </style>
    `;

    if (type === 'user_booking_confirmation') {
      return `
        <!DOCTYPE html>
        <html>
        <head>
          <meta charset="utf-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <title>Booking Confirmed - Trainzy</title>
          ${baseStyle}
        </head>
        <body>
          ${data.calendarMarkup?.jsonLDScript || ''}
          ${data.calendarMarkup?.microdataMarkup || ''}
          <div class="container">
            <div class="header">
              <h1>🎉 Booking Confirmed!</h1>
              <p>Your fitness session has been successfully booked</p>
            </div>
            
            <div class="content">
              <p>Hi <strong>${data.userName}</strong>,</p>
              
              <p>Great news! Your booking with <strong>${data.trainerName}</strong> has been confirmed. Get ready for an amazing workout session!</p>
              
              <div class="booking-card">
                <h3 style="margin-top: 0; color: #10b981;">📋 Session Details</h3>
                
                <div class="detail-row">
                  <span class="detail-label">🏋️ Trainer:</span>
                  <span class="detail-value">${data.trainerName}</span>
                </div>
                
                <div class="detail-row">
                  <span class="detail-label">📅 Date:</span>
                  <span class="detail-value">${data.sessionDate}</span>
                </div>
                
                <div class="detail-row">
                  <span class="detail-label">⏰ Time:</span>
                  <span class="detail-value">${data.timeSlot}</span>
                </div>
                
                <div class="detail-row">
                  <span class="detail-label">🎯 Service:</span>
                  <span class="detail-value">${data.serviceType}</span>
                </div>
                
                <div class="detail-row">
                  <span class="detail-label">📍 Location:</span>
                  <span class="detail-value">${data.location}</span>
                </div>
                
                ${data.isOnlineSession && data.zoomMeeting ? `
                  <div class="detail-row">
                    <span class="detail-label">💻 Zoom Meeting ID:</span>
                    <span class="detail-value">${data.zoomMeeting.meetingId}</span>
                  </div>
                  
                  <div class="detail-row">
                    <span class="detail-label">🔑 Meeting Password:</span>
                    <span class="detail-value">${data.zoomMeeting.meetingPassword || 'No password required'}</span>
                  </div>
                ` : ''}
                
                <div class="detail-row">
                  <span class="detail-label">💰 Amount Paid:</span>
                  <span class="detail-value">₹${data.totalAmount}</span>
                </div>
                
                <div class="detail-row">
                  <span class="detail-label">🆔 Booking ID:</span>
                  <span class="detail-value">${data.bookingId}</span>
                </div>
              </div>

              ${data.isOnlineSession && data.zoomMeeting ? `
                <div class="highlight">
                  <h3 style="margin: 0;">💻 Online Session - Zoom Details</h3>
                  <p style="margin: 10px 0 0 0;">
                    <strong>Join Your Session:</strong><br>
                    <a href="${data.zoomMeeting.joinUrl}" class="button" style="color: white; text-decoration: none;">
                      🎥 Join Zoom Meeting
                    </a>
                  </p>
                  <p style="margin: 10px 0 0 0; font-size: 14px;">
                    <strong>Meeting ID:</strong> ${data.zoomMeeting.meetingId}<br>
                    ${data.zoomMeeting.meetingPassword ? `<strong>Password:</strong> ${data.zoomMeeting.meetingPassword}<br>` : ''}
                    <strong>⏰ Important:</strong> You can only join during your scheduled session time (${data.timeSlot}).
                  </p>
                </div>
              ` : ''}

              <div class="highlight">
                <h3 style="margin: 0;">📅 Add to Your Calendar</h3>
                <p style="margin: 10px 0;">Click any button below to add this session to your calendar:</p>
                <div style="margin: 15px 0; text-align: center;">
                  <a href="${data.calendarMarkup?.calendarUrls?.google || '#'}" class="button" style="margin: 5px; display: inline-block; background: #4285f4; color: white; text-decoration: none; padding: 10px 15px; border-radius: 5px;">
                    📅 Google Calendar
                  </a>
                  <a href="${data.calendarMarkup?.calendarUrls?.outlook || '#'}" class="button" style="margin: 5px; display: inline-block; background: #0078d4; color: white; text-decoration: none; padding: 10px 15px; border-radius: 5px;">
                    📅 Outlook
                  </a>
                  <a href="${data.calendarMarkup?.calendarUrls?.apple || '#'}" class="button" style="margin: 5px; display: inline-block; background: #007aff; color: white; text-decoration: none; padding: 10px 15px; border-radius: 5px;">
                    📅 Apple Calendar
                  </a>
                  <a href="${data.calendarMarkup?.calendarUrls?.yahoo || '#'}" class="button" style="margin: 5px; display: inline-block; background: #7b0099; color: white; text-decoration: none; padding: 10px 15px; border-radius: 5px;">
                    📅 Yahoo Calendar
                  </a>
                </div>
                <p style="margin: 10px 0 0 0; font-size: 12px; color: #666;">
                  💡 <strong>Smart Detection:</strong> If you use Gmail or Outlook, this event may automatically appear in your calendar!
                </p>
              </div>

              ${data.location.includes('Gym') && !data.isOnlineSession ? `
                <div class="warning">
                  <span class="warning-icon">⚠️</span>
                  <strong>Important:</strong> Please ensure you have a valid gym membership or trial access for entry. Trainzy is not responsible for gym access.
                </div>
              ` : ''}

              <div class="highlight">
                <h3 style="margin: 0;">🔥 Get Ready to Transform!</h3>
                <p style="margin: 10px 0 0 0;">Your trainer will contact you soon with any additional instructions.</p>
              </div>

              <div class="highlight">
                <h3 style="margin: 0;">📅 Calendar Invite Attached!</h3>
                <p style="margin: 10px 0 0 0;">We've attached a calendar file (.ics) to this email. Click to add this session directly to your calendar app!</p>
              </div>

              <p><strong>What's Next?</strong></p>
              ${data.isOnlineSession ? `
                <ul>
                  <li>📅 Add the session to your calendar (attachment included)</li>
                  <li>💻 Test your Zoom setup before the session</li>
                  <li>🎽 Prepare your workout gear and space</li>
                  <li>💧 Stay hydrated and get good rest</li>
                  <li>⏰ Join the Zoom meeting at exactly ${data.timeSlot}</li>
                  <li>📶 Ensure stable internet connection</li>
                  <li>🎥 Check your camera and microphone</li>
                </ul>
              ` : `
                <ul>
                  <li>📅 Add the session to your calendar (attachment included)</li>
                  <li>📞 Check your phone for trainer contact</li>
                  <li>🎽 Prepare your workout gear</li>
                  <li>💧 Stay hydrated and get good rest</li>
                  <li>⏰ Arrive 5-10 minutes early</li>
                </ul>
              `}

              <p>If you have any questions, feel free to reach out to us or chat with your trainer through the Trainzy app.</p>
              
              <p>Best regards,<br><strong>The Trainzy Team</strong></p>
            </div>
            
            <div class="footer">
              <p>© 2024 Trainzy. Your fitness journey starts here! 💪</p>
              <p>Questions? Reply to this email or contact us at trainzy.fit@gmail.com</p>
            </div>
          </div>
        </body>
        </html>
      `;
    }

    if (type === 'trainer_booking_notification') {
      return `
        <!DOCTYPE html>
        <html>
        <head>
          <meta charset="utf-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <title>New Booking - Trainzy</title>
          ${baseStyle}
        </head>
        <body>
          ${data.calendarMarkup?.jsonLDScript || ''}
          ${data.calendarMarkup?.microdataMarkup || ''}
          <div class="container">
            <div class="header">
              <h1>🎯 New Booking Alert!</h1>
              <p>You have a new client session scheduled</p>
            </div>
            
            <div class="content">
              <p>Hi <strong>${data.trainerName}</strong>,</p>
              
              <p>Exciting news! You have a new booking from <strong>${data.userName}</strong>. Time to help another person achieve their fitness goals!</p>
              
              <div class="booking-card">
                <h3 style="margin-top: 0; color: #10b981;">📋 Session Details</h3>
                
                <div class="detail-row">
                  <span class="detail-label">👤 Client:</span>
                  <span class="detail-value">${data.userName}</span>
                </div>
                
                <div class="detail-row">
                  <span class="detail-label">📞 Phone:</span>
                  <span class="detail-value">${data.userPhone || 'Not provided'}</span>
                </div>
                
                <div class="detail-row">
                  <span class="detail-label">📅 Date:</span>
                  <span class="detail-value">${data.sessionDate}</span>
                </div>
                
                <div class="detail-row">
                  <span class="detail-label">⏰ Time:</span>
                  <span class="detail-value">${data.timeSlot}</span>
                </div>
                
                <div class="detail-row">
                  <span class="detail-label">🎯 Service:</span>
                  <span class="detail-value">${data.serviceType}</span>
                </div>
                
                <div class="detail-row">
                  <span class="detail-label">📍 Location:</span>
                  <span class="detail-value">${data.location}</span>
                </div>
                
                ${data.isOnlineSession && data.zoomMeeting ? `
                  <div class="detail-row">
                    <span class="detail-label">💻 Zoom Meeting ID:</span>
                    <span class="detail-value">${data.zoomMeeting.meetingId}</span>
                  </div>
                  
                  <div class="detail-row">
                    <span class="detail-label">🔑 Meeting Password:</span>
                    <span class="detail-value">${data.zoomMeeting.meetingPassword || 'No password required'}</span>
                  </div>
                ` : ''}
                
                <div class="detail-row">
                  <span class="detail-label">💰 Session Fee:</span>
                  <span class="detail-value">₹${data.sessionFee}</span>
                </div>
                
                <div class="detail-row">
                  <span class="detail-label">🆔 Booking ID:</span>
                  <span class="detail-value">${data.bookingId}</span>
                </div>
              </div>

              ${data.isOnlineSession && data.zoomMeeting ? `
                <div class="highlight">
                  <h3 style="margin: 0;">💻 You're the Meeting Host!</h3>
                  <p style="margin: 10px 0 0 0;">
                    <strong>Start Meeting (Recommended):</strong><br>
                    <a href="${data.zoomMeeting.startUrl}" class="button" style="color: white; text-decoration: none;">
                      🎬 Start as Host
                    </a>
                  </p>
                  <p style="margin: 10px 0 0 0;">
                    <strong>Or Join Normally:</strong><br>
                    <a href="${data.zoomMeeting.joinUrl}" style="color: #10b981; text-decoration: none;">
                      🎥 Join Meeting
                    </a>
                  </p>
                  <p style="margin: 10px 0 0 0; font-size: 14px;">
                    <strong>Meeting ID:</strong> ${data.zoomMeeting.meetingId}<br>
                    ${data.zoomMeeting.meetingPassword ? `<strong>Password:</strong> ${data.zoomMeeting.meetingPassword}<br>` : ''}
                    <strong>⭐ As the host, you have full control over the meeting.</strong><br>
                    <strong>⏰ Meeting is scheduled for exactly ${data.timeSlot} on ${data.sessionDate}.</strong>
                  </p>
                </div>
              ` : ''}

              <div class="highlight">
                <h3 style="margin: 0;">📅 Add to Your Calendar</h3>
                <p style="margin: 10px 0;">Add this session to your calendar - you'll get automatic reminders:</p>
                <div style="margin: 15px 0; text-align: center;">
                  <a href="${data.calendarMarkup?.calendarUrls?.google || '#'}" class="button" style="margin: 5px; display: inline-block; background: #4285f4; color: white; text-decoration: none; padding: 10px 15px; border-radius: 5px;">
                    📅 Google Calendar
                  </a>
                  <a href="${data.calendarMarkup?.calendarUrls?.outlook || '#'}" class="button" style="margin: 5px; display: inline-block; background: #0078d4; color: white; text-decoration: none; padding: 10px 15px; border-radius: 5px;">
                    📅 Outlook
                  </a>
                  <a href="${data.calendarMarkup?.calendarUrls?.apple || '#'}" class="button" style="margin: 5px; display: inline-block; background: #007aff; color: white; text-decoration: none; padding: 10px 15px; border-radius: 5px;">
                    📅 Apple Calendar
                  </a>
                  <a href="${data.calendarMarkup?.calendarUrls?.yahoo || '#'}" class="button" style="margin: 5px; display: inline-block; background: #7b0099; color: white; text-decoration: none; padding: 10px 15px; border-radius: 5px;">
                    📅 Yahoo Calendar
                  </a>
                </div>
                <p style="margin: 10px 0 0 0; font-size: 12px; color: #666;">
                  💡 <strong>Auto-Detection:</strong> This session should automatically appear in your Gmail or Outlook calendar!
                </p>
              </div>

              <div class="highlight">
                <h3 style="margin: 0;">💪 Ready to Inspire!</h3>
                <p style="margin: 10px 0 0 0;">Your client is excited to start their fitness journey with you.</p>
              </div>

              <div class="highlight">
                <h3 style="margin: 0;">📅 Calendar Invite Attached!</h3>
                <p style="margin: 10px 0 0 0;">We've attached a calendar file (.ics) to this email. Click to add this session directly to your calendar!</p>
              </div>

              <p><strong>Action Items:</strong></p>
              ${data.isOnlineSession ? `
                <ul>
                  <li>📅 Add the session to your calendar (attachment included)</li>
                  <li>📞 Contact your client to confirm session details</li>
                  <li>📋 Prepare workout plan based on their goals</li>
                  <li>💻 Test your Zoom setup before the session</li>
                  <li>🎬 <strong>Start the meeting at exactly ${data.timeSlot} using "Start as Host" button</strong></li>
                  <li>⭐ Use host controls to manage the session (mute/unmute, screen share, etc.)</li>
                  <li>📶 Ensure stable internet connection</li>
                  <li>💡 Prepare good lighting and clear background</li>
                  <li>🎧 Test your audio and video equipment</li>
                </ul>
              ` : `
                <ul>
                  <li>📅 Add the session to your calendar (attachment included)</li>
                  <li>📞 Contact your client to confirm session details</li>
                  <li>📋 Prepare workout plan based on their goals</li>
                  <li>⏰ Arrive 5-10 minutes early at the location</li>
                  <li>🎒 Bring any necessary equipment</li>
                </ul>
              `}

              <p><strong>Trainer Tips:</strong></p>
              <ul>
                <li>🩺 Ask about any injuries or health conditions</li>
                <li>🎯 Set clear expectations for the session</li>
                <li>✅ Focus on proper form and safety</li>
                <li>💪 Encourage and motivate throughout</li>
              </ul>

              <p>You can view all your bookings and manage your schedule through the Trainzy trainer portal.</p>
              
              <p>Best regards,<br><strong>The Trainzy Team</strong></p>
            </div>
            
            <div class="footer">
              <p>© 2024 Trainzy. Empowering trainers, transforming lives! 🚀</p>
              <p>Questions? Reply to this email or contact us at trainzy.fit@gmail.com</p>
            </div>
          </div>
        </body>
        </html>
      `;
    }

    if (type === 'host_booking_notification') {
      return `
        <!DOCTYPE html>
        <html>
        <head>
          <meta charset="utf-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <title>Session Scheduled - Trainzy</title>
          ${baseStyle}
        </head>
        <body>
          ${data.calendarMarkup?.jsonLDScript || ''}
          ${data.calendarMarkup?.microdataMarkup || ''}
          <div class="container">
            <div class="header">
              <h1>📋 Session Scheduled</h1>
              <p>New fitness session added to your calendar</p>
            </div>
            
            <div class="content">
              <p>Hi Trainzy Team,</p>
              
              <p>A new fitness session has been scheduled and added to your calendar for tracking and coordination.</p>
              
              <div class="booking-card">
                <h3 style="margin-top: 0; color: #10b981;">📋 Session Details</h3>
                
                <div class="detail-row">
                  <span class="detail-label">🏋️ Trainer:</span>
                  <span class="detail-value">${data.trainerName}</span>
                </div>
                
                <div class="detail-row">
                  <span class="detail-label">👤 Client:</span>
                  <span class="detail-value">${data.userName}</span>
                </div>
                
                <div class="detail-row">
                  <span class="detail-label">📅 Date:</span>
                  <span class="detail-value">${data.sessionDate}</span>
                </div>
                
                <div class="detail-row">
                  <span class="detail-label">⏰ Time:</span>
                  <span class="detail-value">${data.timeSlot}</span>
                </div>
                
                <div class="detail-row">
                  <span class="detail-label">🎯 Service:</span>
                  <span class="detail-value">${data.serviceType}</span>
                </div>
                
                <div class="detail-row">
                  <span class="detail-label">📍 Location:</span>
                  <span class="detail-value">${data.location}</span>
                </div>
                
                ${data.isOnlineSession && data.zoomMeeting ? `
                  <div class="detail-row">
                    <span class="detail-label">💻 Zoom Meeting ID:</span>
                    <span class="detail-value">${data.zoomMeeting.meetingId}</span>
                  </div>
                  ${data.zoomMeeting.meetingPassword ? `
                  <div class="detail-row">
                    <span class="detail-label">🔐 Meeting Password:</span>
                    <span class="detail-value">${data.zoomMeeting.meetingPassword}</span>
                  </div>
                  ` : ''}
                ` : ''}
                
                <div class="detail-row">
                  <span class="detail-label">💰 Session Fee:</span>
                  <span class="detail-value">₹${data.sessionFee}</span>
                </div>
                
                <div class="detail-row">
                  <span class="detail-label">🆔 Booking ID:</span>
                  <span class="detail-value">${data.bookingId}</span>
                </div>
              </div>

              ${data.isOnlineSession && data.zoomMeeting ? `
                <div class="highlight">
                  <h3 style="margin: 0;">💻 Zoom Meeting Access (System Admin)</h3>
                  <p style="margin: 10px 0 0 0;">
                    <strong>Monitor Session:</strong><br>
                    <a href="${data.zoomMeeting.joinUrl}" class="button" style="color: white; text-decoration: none;">
                      🎥 Join Meeting
                    </a>
                  </p>
                  <p style="margin: 10px 0 0 0;">
                    <strong>Host Controls (if needed):</strong><br>
                    <a href="${data.zoomMeeting.startUrl}" style="color: #10b981; text-decoration: none;">
                      🎬 Start as Host
                    </a>
                  </p>
                  <p style="margin: 10px 0 0 0; font-size: 14px;">
                    <strong>Full Meeting URLs:</strong><br>
                    Join URL: ${data.zoomMeeting.joinUrl}<br>
                    Start URL: ${data.zoomMeeting.startUrl}<br>
                    <strong>⚠️ Note:</strong> Trainer is the primary host. Use these links only for support if needed.
                  </p>
                </div>
              ` : ''}

              <div class="highlight">
                <h3 style="margin: 0;">📅 Add to Your Calendar</h3>
                <p style="margin: 10px 0;">Add this session to your system calendar for tracking:</p>
                <div style="margin: 15px 0; text-align: center;">
                  <a href="${data.calendarMarkup?.calendarUrls?.google || '#'}" class="button" style="margin: 5px; display: inline-block; background: #4285f4; color: white; text-decoration: none; padding: 10px 15px; border-radius: 5px;">
                    📅 Google Calendar
                  </a>
                  <a href="${data.calendarMarkup?.calendarUrls?.outlook || '#'}" class="button" style="margin: 5px; display: inline-block; background: #0078d4; color: white; text-decoration: none; padding: 10px 15px; border-radius: 5px;">
                    📅 Outlook
                  </a>
                  <a href="${data.calendarMarkup?.calendarUrls?.apple || '#'}" class="button" style="margin: 5px; display: inline-block; background: #007aff; color: white; text-decoration: none; padding: 10px 15px; border-radius: 5px;">
                    📅 Apple Calendar
                  </a>
                  <a href="${data.calendarMarkup?.calendarUrls?.yahoo || '#'}" class="button" style="margin: 5px; display: inline-block; background: #7b0099; color: white; text-decoration: none; padding: 10px 15px; border-radius: 5px;">
                    📅 Yahoo Calendar
                  </a>
                </div>
                <p style="margin: 10px 0 0 0; font-size: 12px; color: #666;">
                  💡 <strong>Auto-Detection:</strong> This event should automatically appear in your Gmail calendar!
                </p>
              </div>

              <p>This is an automated notification for session tracking and support coordination.</p>
              
              <p>Best regards,<br><strong>Trainzy System</strong></p>
            </div>
            
            <div class="footer">
              <p>© 2024 Trainzy. Session coordination and tracking system.</p>
            </div>
          </div>
        </body>
        </html>
      `;
    }

    return '';
  }

  async sendBookingConfirmationEmails(bookingData) {
    try {
      if (!this.transporter) {
        console.log('📧 Email service not configured - skipping email notifications');
        return { success: false, message: 'Email service not configured' };
      }

      const emailData = {
        userName: bookingData.userName,
        userEmail: bookingData.userEmail,
        userPhone: bookingData.userPhone,
        trainerName: bookingData.trainerName,
        trainerEmail: bookingData.trainerEmail,
        sessionDate: new Date(bookingData.sessionDate).toLocaleDateString('en-US', {
          weekday: 'long',
          year: 'numeric',
          month: 'long',
          day: 'numeric'
        }),
        timeSlot: bookingData.timeSlot,
        serviceType: bookingData.serviceType,
        location: bookingData.location,
        totalAmount: bookingData.totalAmount,
        sessionFee: bookingData.sessionFee,
        bookingId: bookingData.bookingId
      };

      // Generate modern calendar integration data for all parties
      const calendarData = {
        sessionDate: bookingData.sessionDate,
        timeSlot: bookingData.timeSlot,
        trainerName: bookingData.trainerName,
        userName: bookingData.userName,
        userEmail: bookingData.userEmail,
        trainerEmail: bookingData.trainerEmail,
        serviceType: bookingData.serviceType,
        location: bookingData.location,
        bookingId: bookingData.bookingId,
        zoomMeeting: bookingData.zoomMeeting
      };
      
      // Generate structured data for auto-calendar detection
      const clientCalendarMarkup = modernCalendarService.generateEmailMarkup({
        ...calendarData,
        recipientType: 'client'
      });
      
      const trainerCalendarMarkup = modernCalendarService.generateEmailMarkup({
        ...calendarData,
        recipientType: 'trainer'
      });
      
      const hostCalendarMarkup = modernCalendarService.generateEmailMarkup({
        ...calendarData,
        recipientType: 'host'
      });

      // Send email to user with structured calendar data
      const userEmailOptions = {
        from: process.env.FROM_EMAIL || 'noreply@trainzy.com',
        to: bookingData.userEmail,
        subject: `🎉 Booking Confirmed - Session with ${bookingData.trainerName}`,
        html: this.generateEmailTemplate('user_booking_confirmation', {
          ...emailData,
          calendarMarkup: clientCalendarMarkup
        })
      };

      // Send email to trainer with structured calendar data
      const trainerEmailOptions = {
        from: process.env.FROM_EMAIL || 'noreply@trainzy.com',
        to: bookingData.trainerEmail,
        subject: `🎯 New Booking - ${bookingData.userName} booked a session`,
        html: this.generateEmailTemplate('trainer_booking_notification', {
          ...emailData,
          calendarMarkup: trainerCalendarMarkup
        })
      };

      // Send email to host (trainzy.fit@gmail.com) for system records
      const hostEmailOptions = {
        from: process.env.FROM_EMAIL || 'noreply@trainzy.com',
        to: 'trainzy.fit@gmail.com',
        subject: `📋 Session Scheduled - ${bookingData.trainerName} & ${bookingData.userName}`,
        html: this.generateEmailTemplate('host_booking_notification', {
          ...emailData,
          calendarMarkup: hostCalendarMarkup
        })
      };

      // Send all three emails
      const [userEmailResult, trainerEmailResult, hostEmailResult] = await Promise.allSettled([
        this.transporter.sendMail(userEmailOptions),
        this.transporter.sendMail(trainerEmailOptions),
        this.transporter.sendMail(hostEmailOptions)
      ]);

      // Log results
      if (userEmailResult.status === 'fulfilled') {
        console.log('✅ User booking confirmation email sent successfully');
        if (process.env.NODE_ENV === 'development') {
          console.log('📧 User email preview:', nodemailer.getTestMessageUrl(userEmailResult.value));
        }
      } else {
        console.error('❌ Failed to send user email:', userEmailResult.reason);
      }

      if (trainerEmailResult.status === 'fulfilled') {
        console.log('✅ Trainer booking notification email sent successfully');
        if (process.env.NODE_ENV === 'development') {
          console.log('📧 Trainer email preview:', nodemailer.getTestMessageUrl(trainerEmailResult.value));
        }
      } else {
        console.error('❌ Failed to send trainer email:', trainerEmailResult.reason);
      }

      if (hostEmailResult.status === 'fulfilled') {
        console.log('✅ Host booking notification email sent successfully');
        if (process.env.NODE_ENV === 'development') {
          console.log('📧 Host email preview:', nodemailer.getTestMessageUrl(hostEmailResult.value));
        }
      } else {
        console.error('❌ Failed to send host email:', hostEmailResult.reason);
      }

      return {
        success: true,
        userEmailSent: userEmailResult.status === 'fulfilled',
        trainerEmailSent: trainerEmailResult.status === 'fulfilled',
        hostEmailSent: hostEmailResult.status === 'fulfilled',
        userEmailPreview: process.env.NODE_ENV === 'development' && userEmailResult.status === 'fulfilled' 
          ? nodemailer.getTestMessageUrl(userEmailResult.value) : null,
        trainerEmailPreview: process.env.NODE_ENV === 'development' && trainerEmailResult.status === 'fulfilled' 
          ? nodemailer.getTestMessageUrl(trainerEmailResult.value) : null,
        hostEmailPreview: process.env.NODE_ENV === 'development' && hostEmailResult.status === 'fulfilled' 
          ? nodemailer.getTestMessageUrl(hostEmailResult.value) : null
      };

    } catch (error) {
      console.error('📧 Email service error:', error);
      return { 
        success: false, 
        message: error.message,
        userEmailSent: false,
        trainerEmailSent: false
      };
    }
  }

  async testEmailService() {
    try {
      if (!this.transporter) {
        throw new Error('Email service not configured');
      }

      const testEmailOptions = {
        from: process.env.FROM_EMAIL || 'noreply@trainzy.com',
        to: 'test@example.com',
        subject: 'Trainzy Email Service Test',
        html: '<h1>Email service is working! 🎉</h1><p>This is a test email from Trainzy.</p>'
      };

      const result = await this.transporter.sendMail(testEmailOptions);
      console.log('✅ Email service test successful');
      
      if (process.env.NODE_ENV === 'development') {
        console.log('📧 Test email preview:', nodemailer.getTestMessageUrl(result));
      }

      return { success: true, preview: nodemailer.getTestMessageUrl(result) };
    } catch (error) {
      console.error('❌ Email service test failed:', error);
      return { success: false, error: error.message };
    }
  }
}

export default new EmailService();
