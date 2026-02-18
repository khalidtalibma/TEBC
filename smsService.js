import twilio from 'twilio';

// Validate Twilio configuration on service initialization
const validateTwilioConfig = () => {
  const accountSid = process.env.TWILIO_ACCOUNT_SID;
  const authToken = process.env.TWILIO_AUTH_TOKEN;
  const phoneNumber = process.env.TWILIO_PHONE_NUMBER;

  if (!accountSid) {
    throw new Error('TWILIO_ACCOUNT_SID environment variable is not set');
  }

  if (!accountSid.startsWith('AC')) {
    throw new Error('TWILIO_ACCOUNT_SID must start with "AC" - invalid format');
  }

  if (!authToken) {
    throw new Error('TWILIO_AUTH_TOKEN environment variable is not set');
  }

  if (!phoneNumber) {
    throw new Error('TWILIO_PHONE_NUMBER environment variable is not set');
  }

  return { accountSid, authToken, phoneNumber };
};

let client;

try {
  const { accountSid, authToken } = validateTwilioConfig();
  client = twilio(accountSid, authToken);
  console.log('✓ Twilio SMS service initialized successfully');
} catch (error) {
  console.error('✗ Twilio SMS service initialization failed:', error.message);
  // Create a mock client that will fail gracefully if SMS is attempted
  client = null;
}

export const smsService = {
  /**
   * Send OTP via SMS
   * @param {string} phoneNumber - Recipient phone number
   * @param {string} otpCode - 6-digit OTP code
   * @param {number} expiryMinutes - OTP expiry time in minutes
   */
  sendOTPSMS: async (phoneNumber, otpCode, expiryMinutes = 10) => {
    try {
      if (!client) {
        throw new Error('Twilio SMS service is not properly configured. Please check your environment variables.');
      }

      // Validate phone number format
      if (!phoneNumber || typeof phoneNumber !== 'string') {
        return { success: false, error: 'Invalid phone number format' };
      }

      // Validate OTP code
      if (!otpCode || !/^\d{6}$/.test(otpCode)) {
        return { success: false, error: 'Invalid OTP code format' };
      }

      const message = `Your TEBC verification code is: ${otpCode}\n\nValid for ${expiryMinutes} minutes. Never share this code.\n\n- The Exclusive Broker Club`;

      const result = await client.messages.create({
        body: message,
        from: process.env.TWILIO_PHONE_NUMBER,
        to: phoneNumber
      });

      console.log(`✓ OTP SMS sent successfully (Message ID: ${result.sid})`);
      return { success: true, messageId: result.sid };
    } catch (error) {
      console.error('✗ SMS send error:', error.message);
      return { success: false, error: error.message };
    }
  },

  /**
   * Send payment confirmation SMS
   * @param {string} phoneNumber - Recipient phone number
   * @param {string} subscriptionType - Type of subscription
   * @param {number} amount - Payment amount in cents
   */
  sendPaymentConfirmationSMS: async (phoneNumber, subscriptionType, amount) => {
    try {
      if (!client) {
        throw new Error('Twilio SMS service is not properly configured. Please check your environment variables.');
      }

      const subType = subscriptionType === 'buyer_premium' ? 'Buyer Premium' : 'Broker Monthly';
      const message = `Payment confirmed! Your TEBC ${subType} subscription ($${(amount / 100).toFixed(2)}) is now active. Visit tebc.com to manage your account.`;

      const result = await client.messages.create({
        body: message,
        from: process.env.TWILIO_PHONE_NUMBER,
        to: phoneNumber
      });

      console.log(`✓ Payment confirmation SMS sent successfully (Message ID: ${result.sid})`);
      return { success: true, messageId: result.sid };
    } catch (error) {
      console.error('✗ SMS send error:', error.message);
      return { success: false, error: error.message };
    }
  },

  /**
   * Send subscription cancellation SMS
   * @param {string} phoneNumber - Recipient phone number
   * @param {string} subscriptionType - Type of subscription
   */
  sendCancellationSMS: async (phoneNumber, subscriptionType) => {
    try {
      if (!client) {
        throw new Error('Twilio SMS service is not properly configured. Please check your environment variables.');
      }

      const subType = subscriptionType === 'buyer_premium' ? 'Buyer Premium' : 'Broker Monthly';
      const message = `Your TEBC ${subType} subscription has been cancelled. You can reactivate it anytime in your account settings.`;

      const result = await client.messages.create({
        body: message,
        from: process.env.TWILIO_PHONE_NUMBER,
        to: phoneNumber
      });

      console.log(`✓ Cancellation SMS sent successfully (Message ID: ${result.sid})`);
      return { success: true, messageId: result.sid };
    } catch (error) {
      console.error('✗ SMS send error:', error.message);
      return { success: false, error: error.message };
    }
  },

  /**
   * Health check method to verify Twilio configuration
   */
  healthCheck: () => {
    try {
      validateTwilioConfig();
      return { status: 'healthy', message: 'Twilio SMS service is properly configured' };
    } catch (error) {
      return { status: 'unhealthy', message: error.message };
    }
  }
};