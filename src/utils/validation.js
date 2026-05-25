const validateEmail = (email) => {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
};

const validatePhone = (phone) => {
  const vnRegex = /^(0|\+84)[0-9]{9}$/;
  return vnRegex.test(phone.replace(/\s/g, ''));
};

const validatePassword = (password) => {
  // Minimum 8 characters, at least one uppercase, one lowercase, one number
  const passwordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)[a-zA-Z\d@$!%*?&]{8,}$/;
  return passwordRegex.test(password);
};

const validateRequired = (fields, data) => {
  const missing = [];
  fields.forEach(field => {
    if (!data[field] || data[field].toString().trim() === '') {
      missing.push(field);
    }
  });
  return missing.length === 0 ? null : missing;
};

const validateRole = (role) => {
  const validRoles = ['CUSTOMER', 'BARBER', 'ADMIN'];
  return validRoles.includes(role);
};

const validateStatus = (status) => {
  const validStatuses = ['ACTIVE', 'LOCKED'];
  return validStatuses.includes(status);
};

module.exports = {
  validateEmail,
  validatePhone,
  validatePassword,
  validateRequired,
  validateRole,
  validateStatus
};
