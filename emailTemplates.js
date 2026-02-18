const TEBC_COLORS = {
  primary: '#DC143C',    // Crimson Red
  secondary: '#FFD700',  // Gold
  dark: '#1a1a1a',
  light: '#f5f5f5',
  white: '#ffffff',
  text: '#333333',
  gray: '#666666',
  lightGray: '#e0e0e0'
};

const BASE_STYLES = `
  body { 
    font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; 
    margin: 0; 
    padding: 0; 
    background-color: ${TEBC_COLORS.light}; 
    color: ${TEBC_COLORS.text}; 
    line-height: 1.6;
  }
  .container { 
    max-width: 600px; 
    margin: 0 auto; 
    background-color: ${TEBC_COLORS.white}; 
    border-radius: 8px; 
    overflow: hidden; 
    box-shadow: 0 4px 6px rgba(0,0,0,0.05); 
  }
  .header { 
    background: linear-gradient(135deg, ${TEBC_COLORS.primary} 0%, #8B0000 100%); 
    color: ${TEBC_COLORS.white}; 
    padding: 30px 20px; 
    text-align: center; 
  }
  .header h1 { 
    margin: 0; 
    font-size: 28px; 
    font-weight: 700; 
    letter-spacing: 1px; 
  }
  .header p { 
    margin: 5px 0 0; 
    font-size: 14px; 
    opacity: 0.9; 
    color: ${TEBC_COLORS.secondary}; 
  }
  .content { 
    padding: 40px 30px; 
  }
  .content h2 { 
    margin-top: 0; 
    color: ${TEBC_COLORS.dark}; 
    font-size: 22px;
  }
  .button { 
    display: inline-block; 
    background-color: ${TEBC_COLORS.primary}; 
    color: ${TEBC_COLORS.white}; 
    padding: 12px 24px; 
    text-decoration: none; 
    border-radius: 4px; 
    font-weight: 600; 
    margin: 20px 0; 
  }
  .button:hover { 
    background-color: #8B0000; 
  }
  .footer { 
    background-color: ${TEBC_COLORS.dark}; 
    padding: 30px 20px; 
    text-align: center; 
    font-size: 12px; 
    color: #999; 
  }
  .footer a { 
    color: ${TEBC_COLORS.secondary}; 
    text-decoration: none; 
  }
  .footer a:hover { 
    text-decoration: underline; 
  }
  .divider { 
    height: 1px; 
    background-color: ${TEBC_COLORS.lightGray}; 
    margin: 20px 0; 
  }
  .alert-success {
    background-color: #d4edda;
    border: 1px solid #c3e6cb;
    color: #155724;
    padding: 15px;
    border-radius: 4px;
    margin: 20px 0;
  }
  .alert-danger {
    background-color: #f8d7da;
    border: 1px solid #f5c6cb;
    color: #721c24;
    padding: 15px;
    border-radius: 4px;
    margin: 20px 0;
  }
  .alert-info {
    background-color: #d1ecf1;
    border: 1px solid #bee5eb;
    color: #0c5460;
    padding: 15px;
    border-radius: 4px;
    margin: 20px 0;
  }
  .details-table {
    width: 100%;
    border-collapse: collapse;
    margin: 20px 0;
  }
  .details-table td {
    padding: 10px;
    border-bottom: 1px solid ${TEBC_COLORS.lightGray};
  }
  .details-table td:first-child {
    font-weight: bold;
    width: 40%;
    color: ${TEBC_COLORS.dark};
  }
  @media (max-width: 600px) {
    .container { border-radius: 0; }
    .content { padding: 25px 15px; }
    .header { padding: 20px 15px; }
    .header h1 { font-size: 24px; }
  }
`;

const createEmailLayout = (title, content) => `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta http-equiv="X-UA-Compatible" content="ie=edge">
  <title>TEBC - ${title}</title>
  <style>${BASE_STYLES}</style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>TEBC</h1>
      <p>The Exclusive Broker Club</p>
    </div>
    <div class="content">
      <h2>${title}</h2>
      ${content}
    </div>
    <div class="footer">
      <p style="margin-bottom: 15px;">
        <strong>The Exclusive Broker Club</strong><br>
        Ras Al Khaimah, United Arab Emirates
      </p>
      <p style="margin-bottom: 15px;">
        <a href="mailto:admin@tebc.ae">admin@tebc.ae</a> | 
        <a href="https://www.instagram.com/tebc.ae" target="_blank">Instagram</a> | 
        <a href="https://tebc.ae" target="_blank">Website</a>
      </p>
      <p style="margin: 0;">&copy; ${new Date().getFullYear()} TEBC. All rights reserved.</p>
    </div>
  </div>
</body>
</html>
`;

