// North American phone checks for website forms and lead intake.
// Safe to import from client components: no secrets and no I/O.

export const PHONE_INVALID_MESSAGE = 'Enter a 10-digit phone number.';
export const PHONE_OPTIONAL_MESSAGE = 'Enter a 10-digit phone number, or leave the field blank.';

export function phoneDigits(value) {
  return String(value || '').replace(/\D/g, '');
}

export function phoneLooksValid(value) {
  const raw = String(value || '').trim();
  if (!raw) return true;
  if (/[A-Za-z]/.test(raw)) return false;
  if (!/^[0-9+().\-\s]+$/.test(raw)) return false;
  const digits = phoneDigits(raw);
  return digits.length >= 10 && digits.length <= 15;
}

export function phoneError(value, { required = false } = {}) {
  const raw = String(value || '').trim();
  if (!raw) return required ? PHONE_INVALID_MESSAGE : '';
  if (phoneLooksValid(raw)) return '';
  return required ? PHONE_INVALID_MESSAGE : PHONE_OPTIONAL_MESSAGE;
}
