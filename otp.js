import express from 'express';
import { v4 as uuidv4 } from 'uuid';
import { db } from '../database/db.js';
import { emailService } from '../services/emailService.js';
import { smsService } from '../services/smsService.js';
import { otpUtils } from '../utils/otpUtils.js';
import { validationUtils } from '../utils/validationUtils.js';

const router = express.Router();

// In-memory store for OTP sessions
const otpSessions = new Map();
const userOtpAttempts = new Map();
const userRateLimit = new Map();

// Constants
const OTP_EXPIRY_MINUTES = 10;
const MAX_ATTEMPTS = 3;
const RATE_LIMIT_WINDOW_MS = 3600000; // 1 hour
const MAX_OTP_REQUESTS_PER_HOUR = 5;
const ACCOUNT_LOCK_DURATION_MS = 900000; // 15 minutes

/**
 * Generate cryptographically secure 6-digit OTP
 */
const generateSecureOTP = () => {
  const array = new Uint8Array(3);
  crypto.getRandomValues(array);
  const randomNum = (array[0] << 16) | (array[1] << 8) | array[2];
  const otp = (randomNum % 1000000).toString().padStart(6, '0');
  return otp;
};

/**
 * Mask email for display (e.g., u***@example.com)
 */
const maskEmail = (email) => {
  const [localPart, domain] = email.split('@');
  const masked = localPart.charAt(0) + '*'.repeat(Math.max(1, localPart.length - 2)) + '@' + domain;
  return masked;
};

/**
 * Mask phone for display (e.g., +1****567890)
 */
const maskPhone = (phone) => {
  const cleaned = phone.replace(/\D/g, '');
  if (cleaned.length < 4) return phone;
  const masked = '+' + '*'.repeat(Math.max(1, cleaned.length - 4)) + cleaned.slice(-4);
  return masked;
};

/**
 * Check if user is rate limited
 */
const checkUserRateLimit = (userId) => {
  const now = Date.now();
  const record = userRateLimit.get(userId) || { requests: [], locked: false, lockedUntil: 0 };

  // Check if account is temporarily locked
  if (record.locked && now < record.lockedUntil) {
    return { allowed: false, reason: 'account_locked', lockedUntil: record.lockedUntil };
  }

  // Clean old requests outside the window
  record.requests = record.requests.filter(time => now - time < RATE_LIMIT_WINDOW_MS);

  if (record.requests.length >= MAX_OTP_REQUESTS_PER_HOUR) {
    return { allowed: false, reason: 'rate_limit_exceeded' };
  }

  record.requests.push(now);
  userRateLimit.set(userId, record);
  return { allowed: true };
};

/**
 * Lock user account temporarily
 */
const lockUserAccount = (userId) => {
  const record = userRateLimit.get(userId) || { requests: [], locked: false };
  record.locked = true;
  record.lockedUntil = Date.now() + ACCOUNT_LOCK_DURATION_MS;
  userRateLimit.set(userId, record);
};

/**
 * POST /otp/generate
 * Generate and send OTP via email and/or SMS
 */
