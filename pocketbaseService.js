/**
 * PocketBase Service
 * Handles all PocketBase database operations
 */

import PocketBase from 'pocketbase';

let pb = null;
let adminAuthAttempted = false;

/**
 * Initialize PocketBase client
 */
const initializePocketBase = () => {
  try {
    const pbUrl = process.env.POCKETBASE_URL || 'http://localhost:8090';
    pb = new PocketBase(pbUrl);
    // Disable auto-cancellation for all requests globally to prevent race conditions
    pb.autoCancellation(false);
    console.log(`✓ PocketBase service initialized (${pbUrl})`);
    return true;
  } catch (error) {
    console.error('✗ PocketBase initialization failed:', error.message);
    return false;
  }
};

/**
 * Attempt admin authentication
 */
const attemptAdminAuth = async () => {
  if (adminAuthAttempted) return;
  adminAuthAttempted = true;

  try {
    const adminEmail = process.env.POCKETBASE_ADMIN_EMAIL;
    const adminPassword = process.env.POCKETBASE_ADMIN_PASSWORD;

    if (!adminEmail || !adminPassword) {
      console.log('ℹ Admin auth not available, using public access');
      return false;
    }

    await pb.admins.authWithPassword(adminEmail, adminPassword);
    console.log('✓ PocketBase admin authentication successful');
    return true;
  } catch (error) {
    console.log('ℹ Admin auth not available, using public access');
    return false;
  }
};

/**
 * Generate secure random password
 * @param {number} length - Password length (default 32)
 * @returns {string} - Secure random password
 */
const generateSecurePassword = (length = 32) => {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789!@#$%^&*';
  let password = '';
  const array = new Uint8Array(length);
  crypto.getRandomValues(array);
  for (let i = 0; i < length; i++) {
    password += chars[array[i] % chars.length];
  }
  return password;
};

// Initialize on module load
initializePocketBase();

export const pocketbaseService = {
  /**
   * Check if email already exists in users collection
   * @param {string} email - Email to check
   * @returns {Promise<boolean>}
   */
  checkEmailExists: async (email) => {
    try {
      if (!pb) {
        console.error('PocketBase not initialized');
        return false;
      }

      const normalizedEmail = email.toLowerCase().trim();
      console.log(`[PocketBase] Checking if email exists: ${normalizedEmail}`);
      
      const records = await pb.collection('users').getFullList({
        filter: `email = "${normalizedEmail}"`
      });
      
      const exists = records.length > 0;
      console.log(`[PocketBase] Email exists check result: ${exists}`);
      
      return exists;
    } catch (error) {
      console.error('Error checking email existence:', error.message);
      // If there's an error checking, assume email doesn't exist to allow registration attempt
      // PocketBase will catch duplicate on creation
      return false;
    }
  },

  /**
   * Check if username already exists in users collection
   * @param {string} username - Username to check
   * @returns {Promise<boolean>}
   */
  checkUsernameExists: async (username) => {
    try {
      if (!pb) {
        console.error('PocketBase not initialized');
        return false;
      }

      const records = await pb.collection('users').getFullList({
        filter: `username = "${username}"`
      });
      return records.length > 0;
    } catch (error) {
      console.error('Error checking username existence:', error.message);
      return false;
    }
  },

  /**
   * Create a new broker user in PocketBase
   * @param {string} email - User email
   * @param {string} firstName - First name
   * @param {string} lastName - Last name
   * @param {string} username - Username
   * @param {string} password - Password
   * @returns {Promise<Object>} - { success: boolean, user?: Object, error?: string }
   */
  createBrokerUser: async (email, firstName, lastName, username, password) => {
    try {
      if (!pb) {
        throw new Error('PocketBase not initialized');
      }

      const normalizedEmail = email.toLowerCase().trim();
      const fullName = `${firstName} ${lastName}`.trim();

      console.log('[PocketBase] Creating user with:');
      console.log(`  - Email: ${normalizedEmail}`);
      console.log(`  - Username: ${username}`);
      console.log(`  - Full Name: ${fullName}`);
      console.log(`  - First Name: ${firstName}`);
      console.log(`  - Last Name: ${lastName}`);

      // Create user with both 'name' and 'fullName' fields to ensure compatibility
      const userData = {
        email: normalizedEmail,
        username: username,
        password: password,
        passwordConfirm: password,
        verified: false,
        emailVisibility: true,
        name: fullName,
        fullName: fullName,
        firstName: firstName,
        lastName: lastName,
        role: 'broker',
        userType: 'broker'
      };

      console.log('[PocketBase] User data to be created:', JSON.stringify(userData, null, 2));

      const user = await pb.collection('users').create(userData);

      console.log(`✓ [PocketBase] User created successfully (ID: ${user.id})`);
      console.log(`  - Created user object:`, JSON.stringify(user, null, 2));
      return { success: true, user };
    } catch (error) {
      console.error(`✗ [PocketBase] Error creating user:`, error.message);
      
      // Extract error details
      let errorMessage = error.message;
      let isValidationError = false;
      
      if (error.response && error.response.data) {
        console.error('[PocketBase] Error details:', JSON.stringify(error.response.data, null, 2));
        
        // Check for validation_not_unique error (duplicate email)
        if (error.response.data.data && error.response.data.data.email) {
          const emailError = error.response.data.data.email;
          if (emailError.code === 'validation_not_unique') {
            isValidationError = true;
            errorMessage = 'Email already registered';
          }
        }
      }
      
      return { 
        success: false, 
        error: errorMessage,
        isValidationError: isValidationError
      };
    }
  },

  /**
   * Create broker verification record using FormData
   * @param {FormData} formData - FormData with all fields and files
   * @param {string} userId - User ID
   * @returns {Promise<Object>} - { success: boolean, record?: Object, error?: string }
   */
  createBrokerVerificationWithFormData: async (formData, userId) => {
    try {
      if (!pb) {
        throw new Error('PocketBase not initialized');
      }

      console.log('[PocketBase] Creating broker verification record...');
      console.log(`  - User ID: ${userId}`);
      console.log(`  - Status: pending`);

      const record = await pb.collection('broker_verification').create(formData);

      console.log(`✓ [PocketBase] Verification record created (ID: ${record.id})`);
      return { success: true, record };
    } catch (error) {
      console.error(`✗ [PocketBase] Error creating verification record:`, error.message);
      if (error.response && error.response.data) {
        console.error('[PocketBase] Error details:', JSON.stringify(error.response.data, null, 2));
      }
      return { success: false, error: error.message };
    }
  },

  /**
   * Get PocketBase instance (for direct access if needed)
   */
  getInstance: () => pb,

  /**
   * Check if PocketBase is initialized
   */
  isInitialized: () => pb !== null
};