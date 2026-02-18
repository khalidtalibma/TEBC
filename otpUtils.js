import { v4 as uuidv4 } from 'uuid';

export const otpUtils = {
  generateOTP: () => {
    return Math.floor(100000 + Math.random() * 900000).toString();
  },

  generateOTPId: () => {
    return uuidv4();
  },

  isOTPExpired: (createdAt, expiryMinutes = 10) => {
    const now = Date.now();
    const expiryTime = createdAt + (expiryMinutes * 60 * 1000);
    return now > expiryTime;
  },

  getExpiryTime: (expiryMinutes = 10) => {
    return expiryMinutes * 60; // Return in seconds
  }
};
