import express from 'express';
import { v4 as uuidv4 } from 'uuid';
import { db } from '../database/db.js';
import { emailService } from '../services/emailService.js';
import { smsService } from '../services/smsService.js';
import { otpUtils } from '../utils/otpUtils.js';
import { validationUtils } from '../utils/validationUtils.js';
import { tokenUtils } from '../utils/tokenUtils.js';

const router = express.Router();

// POST /auth/send-otp
router.post('/send-otp', async (req, res) => {
  try {
    const { emailOrPhone, type } = req.body;

    // Validation
    if (!emailOrPhone || !type) {
      return res.status(400).json({ error: 'emailOrPhone and type are required' });
    }

    if (!['email', 'phone'].includes(type)) {
      return res.status(400).json({ error: 'type must be "email" or "phone"' });
    }

    let normalizedValue = emailOrPhone;
    let isValid = false;

    if (type === 'email') {
      normalizedValue = validationUtils.normalizeEmail(emailOrPhone);
      isValid = validationUtils.isValidEmail(normalizedValue);
    } else {
      normalizedValue = validationUtils.normalizePhone(emailOrPhone);
      isValid = validationUtils.isValidPhone(normalizedValue);
    }

    if (!isValid) {
      return res.status(400).json({ error: `Invalid ${type}` });
    }

    // Rate limiting: max 3 requests per hour
    const rateLimitKey = `otp_${type}_${normalizedValue}`;
    if (!db.checkRateLimit(rateLimitKey, 3, 3600000)) {
      return res.status(429).json({ error: 'Too many OTP requests. Please try again in 1 hour.' });
    }

    // Generate OTP
    const otpCode = otpUtils.generateOTP();
    const otpId = otpUtils.generateOTPId();
    const expiryMinutes = 10;

    // Store OTP in database
    db.saveOTP(otpId, {
      code: otpCode,
      type: type,
      value: normalizedValue,
      expiryMinutes: expiryMinutes
    });

    // Send OTP via email or SMS
    let sendResult;
    if (type === 'email') {
      sendResult = await emailService.sendOTPEmail(normalizedValue, otpCode, expiryMinutes);
    } else {
      sendResult = await smsService.sendOTPSMS(normalizedValue, otpCode, expiryMinutes);
    }

    if (!sendResult.success) {
      // Clean up OTP if sending failed
      db.deleteOTP(otpId);
      return res.status(500).json({ error: `Failed to send OTP via ${type}` });
    }

    res.json({
      otpId: otpId,
      expiresIn: otpUtils.getExpiryTime(expiryMinutes)
    });
  } catch (error) {
    console.error('Send OTP error:', error);
    res.status(500).json({ error: error.message });
  }
});

// POST /auth/verify-otp
router.post('/verify-otp', async (req, res) => {
  try {
    const { otpId, code, emailOrPhone, userType } = req.body;

    // Validation
    if (!otpId || !code || !emailOrPhone) {
      return res.status(400).json({ error: 'otpId, code, and emailOrPhone are required' });
    }

    if (!validationUtils.isValidOTPCode(code)) {
      return res.status(400).json({ error: 'Invalid OTP code format' });
    }

    // Get OTP from database
    const otp = db.getOTP(otpId);
    if (!otp) {
      return res.status(404).json({ error: 'OTP not found or expired' });
    }

    // Check if OTP is locked
    if (otp.locked) {
      return res.status(429).json({ error: 'Too many failed attempts. Please request a new OTP.' });
    }

    // Check if OTP is expired
    if (otpUtils.isOTPExpired(otp.createdAt, otp.expiryMinutes)) {
      db.deleteOTP(otpId);
      return res.status(400).json({ error: 'OTP has expired' });
    }

    // Verify OTP code
    if (otp.code !== code) {
      // Increment attempt counter
      const newAttempts = otp.attempts + 1;
      db.updateOTPAttempts(otpId, newAttempts);

      if (newAttempts >= 5) {
        return res.status(429).json({ error: 'Too many failed attempts. Please request a new OTP.' });
      }

      return res.status(400).json({
        error: 'Invalid OTP code',
        attemptsRemaining: 5 - newAttempts
      });
    }

    // OTP verified successfully
    // Create or update user
    let userId;
    let normalizedValue = otp.value;

    if (otp.type === 'email') {
      const existingUser = db.getUserByEmail(normalizedValue);
      if (existingUser) {
        userId = existingUser.id;
        db.updateUser(userId, {
          emailVerified: true,
          lastLogin: Date.now()
        });
      } else {
        userId = uuidv4();
        db.saveUser(userId, {
          id: userId,
          email: normalizedValue,
          emailVerified: true,
          userType: userType || 'buyer',
          createdAt: Date.now()
        });
      }
    } else {
      const existingUser = db.getUserByPhone(normalizedValue);
      if (existingUser) {
        userId = existingUser.id;
        db.updateUser(userId, {
          phoneVerified: true,
          lastLogin: Date.now()
        });
      } else {
        userId = uuidv4();
        db.saveUser(userId, {
          id: userId,
          phone: normalizedValue,
          phoneVerified: true,
          userType: userType || 'buyer',
          createdAt: Date.now()
        });
      }
    }

    // Generate auth token
    const user = db.getUser(userId);
    const token = tokenUtils.generateToken(userId, user.userType);

    // Delete OTP after successful verification
    db.deleteOTP(otpId);

    res.json({
      token: token,
      user: {
        id: user.id,
        email: user.email,
        phone: user.phone,
        userType: user.userType,
        emailVerified: user.emailVerified,
        phoneVerified: user.phoneVerified
      }
    });
  } catch (error) {
    console.error('Verify OTP error:', error);
    res.status(500).json({ error: error.message });
  }
});

// POST /auth/resend-otp
router.post('/resend-otp', async (req, res) => {
  try {
    const { otpId } = req.body;

    if (!otpId) {
      return res.status(400).json({ error: 'otpId is required' });
    }

    // Get existing OTP
    const otp = db.getOTP(otpId);
    if (!otp) {
      return res.status(404).json({ error: 'OTP not found' });
    }

    // Check rate limit for resend
    const rateLimitKey = `otp_resend_${otpId}`;
    if (!db.checkRateLimit(rateLimitKey, 3, 3600000)) {
      return res.status(429).json({ error: 'Too many resend requests. Please try again in 1 hour.' });
    }

    // Generate new OTP code
    const newOtpCode = otpUtils.generateOTP();
    const expiryMinutes = 10;

    // Update OTP in database
    db.saveOTP(otpId, {
      code: newOtpCode,
      type: otp.type,
      value: otp.value,
      expiryMinutes: expiryMinutes
    });

    // Send new OTP
    let sendResult;
    if (otp.type === 'email') {
      sendResult = await emailService.sendOTPEmail(otp.value, newOtpCode, expiryMinutes);
    } else {
      sendResult = await smsService.sendOTPSMS(otp.value, newOtpCode, expiryMinutes);
    }

    if (!sendResult.success) {
      return res.status(500).json({ error: `Failed to resend OTP via ${otp.type}` });
    }

    res.json({
      otpId: otpId,
      expiresIn: otpUtils.getExpiryTime(expiryMinutes)
    });
  } catch (error) {
    console.error('Resend OTP error:', error);
    res.status(500).json({ error: error.message });
  }
});

export default router;