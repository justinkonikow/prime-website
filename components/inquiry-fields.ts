import { inquiryPayload, clearSubmissionInquiryId, readConsentFromBrowser } from '../lib/inquiry-client.mjs';

export function inquiryFields(
  formKey: string,
  context: {
    sourcePage?: string;
    inquiry_path?: string;
    listingId?: string;
    city?: string;
    assetClass?: string;
    kind?: string;
    intent?: string;
  } = {},
) {
  if (typeof window === 'undefined') {
    return { inquiry_id: '', first_discovery: null, current_inquiry: null, campaign: {}, sourcePage: context.sourcePage || '/' };
  }
  const match = document.cookie.match(/(?:^|; )prime_first_discovery=([^;]*)/);
  return inquiryPayload({
    storage: window.sessionStorage,
    formKey,
    context,
    consent: readConsentFromBrowser(window),
    cookieValue: match ? decodeURIComponent(match[1]) : '',
    cookieWriter: (name: string, value: unknown) => {
      document.cookie = name + '=' + encodeURIComponent(JSON.stringify(value)) + '; Path=/; SameSite=Lax';
    },
  });
}

export function finishInquiry(formKey: string) {
  if (typeof window === 'undefined') return;
  clearSubmissionInquiryId(window.sessionStorage, formKey);
}
