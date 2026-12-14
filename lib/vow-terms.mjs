import { createHash } from 'node:crypto';

export const VOW_TERMS_VERSION = '2026-12-13';
export const VOW_PRIVACY_VERSION = '2026-12-13';

export const VOW_TERMS_TEXT = [
  'PRIME Real Estate Brokerage VOW Terms of Use',
  'Version ' + '2026-12-13',
  '',
  'These terms apply to a free consumer account used to view residential sold information on this website.',
  'Opening this page is required before you can accept the terms. A click accepts them only after you have opened them.',
  '',
  'You are entering a lawful broker-consumer relationship with PRIME Real Estate Brokerage for the purpose of searching residential listing information. These terms do not create a representation agreement and they do not create a financial obligation.',
  'MLS® listing information is for your personal, non-commercial use. You confirm that you have a bona fide interest in the purchase, sale, or lease of the residential property type offered.',
  'You will not copy, redistribute, scrape, display, or sell the listing information. You will not use a robot, spider, or automated tool to copy it.',
  'Copyright in the listing information is owned by PropTx Innovations Inc. and its licensors, including TRREB. MLS® is a trademark. These notices must not be removed or altered.',
  'This search does not provide full access to PropTx’s MLS® System. The information is deemed reliable but is not guaranteed accurate by PROPTX.',
  'PropTx and other members may access this area to check compliance.',
  'Your name, email, username, and current password are kept so PRIME can give that record to PropTx if PropTx identifies a suspected breach. Passwords expire after 90 days.',
  'How personal information is collected, used, and disclosed, including sharing with PropTx for audit or legal purposes, is described in the PRIME privacy policy. You consent to that collection when you accept these terms.',
  'Realtors and salespersons use the separate member sign-in. A consumer account is not available for that use.',
  'A session ends after 60 minutes without activity. One search shows at most 100 listings. Bulk export is not available.',
].join('\n');

export const VOW_TERMS_DIGEST = createHash('sha256').update(VOW_TERMS_TEXT).digest('hex');
