import jwt from 'jsonwebtoken';

class ZoomService {
  constructor() {
    this.baseURL = 'https://api.zoom.us/v2';
    this._apiKey = null;
    this._apiSecret = null;
    this._accountId = null;
    this._isConfigured = null;
  }

  // Lazy initialization of environment variables
  _initializeConfig() {
    if (this._isConfigured === null) {
      this._apiKey = process.env.ZOOM_API_KEY;
      this._apiSecret = process.env.ZOOM_API_SECRET;
      this._accountId = process.env.ZOOM_ACCOUNT_ID;
      this._isConfigured = !!(this._apiKey && this._apiSecret && this._accountId);
    }
  }

  get apiKey() {
    this._initializeConfig();
    return this._apiKey;
  }

  get apiSecret() {
    this._initializeConfig();
    return this._apiSecret;
  }

  get accountId() {
    this._initializeConfig();
    return this._accountId;
  }

  get isConfigured() {
    this._initializeConfig();
    return this._isConfigured;
  }

  // Generate JWT token for Zoom API authentication
  generateToken() {
    if (!this.apiKey || !this.apiSecret) {
      throw new Error('Zoom API credentials not configured');
    }

    const payload = {
      iss: this.apiKey,
      exp: Math.floor(Date.now() / 1000) + (60 * 60) // Token expires in 1 hour
    };

    return jwt.sign(payload, this.apiSecret);
  }

  // Generate OAuth token for Server-to-Server OAuth (recommended for production)
  async generateOAuthToken() {
    if (!this.accountId || !this.apiKey || !this.apiSecret) {
      throw new Error('Zoom OAuth credentials not configured');
    }

    try {
      const tokenUrl = 'https://zoom.us/oauth/token';
      const credentials = Buffer.from(`${this.apiKey}:${this.apiSecret}`).toString('base64');
      
      const response = await fetch(tokenUrl, {
        method: 'POST',
        headers: {
          'Authorization': `Basic ${credentials}`,
          'Content-Type': 'application/x-www-form-urlencoded'
        },
        body: `grant_type=account_credentials&account_id=${this.accountId}`
      });

      if (!response.ok) {
        throw new Error(`Failed to get OAuth token: ${response.statusText}`);
      }

      const data = await response.json();
      return data.access_token;
    } catch (error) {
      console.error('Error generating OAuth token:', error);
      throw error;
    }
  }

  // Create a Zoom meeting
  async createMeeting(meetingData) {
    if (!this.isConfigured) {
      console.log('⚠️ Zoom service not configured - skipping meeting creation');
      return { success: false, message: 'Zoom service not configured' };
    }

    try {
      // Get OAuth token (preferred method)
      const accessToken = await this.generateOAuthToken();
      
      // Prepare meeting data
      const {
        topic,
        startTime, // ISO string in UTC
        duration = 60, // Duration in minutes
        agenda,
        trainerEmail,
        clientEmail,
        trainerName,
        clientName
      } = meetingData;

      const meetingPayload = {
        topic: topic || 'Fitness Training Session',
        type: 2, // Scheduled meeting
        start_time: startTime,
        duration: duration,
        timezone: 'Asia/Kolkata', // Indian Standard Time
        agenda: agenda || 'Personal fitness training session',
        settings: {
          host_video: true,
          participant_video: true,
          cn_meeting: false,
          in_meeting: false,
          join_before_host: true, // Allow joining 10 minutes before
          mute_upon_entry: false, // Don't mute trainer/client automatically
          watermark: false,
          use_pmi: false,
          approval_type: 2, // No registration required
          audio: 'voip',
          auto_recording: 'none',
          enforce_login: false,
          waiting_room: true, // Enable waiting room for security
          allow_multiple_devices: true, // Allow joining from multiple devices
          encryption_type: 'enhanced_encryption',
          jbh_time: 10, // Allow joining 10 minutes before start time
          auto_start_meeting: false, // Don't auto-start
          participant_can_start_early: false // Participants cannot start early
        }
      };

      // Create meeting via Zoom API
      const response = await fetch(`${this.baseURL}/users/me/meetings`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${accessToken}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(meetingPayload)
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(`Zoom API error: ${errorData.message || response.statusText}`);
      }

      const meeting = await response.json();
      
      // Prepare response with trainer as primary contact
      const meetingResult = {
        success: true,
        meeting: {
          id: meeting.id,
          joinUrl: meeting.join_url,
          startUrl: meeting.start_url, // This is the host start URL - trainer should use this
          trainerJoinUrl: meeting.join_url, // Trainer can also use regular join URL
          clientJoinUrl: meeting.join_url,  // Client uses regular join URL
          meetingPassword: meeting.password,
          topic: meeting.topic,
          startTime: meeting.start_time,
          duration: meeting.duration,
          timezone: meeting.timezone,
          hostEmail: trainerEmail // Trainer is considered the host
        }
      };

      console.log('✅ Zoom meeting created successfully:', meeting.id);
      console.log('📧 Host designated as:', trainerEmail);
      console.log('🔗 Meeting can be started by trainer using start URL');
      
      return meetingResult;

    } catch (error) {
      console.error('❌ Error creating Zoom meeting:', error);
      return {
        success: false,
        message: error.message || 'Failed to create Zoom meeting'
      };
    }
  }

  // Delete a Zoom meeting
  async deleteMeeting(meetingId) {
    if (!this.isConfigured) {
      console.log('⚠️ Zoom service not configured - skipping meeting deletion');
      return { success: false, message: 'Zoom service not configured' };
    }

    try {
      const accessToken = await this.generateOAuthToken();
      
      const response = await fetch(`${this.baseURL}/meetings/${meetingId}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${accessToken}`
        }
      });

      if (!response.ok) {
        throw new Error(`Failed to delete meeting: ${response.statusText}`);
      }

      console.log('✅ Zoom meeting deleted successfully:', meetingId);
      return { success: true };

    } catch (error) {
      console.error('❌ Error deleting Zoom meeting:', error);
      return {
        success: false,
        message: error.message || 'Failed to delete Zoom meeting'
      };
    }
  }

  // Update a Zoom meeting
  async updateMeeting(meetingId, updateData) {
    if (!this.isConfigured) {
      console.log('⚠️ Zoom service not configured - skipping meeting update');
      return { success: false, message: 'Zoom service not configured' };
    }

    try {
      const accessToken = await this.generateOAuthToken();
      
      const response = await fetch(`${this.baseURL}/meetings/${meetingId}`, {
        method: 'PATCH',
        headers: {
          'Authorization': `Bearer ${accessToken}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(updateData)
      });

      if (!response.ok) {
        throw new Error(`Failed to update meeting: ${response.statusText}`);
      }

      console.log('✅ Zoom meeting updated successfully:', meetingId);
      return { success: true };

    } catch (error) {
      console.error('❌ Error updating Zoom meeting:', error);
      return {
        success: false,
        message: error.message || 'Failed to update Zoom meeting'
      };
    }
  }
}

export default new ZoomService();
