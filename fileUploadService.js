/**
 * File Upload Service
 * Handles file validation and upload for broker registration
 */

import fs from 'fs';
import path from 'path';
import { v4 as uuidv4 } from 'uuid';

const ALLOWED_FILE_TYPES = {
  'image/jpeg': ['.jpg', '.jpeg'],
  'image/png': ['.png'],
  'application/pdf': ['.pdf'],
  'image/webp': ['.webp']
};

const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB
const UPLOAD_DIR = process.env.UPLOAD_DIR || './uploads/broker-documents';

// Ensure upload directory exists
const ensureUploadDir = () => {
  if (!fs.existsSync(UPLOAD_DIR)) {
    fs.mkdirSync(UPLOAD_DIR, { recursive: true });
  }
};

ensureUploadDir();

export const fileUploadService = {
  /**
   * Validate broker file uploads
   * @param {Object} files - Multer files object
   * @returns {Object} - { isValid: boolean, errors: string[] }
   */
  validateBrokerFiles: (files) => {
    const errors = [];

    if (!files) {
      errors.push('No files uploaded');
      return { isValid: false, errors };
    }

    // Check for required files
    if (!files.commercialLicense || files.commercialLicense.length === 0) {
      errors.push('Commercial License is required');
    }

    if (!files.uaeId || files.uaeId.length === 0) {
      errors.push('UAE ID is required');
    }

    // Validate each file
    const allFiles = [
      ...(files.commercialLicense || []),
      ...(files.uaeId || [])
    ];

    for (const file of allFiles) {
      // Check file size
      if (file.size > MAX_FILE_SIZE) {
        errors.push(`${file.originalname} exceeds maximum file size of 10MB`);
      }

      // Check file type
      if (!ALLOWED_FILE_TYPES[file.mimetype]) {
        errors.push(`${file.originalname} has unsupported file type. Allowed: JPEG, PNG, PDF, WebP`);
      }
    }

    return {
      isValid: errors.length === 0,
      errors
    };
  },

  /**
   * Upload broker file to storage
   * @param {Object} file - Multer file object
   * @param {string} userId - User ID
   * @param {string} fileType - Type of file (commercial_license, uae_id)
   * @returns {Promise<Object>} - { success: boolean, fileUrl?: string, error?: string }
   */
  uploadBrokerFile: async (file, userId, fileType) => {
    try {
      if (!file) {
        return { success: false, error: 'No file provided' };
      }

      // Validate file
      if (file.size > MAX_FILE_SIZE) {
        return { success: false, error: `File exceeds maximum size of 10MB` };
      }

      if (!ALLOWED_FILE_TYPES[file.mimetype]) {
        return { success: false, error: `File type ${file.mimetype} is not allowed` };
      }

      // Generate unique filename
      const fileExtension = path.extname(file.originalname);
      const fileName = `${userId}_${fileType}_${uuidv4()}${fileExtension}`;
      const filePath = path.join(UPLOAD_DIR, fileName);

      // Write file to disk
      fs.writeFileSync(filePath, file.buffer);

      // Generate file URL (relative path for now, can be updated to CDN URL)
      const fileUrl = `/uploads/broker-documents/${fileName}`;

      console.log(`✓ File uploaded successfully (${fileType}: ${fileName})`);

      return {
        success: true,
        fileUrl: fileUrl,
        fileName: fileName,
        filePath: filePath
      };
    } catch (error) {
      console.error('File upload error:', error.message);
      return { success: false, error: error.message };
    }
  },

  /**
   * Delete uploaded file
   * @param {string} filePath - File path
   * @returns {boolean}
   */
  deleteFile: (filePath) => {
    try {
      if (fs.existsSync(filePath)) {
        fs.unlinkSync(filePath);
        console.log(`✓ File deleted (${filePath})`);
        return true;
      }
      return false;
    } catch (error) {
      console.error('File deletion error:', error.message);
      return false;
    }
  },

  /**
   * Get file from storage
   * @param {string} fileName - File name
   * @returns {Buffer|null}
   */
  getFile: (fileName) => {
    try {
      const filePath = path.join(UPLOAD_DIR, fileName);
      if (fs.existsSync(filePath)) {
        return fs.readFileSync(filePath);
      }
      return null;
    } catch (error) {
      console.error('File read error:', error.message);
      return null;
    }
  }
};