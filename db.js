// In-memory database for OTP and user management
// In production, replace with actual database (MongoDB, PostgreSQL, etc.)

const otpStore = new Map();
const userStore = new Map();
const sessionStore = new Map();
const rateLimitStore = new Map();

export const db = {
  // OTP Operations
  saveOTP: (otpId, data) => {
    otpStore.set(otpId, {
      ...data,
      createdAt: Date.now(),
      attempts: 0,
      locked: false
    });
  },

  getOTP: (otpId) => {
    return otpStore.get(otpId);
  },

  deleteOTP: (otpId) => {
    otpStore.delete(otpId);
  },

  updateOTPAttempts: (otpId, attempts) => {
    const otp = otpStore.get(otpId);
    if (otp) {
      otp.attempts = attempts;
      if (attempts >= 5) {
        otp.locked = true;
      }
    }
  },

  // User Operations
  saveUser: (userId, userData) => {
    userStore.set(userId, {
      ...userData,
      createdAt: userData.createdAt || Date.now(),
      updatedAt: Date.now()
    });
  },

  getUser: (userId) => {
    return userStore.get(userId);
  },

  getUserByEmail: (email) => {
    for (const user of userStore.values()) {
      if (user.email === email) return user;
    }
    return null;
  },

  getUserByPhone: (phone) => {
    for (const user of userStore.values()) {
      if (user.phone === phone) return user;
    }
    return null;
  },

  updateUser: (userId, updates) => {
    const user = userStore.get(userId);
    if (user) {
      userStore.set(userId, { ...user, ...updates, updatedAt: Date.now() });
      return userStore.get(userId);
    }
    return null;
  },

  // Session Operations
  saveSession: (sessionId, data) => {
    sessionStore.set(sessionId, {
      ...data,
      createdAt: Date.now()
    });
  },

  getSession: (sessionId) => {
    return sessionStore.get(sessionId);
  },

  updateSession: (sessionId, updates) => {
    const session = sessionStore.get(sessionId);
    if (session) {
      sessionStore.set(sessionId, { ...session, ...updates });
      return sessionStore.get(sessionId);
    }
    return null;
  },

  // Rate Limiting
  checkRateLimit: (key, maxRequests = 3, windowMs = 3600000) => {
    const now = Date.now();
    const record = rateLimitStore.get(key) || { requests: [], locked: false };

    // Clean old requests outside the window
    record.requests = record.requests.filter(time => now - time < windowMs);

    if (record.requests.length >= maxRequests) {
      record.locked = true;
      rateLimitStore.set(key, record);
      return false;
    }

    record.requests.push(now);
    rateLimitStore.set(key, record);
    return true;
  },

  resetRateLimit: (key) => {
    rateLimitStore.delete(key);
  }
};