export const getOTPEmailTemplate = (otpCode, expiryMinutes = 10) => {
  const content = `
    <p>Hello,</p>
    <p>Your verification code for The Exclusive Broker Club is:</p>
    <div style="text-align: center; margin: 30px 0;">
      <div style="display: inline-block; background-color: ${TEBC_COLORS.light}; padding: 15px 30px; font-size: 32px; font-weight: bold; letter-spacing: 5px; border-radius: 8px; border: 1px solid ${TEBC_COLORS.lightGray}; color: ${TEBC_COLORS.text};">
        ${otpCode}
      </div>
    </div>
    <p>This code will expire in <strong>${expiryMinutes} minutes</strong>.</p>
    <p>If you didn't request this code, please ignore this email.</p>
  `;
  return createEmailLayout('Verification Code', content);
};

export const getOTPLoginEmailTemplate = (otpCode, expiryMinutes = 10) => {
  const content = `
    <p>Hello,</p>
    <p>You are attempting to log in to The Exclusive Broker Club.</p>
    <p>Please use the following code to complete your login:</p>
    <div style="text-align: center; margin: 30px 0;">
      <div style="display: inline-block; background-color: ${TEBC_COLORS.light}; padding: 15px 30px; font-size: 32px; font-weight: bold; letter-spacing: 5px; border-radius: 8px; border: 1px solid ${TEBC_COLORS.lightGray}; color: ${TEBC_COLORS.text};">
        ${otpCode}
      </div>
    </div>
    <p>This code is valid for <strong>${expiryMinutes} minutes</strong>.</p>
    <p>If you did not attempt to log in, please contact support immediately.</p>
  `;
  return createEmailLayout('Login Verification', content);
};

export const getWelcomeEmailTemplate = (userName, userType) => {
  const typeLabel = userType === 'broker' ? 'Broker Partner' : 'Member';
  const content = `
    <p>Dear ${userName},</p>
    <p>Welcome to <strong>The Exclusive Broker Club</strong>! We are thrilled to have you join us as a ${typeLabel}.</p>
    <p>Your account has been successfully created. You now have access to our exclusive network and premium services.</p>
    <div style="text-align: center; margin: 30px 0;">
      <a href="https://tebc.ae/login" class="button">Access Your Dashboard</a>
    </div>
    <p>Here's what you can do next:</p>
    <ul>
      <li>Complete your profile</li>
      <li>Explore exclusive listings</li>
      <li>Connect with verified partners</li>
    </ul>
    <p>We look forward to your success with TEBC.</p>
  `;
  return createEmailLayout('Welcome to TEBC', content);
};

export const getPasswordResetEmailTemplate = (resetLink, expiryMinutes = 30) => {
  const content = `
    <p>Hello,</p>
    <p>We received a request to reset the password for your TEBC account.</p>
    <div style="text-align: center; margin: 30px 0;">
      <a href="${resetLink}" class="button">Reset Password</a>
    </div>
    <p>Or copy and paste this link into your browser:</p>
    <p style="font-size: 12px; color: ${TEBC_COLORS.gray}; word-break: break-all;">${resetLink}</p>
    <p>This link will expire in <strong>${expiryMinutes} minutes</strong>.</p>
    <div class="divider"></div>
    <p style="font-size: 13px; color: ${TEBC_COLORS.gray};">
      If you didn't ask to reset your password, you can safely ignore this email.
    </p>
  `;
  return createEmailLayout('Password Reset Request', content);
};

export const getPaymentConfirmationEmailTemplate = (productName, amount, subscriptionEndDate) => {
  const content = `
    <p>Hello,</p>
    <p>Thank you for your payment! Your subscription has been activated.</p>
    
    <div style="background-color: ${TEBC_COLORS.light}; padding: 20px; margin: 25px 0; border-radius: 4px;">
      <p style="margin: 0 0 10px 0;"><strong>Subscription Details:</strong></p>
      <p style="margin: 5px 0;"><strong>Plan:</strong> ${productName}</p>
      <p style="margin: 5px 0;"><strong>Amount:</strong> $${(amount / 100).toFixed(2)}</strong></p>
      <p style="margin: 5px 0;"><strong>Valid Until:</strong> ${new Date(subscriptionEndDate).toLocaleDateString()}</p>
    </div>
    
    <p>You can now access all premium features. Visit your dashboard to get started.</p>
    <div style="text-align: center; margin: 30px 0;">
      <a href="https://tebc.ae/dashboard" class="button">Go to Dashboard</a>
    </div>
  `;
  return createEmailLayout('Payment Confirmation', content);
};

