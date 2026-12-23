export interface ValidationResult {
  valid: boolean;
  errors: Record<string, string>;
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function validateEmail(email: string): string | null {
  const trimmed = email.trim();
  if (!trimmed) return 'Please enter your email address.';
  if (!EMAIL_REGEX.test(trimmed)) return 'Please enter a valid email address.';
  return null;
}

export function validatePassword(password: string, requireStrength = true): string | null {
  if (!password) return 'Please enter a password.';
  if (requireStrength) {
    if (password.length < 8) return 'Use at least 8 characters for a secure password.';
    if (!/[A-Za-z]/.test(password) || !/[0-9]/.test(password)) {
      return 'Include at least one letter and one number.';
    }
  }
  return null;
}

export function validateHabitForm(input: {
  title: string;
  frequency: 'daily' | 'weekdays';
  weekdays: number[];
  startDate: string;
}): ValidationResult {
  const errors: Record<string, string> = {};
  if (!input.title.trim()) {
    errors.title = 'Give your habit a clear, gentle name.';
  } else if (input.title.trim().length > 80) {
    errors.title = 'Keep your habit title under 80 characters.';
  }
  if (input.frequency === 'weekdays' && input.weekdays.length === 0) {
    errors.weekdays = 'Select at least one day of the week.';
  }
  if (!input.startDate) {
    errors.startDate = 'Please choose a start date.';
  }
  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}
