import express from 'express';
import multer from 'multer';
import { pocketbaseService } from '../services/pocketbaseService.js';
import FormData from 'form-data';
import fs from 'fs';

const router = express.Router();
const upload = multer({ storage: multer.memoryStorage() });

/**
 * POST /broker/register
 * Complete broker registration with user creation and verification
 */
router.post('/register', upload.fields([
  { name: 'businessLicense', maxCount: 1 },
  { name: 'identityDocument', maxCount: 1 },
  { name: 'companyRegistration', maxCount: 1 },
  { name: 'bankStatement', maxCount: 1 }
]), async (req, res) => {
  console.log('\n========== BROKER REGISTRATION REQUEST ==========');
  
  try {
    // STEP 1: Log request details
    console.log('[Step 1] Request received');
    console.log('Body:', req.body);
    console.log('Files:', req.files ? Object.keys(req.files) : 'None');

    const {
      firstName,
      lastName,
      email,
      phone,
      companyName,
      companyRegistrationNumber,
      yearsOfExperience,
      specialization,
      bio
    } = req.body;

    // STEP 2: Validate required text fields
    const requiredFields = {
      firstName,
      lastName,
      email,
      phone,
      companyName,
      companyRegistrationNumber,
      yearsOfExperience,
      specialization
    };

    const missingFields = [];
    for (const [key, value] of Object.entries(requiredFields)) {
      if (!value || (typeof value === 'string' && !value.trim())) {
        missingFields.push(key);
      }
    }

    if (missingFields.length > 0) {
      console.error('✗ Missing required text fields:', missingFields);
      return res.status(400).json({
        success: false,
        error: `Missing required fields: ${missingFields.join(', ')}`
      });
    }

    // STEP 3: Validate required files
    const requiredFiles = ['businessLicense', 'identityDocument', 'companyRegistration', 'bankStatement'];
    const missingFiles = requiredFiles.filter(f => !req.files || !req.files[f] || !req.files[f][0]);
    
    if (missingFiles.length > 0) {
      console.error('✗ Missing required files:', missingFiles);
      return res.status(400).json({
        success: false,
        error: `Missing required files: ${missingFiles.join(', ')}`
      });
    }

    // STEP 4: Check if email already exists
    const normalizedEmail = email.toLowerCase().trim();
    console.log('[Step 4] Checking if email already exists...');
    console.log(`  - Email: "${normalizedEmail}"`);
    
    const emailExists = await pocketbaseService.checkEmailExists(normalizedEmail);
    if (emailExists) {
      console.error('✗ Email already registered:', normalizedEmail);
      return res.status(409).json({
        success: false,
        error: 'Email already registered',
        message: 'This email address is already associated with an existing account. Please use a different email or log in to your existing account.'
      });
    }
    console.log('✓ Email is available');

    // STEP 5: Generate credentials
    const baseUsername = normalizedEmail.split('@')[0].replace(/[^a-zA-Z0-9]/g, '').toLowerCase();
    const username = `${baseUsername}${Math.floor(Math.random() * 1000)}`;
    const password = Math.random().toString(36).slice(-16) + Math.random().toString(36).slice(-16);

    // STEP 6: Create user in PocketBase
    console.log('[Step 6] Creating user...');
    console.log(`  - First Name: "${firstName}"`);
    console.log(`  - Last Name: "${lastName}"`);
    console.log(`  - Email: "${normalizedEmail}"`);
    
    const userResult = await pocketbaseService.createBrokerUser(
      normalizedEmail,
      firstName.trim(),
      lastName.trim(),
      username,
      password
    );

    if (!userResult.success) {
      // Handle specific PocketBase validation errors
      if (userResult.error && userResult.error.includes('validation_not_unique')) {
        console.error('✗ Email validation error - email already exists in PocketBase');
        return res.status(409).json({
          success: false,
          error: 'Email already registered',
          message: 'This email address is already associated with an existing account. Please use a different email or log in to your existing account.'
        });
      }
      
      throw new Error(userResult.error || 'Failed to create user');
    }
    const userId = userResult.user.id;
    console.log(`✓ User created with ID: ${userId}`);

    // STEP 7: Prepare FormData for verification record
    console.log('[Step 7] Preparing verification record...');
    const formData = new FormData();
    
    formData.append('firstName', firstName.trim());
    formData.append('lastName', lastName.trim());
    formData.append('email', normalizedEmail);
    formData.append('phone', phone);
    formData.append('companyName', companyName);
    formData.append('companyRegistration', companyRegistrationNumber); // Map text field
    formData.append('yearsOfExperience', yearsOfExperience);
    formData.append('specialization', specialization);
    formData.append('bio', bio || '');
    formData.append('userId', userId);
    formData.append('status', 'pending');

    // Append files
    // Note: req.files[key][0].buffer is available because of memoryStorage
    const appendFile = (fieldName, targetName) => {
      const file = req.files[fieldName][0];
      formData.append(targetName, file.buffer, file.originalname);
    };

    appendFile('businessLicense', 'businessLicense');
    appendFile('identityDocument', 'uaeId'); // Map to uaeId in PB
    appendFile('companyRegistration', 'commercialLicense'); // Map file to commercialLicense in PB
    appendFile('bankStatement', 'bankStatement');

    // STEP 8: Create verification record
    const recordResult = await pocketbaseService.createBrokerVerificationWithFormData(formData, userId);

    if (!recordResult.success) {
      throw new Error(recordResult.error || 'Failed to create verification record');
    }

    console.log('✓ Registration successful');
    res.status(201).json({
      success: true,
      verificationId: recordResult.record.id,
      userId: userId,
      message: 'Application submitted successfully'
    });

  } catch (error) {
    console.error('✗ Registration failed:', error);
    
    // Handle specific error types
    if (error.message && error.message.includes('validation_not_unique')) {
      return res.status(409).json({
        success: false,
        error: 'Email already registered',
        message: 'This email address is already associated with an existing account. Please use a different email or log in to your existing account.'
      });
    }
    
    res.status(400).json({
      success: false,
      error: error.message || 'Internal server error'
    });
  }
});

export default router;