export const getCancellationConfirmationEmailTemplate = (subscriptionType) => {
  const subType = subscriptionType === 'buyer_premium' ? 'Buyer Premium' : 'Broker Monthly';
  const content = `
    <p>Hello,</p>
    <p>Your TEBC ${subType} subscription has been cancelled.</p>
    
    <div style="background-color: ${TEBC_COLORS.light}; padding: 20px; margin: 25px 0; border-radius: 4px;">
      <p style="margin: 0;"><strong>Cancellation Details:</strong></p>
      <p style="margin: 5px 0;">Your access to premium features will end at the end of your current billing period.</p>
    </div>
    
    <p>You can reactivate your subscription anytime in your account settings.</p>
    <div style="text-align: center; margin: 30px 0;">
      <a href="https://tebc.ae/subscriptions" class="button">Manage Subscriptions</a>
    </div>
    
    <p style="font-size: 13px; color: ${TEBC_COLORS.gray};">
      If you have any questions or would like to provide feedback, please contact us at <a href="mailto:admin@tebc.ae" style="color: ${TEBC_COLORS.primary};">admin@tebc.ae</a>.
    </p>
  `;
  return createEmailLayout('Subscription Cancelled', content);
};

export const getBrokerVerificationApprovalEmailTemplate = (brokerName, verificationId) => {
  const content = `
    <p>السلام عليكم ورحمة الله وبركاته,</p>
    <p>Dear ${brokerName},</p>
    
    <div class="alert-success">
      <p style="margin: 0; font-weight: bold;">✓ تمت الموافقة على طلب التوثيق</p>
      <p style="margin: 5px 0 0 0; font-size: 14px;">Your verification request has been approved!</p>
    </div>
    
    <p>We are pleased to inform you that your broker verification request has been <strong>approved</strong>.</p>
    
    <div style="background-color: ${TEBC_COLORS.light}; padding: 20px; margin: 25px 0; border-radius: 4px;">
      <p style="margin: 0 0 10px 0;"><strong>Verification Details:</strong></p>
      <p style="margin: 5px 0;"><strong>Verification ID:</strong> ${verificationId}</p>
      <p style="margin: 5px 0;"><strong>Status:</strong> Approved ✓</p>
      <p style="margin: 5px 0;"><strong>Date:</strong> ${new Date().toLocaleDateString()}</p>
    </div>
    
    <p>You can now access all broker features and benefits on the TEBC platform. Your verified status will be displayed on your profile.</p>
    
    <div style="text-align: center; margin: 30px 0;">
      <a href="https://tebc.ae/dashboard" class="button">Access Your Dashboard</a>
    </div>
    
    <p>If you have any questions or need assistance, please don't hesitate to contact our support team.</p>
    
    <p>Best regards,<br><strong>The Exclusive Broker Club Team</strong></p>
  `;
  return createEmailLayout('تمت الموافقة على طلب التوثيق', content);
};

export const getBrokerVerificationRejectionEmailTemplate = (brokerName, verificationId, rejectionReason) => {
  const content = `
    <p>السلام عليكم ورحمة الله وبركاته,</p>
    <p>Dear ${brokerName},</p>
    
    <div class="alert-danger">
      <p style="margin: 0; font-weight: bold;">✗ تم رفض طلب التوثيق</p>
      <p style="margin: 5px 0 0 0; font-size: 14px;">Your verification request has been declined.</p>
    </div>
    
    <p>Thank you for submitting your broker verification request. After careful review, we regret to inform you that your request has been <strong>declined</strong>.</p>
    
    <div style="background-color: ${TEBC_COLORS.light}; padding: 20px; margin: 25px 0; border-radius: 4px;">
      <p style="margin: 0 0 10px 0;"><strong>Verification Details:</strong></p>
      <p style="margin: 5px 0;"><strong>Verification ID:</strong> ${verificationId}</p>
      <p style="margin: 5px 0;"><strong>Status:</strong> Declined</p>
      <p style="margin: 5px 0;"><strong>Date:</strong> ${new Date().toLocaleDateString()}</p>
    </div>
    
    <div style="background-color: #fff3cd; border: 1px solid #ffc107; color: #856404; padding: 15px; border-radius: 4px; margin: 20px 0;">
      <p style="margin: 0 0 10px 0;"><strong>Reason for Rejection:</strong></p>
      <p style="margin: 0;">${rejectionReason}</p>
    </div>
    
    <p>If you believe this decision was made in error or if you have additional information to provide, please contact our support team. You may resubmit your verification request after addressing the concerns mentioned above.</p>
    
    <div style="text-align: center; margin: 30px 0;">
      <a href="https://tebc.ae/support" class="button">Contact Support</a>
    </div>
    
    <p>We appreciate your interest in joining TEBC and hope to work with you in the future.</p>
    
    <p>Best regards,<br><strong>The Exclusive Broker Club Team</strong></p>
  `;
  return createEmailLayout('تم رفض طلب التوثيق', content);
};

