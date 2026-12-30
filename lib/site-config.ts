const DEFAULT_PHONE_DISPLAY = '519-473-9992';

function digitsOf(value: string) {
  return value.replace(/\D/g, '');
}

export function websitePhoneDisplay() {
  const raw = String(process.env.NEXT_PUBLIC_WEBSITE_PHONE || '').trim();
  return raw || DEFAULT_PHONE_DISPLAY;
}

export function websitePhoneTel() {
  const digits = digitsOf(websitePhoneDisplay());
  if (digits.length === 10) return '+1' + digits;
  if (digits.length === 11 && digits.startsWith('1')) return '+' + digits;
  return '+1' + digitsOf(DEFAULT_PHONE_DISPLAY);
}

export const WEBSITE_PHONE_DISPLAY = websitePhoneDisplay();
export const WEBSITE_PHONE_TEL = websitePhoneTel();