router.post('/generate', async (req, res) => {
  try {
    const { email, phone, deliveryMethod, userId } = req.body;

    // Validation
    if (!deliveryMethod || !['email', 'phone', 'both'].includes(deliveryMethod)) {
      return res.status(400).json({
        success: false,
        error: 'deliveryMethod must be "email", "phone", or "both"'
      });
    }

    if (deliveryMethod === 'email' && !email) {
      return res.status(400).json({
        success: false,
        error: 'email is required when deliveryMethod is "email" or "both"'
      });
    }

    if (deliveryMethod === 'phone' && !phone) {
      return res.status(400).json({
        success: false,
        error: 'phone is required when deliveryMethod is "phone" or "both"'
      });
    }

    if (deliveryMethod === 'both' && (!email || !phone)) {
      return res.status(400).json({
        success: false,
        error: 'both email and phone are required when deliveryMethod is "both"'
      });
    }

    // Validate email format if provided
    if (email && !validationUtils.isValidEmail(email)) {
      return res.status(400).json({
        success: false,
        error: 'Invalid email format'
      });
    }

    // Validate phone format if provided
    if (phone && !validationUtils.isValidPhone(phone)) {
      return res.status(400).json({
        success: false,
        error: 'Invalid phone format'
      });
    }

    // Check rate limiting if userId provided
    if (userId) {
      const rateLimitCheck = checkUserRateLimit(userId);
      if (!rateLimitCheck.allowed) {
        if (rateLimitCheck.reason === 'account_locked') {
          const minutesRemaining = Math.ceil((rateLimitCheck.lockedUntil - Date.now()) / 60000);
          return res.status(429).json({
            success: false,
            error: `Account temporarily locked. Try again in ${minutesRemaining} minutes.`
          });
        }
        return res.status(429).json({
          success: false,
          error: 'Too many OTP requests. Maximum 5 per hour. Please try again later.'
        });
      }
    }

    // Generate OTP
    const otpCode = generateSecureOTP();
    const otpId = uuidv4();
    const expiresAt = Date.now() + (OTP_EXPIRY_MINUTES * 60 * 1000);

    // Store OTP session
    otpSessions.set(otpId, {
      otpId,
      code: otpCode,
      email: email ? validationUtils.normalizeEmail(email) : null,
      phone: phone ? validationUtils.normalizePhone(phone) : null,
      deliveryMethod,
      userId,
      createdAt: Date.now(),
      expiresAt,
      used: false,
      attemptCount: 0
    });

    // Initialize attempt tracking
    if (!userOtpAttempts.has(otpId)) {
      userOtpAttempts.set(otpId, { attempts: 0 });
    }

    // Send OTP via email
    let emailSent = false;
    if (deliveryMethod === 'email' || deliveryMethod === 'both') {
      const emailResult = await emailService.sendOTPEmail(
        email,
        otpCode,
        OTP_EXPIRY_MINUTES
      );
      emailSent = emailResult.success;
      if (emailSent) {
        console.log(`✓ OTP email sent to ${maskEmail(email)} (OTP ID: ${otpId})`);
      } else {
        console.error(`✗ Failed to send OTP email to ${maskEmail(email)}`);
      }
    }

    // Send OTP via SMS
    let smsSent = false;
    if (deliveryMethod === 'phone' || deliveryMethod === 'both') {
      const smsResult = await smsService.sendOTPSMS(
        phone,
        otpCode,
        OTP_EXPIRY_MINUTES
      );
      smsSent = smsResult.success;
      if (smsSent) {
        console.log(`✓ OTP SMS sent to ${maskPhone(phone)} (OTP ID: ${otpId})`);
      } else {
        console.error(`✗ Failed to send OTP SMS to ${maskPhone(phone)}`);
      }
    }

    // Check if at least one delivery method succeeded
    if (!emailSent && !smsSent) {
      otpSessions.delete(otpId);
      return res.status(500).json({
        success: false,
        error: 'Failed to send OTP. Please try again.'
      });
    }

    // Return response
    const response = {
      success: true,
      otpId,
      deliveryMethod,
      expiresIn: OTP_EXPIRY_MINUTES * 60 // seconds
    };

    if (email) response.maskedEmail = maskEmail(email);
    if (phone) response.maskedPhone = maskPhone(phone);

    res.json(response);
  } catch (error) {
    console.error('Generate OTP error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to generate OTP. Please try again.'
    });
  }
});

/**
 * POST /otp/verify
 * Verify OTP code
 */
router.post('/verify', async (req, res) => {
  try {
    const { otpId, code, userId } = req.body;

    // Validation
    if (!otpId || !code) {
      return res.status(400).json({
        success: false,
        error: 'otpId and code are required'
      });
    }

    if (!validationUtils.isValidOTPCode(code)) {
      return res.status(400).json({
        success: false,
        error: 'Invalid OTP code format. Must be 4-8 digits.'
      });
    }

    // Get OTP session
    const otpSession = otpSessions.get(otpId);
    if (!otpSession) {
      return res.status(404).json({
        success: false,
        error: 'OTP not found or expired'
      });
    }

    // Check if OTP is already used
    if (otpSession.used) {
      return res.status(400).json({
        success: false,
        error: 'OTP has already been used'
      });
    }

    // Check if OTP is expired
    if (Date.now() > otpSession.expiresAt) {
      otpSessions.delete(otpId);
      userOtpAttempts.delete(otpId);
      return res.status(400).json({
        success: false,
        error: 'OTP has expired. Please request a new one.'
      });
    }

    // Get attempt tracking
    const attemptRecord = userOtpAttempts.get(otpId) || { attempts: 0 };

    // Check if max attempts exceeded
    if (attemptRecord.attempts >= MAX_ATTEMPTS) {
      otpSessions.delete(otpId);
      userOtpAttempts.delete(otpId);

      // Lock user account if userId provided
      if (userId) {
        lockUserAccount(userId);
        console.log(`⚠ Account locked for user ${userId} due to too many failed OTP attempts`);
      }

      return res.status(429).json({
        success: false,
        error: 'Too many failed attempts. Please request a new OTP.'
      });
    }

    // Verify OTP code
    if (otpSession.code !== code) {
      attemptRecord.attempts += 1;
      userOtpAttempts.set(otpId, attemptRecord);

      const attemptsRemaining = MAX_ATTEMPTS - attemptRecord.attempts;
      console.log(`⚠ Failed OTP verification attempt ${attemptRecord.attempts} for OTP ID: ${otpId}`);

      return res.status(400).json({
        success: false,
        error: 'Invalid OTP code',
        attemptsRemaining
      });
    }

    // OTP verified successfully
    otpSession.used = true;
    otpSession.verifiedAt = Date.now();
    otpSession.verifiedBy = userId || null;

    console.log(`✓ OTP verified successfully (OTP ID: ${otpId}, User: ${userId || 'anonymous'})`);

    // Clean up after successful verification
    setTimeout(() => {
      otpSessions.delete(otpId);
      userOtpAttempts.delete(otpId);
    }, 5000); // Keep for 5 seconds for potential retries

    res.json({
      success: true,
      message: 'OTP verified successfully',
      otpId,
      verifiedAt: new Date().toISOString()
    });
  } catch (error) {
    console.error('Verify OTP error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to verify OTP. Please try again.'
    });
  }
});

