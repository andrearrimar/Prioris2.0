/**
 * Form Validation Utilities
 *
 * Centralized validation functions for form fields.
 * Use these for consistent validation logic and error messages across the app.
 */

/**
 * Email validation
 * @param email - Email address to validate
 * @returns Error message if invalid, null if valid
 */
export function validateEmail(email: string): string | null {
  if (!email) {
    return 'Email is required';
  }

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(email)) {
    return 'Please enter a valid email address';
  }

  return null;
}

/**
 * Password validation
 * @param password - Password to validate
 * @param minLength - Minimum password length (default: 8)
 * @returns Error message if invalid, null if valid
 */
export function validatePassword(
  password: string,
  minLength: number = 8
): string | null {
  if (!password) {
    return 'Password is required';
  }

  if (password.length < minLength) {
    return `Password must be at least ${minLength} characters`;
  }

  return null;
}

/**
 * Generic required field validation
 * @param value - Value to validate
 * @param fieldName - Name of the field for error message
 * @returns Error message if invalid, null if valid
 */
export function validateRequired(value: string, fieldName: string): string | null {
  if (!value || !value.trim()) {
    return `${fieldName} is required`;
  }

  return null;
}

/**
 * Minimum length validation
 * @param value - Value to validate
 * @param min - Minimum length
 * @param fieldName - Name of the field for error message
 * @returns Error message if invalid, null if valid
 */
export function validateMinLength(
  value: string,
  min: number,
  fieldName: string
): string | null {
  if (!value) {
    return `${fieldName} is required`;
  }

  if (value.trim().length < min) {
    return `${fieldName} must be at least ${min} characters`;
  }

  return null;
}

/**
 * Maximum length validation
 * @param value - Value to validate
 * @param max - Maximum length
 * @param fieldName - Name of the field for error message
 * @returns Error message if invalid, null if valid
 */
export function validateMaxLength(
  value: string,
  max: number,
  fieldName: string
): string | null {
  if (value && value.length > max) {
    return `${fieldName} must be less than ${max} characters`;
  }

  return null;
}

/**
 * URL validation
 * @param url - URL to validate
 * @param required - Whether URL is required (default: true)
 * @returns Error message if invalid, null if valid
 */
export function validateUrl(url: string, required: boolean = true): string | null {
  if (!url) {
    return required ? 'URL is required' : null;
  }

  try {
    new URL(url);
    return null;
  } catch {
    return 'Please enter a valid URL';
  }
}

/**
 * Password confirmation validation
 * @param password - Original password
 * @param confirmPassword - Confirmation password
 * @returns Error message if they don't match, null if they match
 */
export function validatePasswordMatch(
  password: string,
  confirmPassword: string
): string | null {
  if (!confirmPassword) {
    return 'Please confirm your password';
  }

  if (password !== confirmPassword) {
    return 'Passwords do not match';
  }

  return null;
}

/**
 * Number validation
 * @param value - Value to validate
 * @param fieldName - Name of the field for error message
 * @returns Error message if invalid, null if valid
 */
export function validateNumber(value: string, fieldName: string): string | null {
  if (!value) {
    return `${fieldName} is required`;
  }

  if (isNaN(Number(value))) {
    return `${fieldName} must be a number`;
  }

  return null;
}

/**
 * Number range validation
 * @param value - Value to validate
 * @param min - Minimum value
 * @param max - Maximum value
 * @param fieldName - Name of the field for error message
 * @returns Error message if invalid, null if valid
 */
export function validateNumberRange(
  value: string,
  min: number,
  max: number,
  fieldName: string
): string | null {
  const numberError = validateNumber(value, fieldName);
  if (numberError) {
    return numberError;
  }

  const numValue = Number(value);
  if (numValue < min || numValue > max) {
    return `${fieldName} must be between ${min} and ${max}`;
  }

  return null;
}

/**
 * Composite form validation
 * Validates multiple fields and returns all errors
 *
 * @param fields - Object with field names and validation functions
 * @returns Object with field names and error messages
 *
 * @example
 * ```tsx
 * const errors = validateForm({
 *   email: () => validateEmail(formData.email),
 *   password: () => validatePassword(formData.password),
 *   name: () => validateRequired(formData.name, 'Name'),
 * });
 *
 * if (Object.keys(errors).length > 0) {
 *   setFieldErrors(errors);
 *   return;
 * }
 * ```
 */
export function validateForm(
  fields: Record<string, () => string | null>
): Record<string, string> {
  const errors: Record<string, string> = {};

  for (const [fieldName, validator] of Object.entries(fields)) {
    const error = validator();
    if (error) {
      errors[fieldName] = error;
    }
  }

  return errors;
}
