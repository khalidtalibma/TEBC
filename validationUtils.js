
// Email validation regex - simplified pattern
const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Phone validation regex - matches common phone formats
const phoneRegex = /^[\d\s()+-]+$/;

// URL validation regex
const urlRegex = /^https?:\/\/.+/;

// Alphanumeric validation
const alphanumericRegex = /^[a-zA-Z0-9]+$/;

function validateEmail(email) {
  return emailRegex.test(email);
}

function validatePhone(phone) {
  return phoneRegex.test(phone);
}

function validateUrl(url) {
  return urlRegex.test(url);
}

function validateAlphanumeric(str) {
  return alphanumericRegex.test(str);
}

function validateRequired(value) {
  return value !== null && value !== undefined && value !== '';
}

function validateMinLength(str, minLength) {
  return str && str.length >= minLength;
}

function validateMaxLength(str, maxLength) {
  return str && str.length <= maxLength;
}

function normalizeEmail(email) {
  return email.toLowerCase().trim();
}

function normalizePhone(phone) {
  return phone.replace(/\D/g, '');
}

function isValidEmail(email) {
  return validateEmail(email);
}

function isValidPhone(phone) {
  return validatePhone(phone);
}

function isValidOTPCode(code) {
  return /^\d{4,8}$/.test(code);
}

export const validationUtils = {
  validateEmail,
  validatePhone,
  validateUrl,
  validateAlphanumeric,
  validateRequired,
  validateMinLength,
  validateMaxLength,
  normalizeEmail,
  normalizePhone,
  isValidEmail,
  isValidPhone,
  isValidOTPCode
};