/**
 * POST /otp/resend
 * Resend OTP via original delivery method
 */
router.post('/resend', async (req, res) => {
  try {
    const { otpId, userId } = req.body;

    // Validation
    if (!otpId) {
      return res.status(400).json({
        success: false,
        error: 'otpId is required'
      });
    }

    // Get OTP session
    const otpSession = otpSessions.get(otpId);
    if (!otpSession) {
      return res.status(404).json({
        success: false,
        error: 'OTP not found or expired'
      });
    }

    // Check if OTP is already used
    if (otpSession.used) {
      return res.status(400).json({
        success: false,
        error: 'OTP has already been used. Please request a new one.'
      });
    }

    // Check rate limiting if userId provided
    if (userId) {
      const rateLimitCheck = checkUserRateLimit(userId);
      if (!rateLimitCheck.allowed) {
        if (rateLimitCheck.reason === 'account_locked') {
          const minutesRemaining = Math.ceil((rateLimitCheck.lockedUntil - Date.now()) / 60000);
          return res.status(429).json({
            success: false,
            error: `Account temporarily locked. Try again in ${minutesRemaining} minutes.`
          });
        }
        return res.status(429).json({
          success: false,
          error: 'Too many OTP requests. Maximum 5 per hour. Please try again later.'
        });
      }
    }

    // Reset attempt counter
    userOtpAttempts.set(otpId, { attempts: 0 });

    // Resend OTP via original delivery method
    let emailSent = false;
    let smsSent = false;

    if (otpSession.deliveryMethod === 'email' || otpSession.deliveryMethod === 'both') {
      if (otpSession.email) {
        const emailResult = await emailService.sendOTPEmail(
          otpSession.email,
          otpSession.code,
          OTP_EXPIRY_MINUTES
        );
        emailSent = emailResult.success;
        if (emailSent) {
          console.log(`✓ OTP resent via email to ${maskEmail(otpSession.email)} (OTP ID: ${otpId})`);
        }
      }
    }

    if (otpSession.deliveryMethod === 'phone' || otpSession.deliveryMethod === 'both') {
      if (otpSession.phone) {
        const smsResult = await smsService.sendOTPSMS(
          otpSession.phone,
          otpSession.code,
          OTP_EXPIRY_MINUTES
        );
        smsSent = smsResult.success;
        if (smsSent) {
          console.log(`✓ OTP resent via SMS to ${maskPhone(otpSession.phone)} (OTP ID: ${otpId})`);
        }
      }
    }

    // Check if at least one delivery method succeeded
    if (!emailSent && !smsSent) {
      return res.status(500).json({
        success: false,
        error: 'Failed to resend OTP. Please try again.'
      });
    }

    res.json({
      success: true,
      message: 'OTP resent successfully',
      otpId,
      expiresIn: OTP_EXPIRY_MINUTES * 60 // seconds
    });
  } catch (error) {
    console.error('Resend OTP error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to resend OTP. Please try again.'
    });
  }
});

/**
 * GET /otp/status/:otpId
 * Check OTP status (for debugging/testing)
 */
router.get('/status/:otpId', async (req, res) => {
  try {
    const { otpId } = req.params;

    const otpSession = otpSessions.get(otpId);
    if (!otpSession) {
      return res.status(404).json({
        success: false,
        error: 'OTP not found'
      });
    }

    const attemptRecord = userOtpAttempts.get(otpId) || { attempts: 0 };

    res.json({
      success: true,
      otpId,
      status: otpSession.used ? 'used' : 'pending',
      expiresAt: new Date(otpSession.expiresAt).toISOString(),
      isExpired: Date.now() > otpSession.expiresAt,
      attemptCount: attemptRecord.attempts,
      attemptsRemaining: Math.max(0, MAX_ATTEMPTS - attemptRecord.attempts),
      deliveryMethod: otpSession.deliveryMethod,
      maskedEmail: otpSession.email ? maskEmail(otpSession.email) : null,
      maskedPhone: otpSession.phone ? maskPhone(otpSession.phone) : null
    });
  } catch (error) {
    console.error('Get OTP status error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get OTP status'
    });
  }
});

export default router;