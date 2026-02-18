
/**
 * Broker validation utilities
 * Validates all broker registration inputs with FLEXIBLE patterns
 */

const VALIDATION_RULES = {
  firstName: { required: true, minLength: 2 },
  lastName: { required: true, minLength: 2 },
  email: { required: true, pattern: /^[^\s@]+@[^\s@]+\.[^\s@]+$/ },
  phone: { required: true, minLength: 7 },
  companyName: { required: true, minLength: 2 },
  companyRegistration: { required: true, minLength: 1 }, // Text field
  yearsOfExperience: { required: true, minValue: 0 },
  specialization: { required: true, minLength: 2 },
  bio: { required: false, maxLength: 1000 } // Optional
};

export const brokerValidation = {
  validateRegistrationInput: (data) => {
    const errors = [];
    
    // Helper to check required
    const checkRequired = (field, label) => {
      if (!data[field] || (typeof data[field] === 'string' && !data[field].trim())) {
        errors.push(`${label} is required`);
        return false;
      }
      return true;
    };

    // Validate Text Fields
    if (checkRequired('firstName', 'First Name')) {
      if (data.firstName.length < VALIDATION_RULES.firstName.minLength) errors.push('First Name too short');
    }
    if (checkRequired('lastName', 'Last Name')) {
      if (data.lastName.length < VALIDATION_RULES.lastName.minLength) errors.push('Last Name too short');
    }
    if (checkRequired('email', 'Email')) {
      if (!VALIDATION_RULES.email.pattern.test(data.email)) errors.push('Invalid email format');
    }
    if (checkRequired('phone', 'Phone')) {
      if (data.phone.length < VALIDATION_RULES.phone.minLength) errors.push('Phone number too short');
    }
    checkRequired('companyName', 'Company Name');
    checkRequired('companyRegistration', 'Company Registration Number');
    checkRequired('specialization', 'Specialization');
    
    if (data.yearsOfExperience === undefined || data.yearsOfExperience === null || data.yearsOfExperience === '') {
      errors.push('Years of Experience is required');
    } else if (isNaN(Number(data.yearsOfExperience))) {
      errors.push('Years of Experience must be a number');
    }

    return {
      isValid: errors.length === 0,
      errors
    };
  }
};
