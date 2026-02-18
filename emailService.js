import nodemailer from 'nodemailer';
import { 
  getOTPEmailTemplate, 
  getOTPLoginEmailTemplate, 
  getWelcomeEmailTemplate, 
  getPasswordResetEmailTemplate,
  getPaymentConfirmationEmailTemplate,
  getCancellationConfirmationEmailTemplate,
  getBrokerVerificationApprovalEmailTemplate,
  getBrokerVerificationRejectionEmailTemplate,
  getBrokerRegistrationConfirmationEmailTemplate,
  getBrokerRegistrationNotificationEmailTemplate
} from './emailTemplates.js';

let transporter;

const initializeTransporter = () => {
  // Using environment variables for configuration
  // In a real scenario, these would come from process.env
  // For this implementation, we'll assume they are set in the environment
  transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST || 'smtp.gmail.com',
    port: parseInt(process.env.SMTP_PORT || '587'),
    secure: false, // Use TLS
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASSWORD
    },
    tls: {
      rejectUnauthorized: false
    }
  });
  console.log('✓ Email service initialized');
};

try {
  initializeTransporter();
} catch (error) {
  console.error('✗ Email service initialization failed:', error.message);
}

const sendEmail = async (to, subject, htmlContent) => {
  if (!transporter) {
    console.warn('Email transporter not initialized. Skipping email send.');
    return { success: false, error: 'Transporter not initialized' };
  }

  try {
    const info = await transporter.sendMail({
      from: `${process.env.EMAIL_FROM_NAME || 'TEBC'} <${process.env.EMAIL_FROM || 'tebc@tebc.ae'}>`,
      to,
      subject,
      html: htmlContent
    });
    console.log(`✓ Email sent to ${to} (Message ID: ${info.messageId})`);
    return { success: true, messageId: info.messageId };
  } catch (error) {
    console.error(`✗ Failed to send email to ${to}:`, error.message);
    return { success: false, error: error.message };
  }
};

export const emailService = {
  sendOTPEmail: async (email, otpCode, expiryMinutes = 10) => {
    const html = getOTPEmailTemplate(otpCode, expiryMinutes);
    return sendEmail(email, 'Your TEBC Verification Code', html);
  },

  sendOTPLoginEmail: async (email, otpCode, expiryMinutes = 10) => {
    const html = getOTPLoginEmailTemplate(otpCode, expiryMinutes);
    return sendEmail(email, 'TEBC Login Verification', html);
  },

  sendWelcomeEmail: async (email, userName, userType) => {
    const html = getWelcomeEmailTemplate(userName, userType);
    return sendEmail(email, 'Welcome to The Exclusive Broker Club', html);
  },

  sendPasswordResetEmail: async (email, resetToken, expiryMinutes = 30) => {
    // Construct the reset link pointing to the frontend
    const resetLink = `${process.env.APP_URL || 'http://localhost:5173'}/reset-password/${resetToken}`;
    const html = getPasswordResetEmailTemplate(resetLink, expiryMinutes);
    return sendEmail(email, 'Reset Your TEBC Password', html);
  },

  sendPaymentConfirmation: async (email, productName, amount, subscriptionEndDate) => {
    const html = getPaymentConfirmationEmailTemplate(productName, amount, subscriptionEndDate);
    return sendEmail(email, 'Payment Confirmation - TEBC', html);
  },

  sendCancellationConfirmation: async (email, subscriptionType) => {
    const html = getCancellationConfirmationEmailTemplate(subscriptionType);
    return sendEmail(email, 'Subscription Cancelled - TEBC', html);
  },

  sendBrokerVerificationApprovalEmail: async (email, brokerName, verificationId) => {
    const html = getBrokerVerificationApprovalEmailTemplate(brokerName, verificationId);
    return sendEmail(email, 'تمت الموافقة على طلب التوثيق', html);
  },

  sendBrokerVerificationRejectionEmail: async (email, brokerName, verificationId, rejectionReason) => {
    const html = getBrokerVerificationRejectionEmailTemplate(brokerName, verificationId, rejectionReason);
    return sendEmail(email, 'تم رفض طلب التوثيق', html);
  },

  sendBrokerRegistrationConfirmationEmail: async (email, firstName, companyName, verificationId) => {
    const html = getBrokerRegistrationConfirmationEmailTemplate(firstName, companyName, verificationId);
    return sendEmail(email, 'تم استقبال طلب التسجيل / Registration Request Received', html);
  },

  sendBrokerRegistrationNotificationEmail: async (adminEmail, brokerData) => {
    const html = getBrokerRegistrationNotificationEmailTemplate(brokerData);
    return sendEmail(adminEmail, 'طلب تسجيل وسيط جديد / New Broker Registration Request', html);
  },

  // Generic send for other needs
  sendCustomEmail: async (to, subject, html) => {
    return sendEmail(to, subject, html);
  },

  healthCheck: async () => {
    try {
      if (!transporter) return { status: 'unhealthy', message: 'Not initialized' };
      await transporter.verify();
      return { status: 'healthy', message: 'Ready' };
    } catch (error) {
      return { status: 'unhealthy', message: error.message };
    }
  }
};