export const getBrokerRegistrationConfirmationEmailTemplate = (firstName, companyName, verificationId) => {
  const content = `
    <p>السلام عليكم ورحمة الله وبركاته,</p>
    <p>Dear ${firstName},</p>
    
    <div class="alert-success">
      <p style="margin: 0; font-weight: bold;">✓ تم استقبال طلب التسجيل</p>
      <p style="margin: 5px 0 0 0; font-size: 14px;">Your registration request has been received!</p>
    </div>
    
    <p>Thank you for registering with <strong>The Exclusive Broker Club</strong>. We are excited to have you join our network of professional brokers.</p>
    
    <p>Your registration request has been successfully submitted and is now under review. Our team will carefully evaluate your application and verify the documents you provided.</p>
    
    <div style="background-color: ${TEBC_COLORS.light}; padding: 20px; margin: 25px 0; border-radius: 4px;">
      <p style="margin: 0 0 10px 0;"><strong>Registration Details:</strong></p>
      <table class="details-table">
        <tr>
          <td>Name:</td>
          <td>${firstName}</td>
        </tr>
        <tr>
          <td>Company:</td>
          <td>${companyName}</td>
        </tr>
        <tr>
          <td>Verification ID:</td>
          <td>${verificationId}</td>
        </tr>
        <tr>
          <td>Status:</td>
          <td><strong>Pending Review</strong></td>
        </tr>
        <tr>
          <td>Submitted:</td>
          <td>${new Date().toLocaleDateString()}</td>
        </tr>
      </table>
    </div>
    
    <div class="alert-info">
      <p style="margin: 0;"><strong>What happens next?</strong></p>
      <p style="margin: 5px 0 0 0;">Our verification team will review your application within 3-5 business days. You will receive an email notification once your verification is complete.</p>
    </div>
    
    <p><strong>In the meantime, you can:</strong></p>
    <ul>
      <li>Complete your profile information</li>
      <li>Explore the TEBC platform</li>
      <li>Review our broker guidelines and policies</li>
    </ul>
    
    <p>If you have any questions or need to update your information, please don't hesitate to contact our support team at <a href="mailto:admin@tebc.ae" style="color: ${TEBC_COLORS.primary};">admin@tebc.ae</a>.</p>
    
    <p>Best regards,<br><strong>The Exclusive Broker Club Team</strong></p>
  `;
  return createEmailLayout('تم استقبال طلب التسجيل / Registration Request Received', content);
};

export const getBrokerRegistrationNotificationEmailTemplate = (brokerData) => {
  const content = `
    <p>A new broker registration request has been submitted and requires verification.</p>
    
    <div style="background-color: ${TEBC_COLORS.light}; padding: 20px; margin: 25px 0; border-radius: 4px;">
      <p style="margin: 0 0 15px 0;"><strong>Broker Information:</strong></p>
      <table class="details-table">
        <tr>
          <td>Name:</td>
          <td>${brokerData.firstName} ${brokerData.lastName}</td>
        </tr>
        <tr>
          <td>Email:</td>
          <td><a href="mailto:${brokerData.email}" style="color: ${TEBC_COLORS.primary};">${brokerData.email}</a></td>
        </tr>
        <tr>
          <td>Phone:</td>
          <td>${brokerData.phone}</td>
        </tr>
        <tr>
          <td>Company:</td>
          <td>${brokerData.companyName}</td>
        </tr>
        <tr>
          <td>Registration Number:</td>
          <td>${brokerData.companyRegistrationNumber}</td>
        </tr>
        <tr>
          <td>Experience:</td>
          <td>${brokerData.yearsOfExperience} years</td>
        </tr>
        <tr>
          <td>Specialization:</td>
          <td>${brokerData.specialization}</td>
        </tr>
        <tr>
          <td>Bio:</td>
          <td>${brokerData.bio}</td>
        </tr>
        <tr>
          <td>User ID:</td>
          <td><code style="background-color: #f0f0f0; padding: 2px 6px; border-radius: 3px;">${brokerData.userId}</code></td>
        </tr>
        <tr>
          <td>Verification ID:</td>
          <td><code style="background-color: #f0f0f0; padding: 2px 6px; border-radius: 3px;">${brokerData.verificationId}</code></td>
        </tr>
        <tr>
          <td>Submitted:</td>
          <td>${new Date().toLocaleDateString()} ${new Date().toLocaleTimeString()}</td>
        </tr>
      </table>
    </div>
    
    <div style="text-align: center; margin: 30px 0;">
      <a href="https://tebc.ae/admin/verifications/${brokerData.verificationId}" class="button">Review Application</a>
    </div>
    
    <p><strong>Action Required:</strong> Please review the submitted documents and verify the broker's information. You can approve or reject the application from the admin dashboard.</p>
    
    <p style="font-size: 13px; color: ${TEBC_COLORS.gray}; margin-top: 30px;">
      This is an automated notification. Please do not reply to this email.
    </p>
  `;
  return createEmailLayout('طلب تسجيل وسيط جديد / New Broker Registration Request', content);
};