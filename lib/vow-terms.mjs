import { createHash } from 'node:crypto';

export const VOW_TERMS_VERSION = '2026-12-15';
export const VOW_PRIVACY_VERSION = '2026-12-15';

export const VOW_TERMS_TEXT = [
  'PRIME Real Estate Brokerage VOW Terms of Use',
  'Version ' + '2026-12-15',
  '',
  'These terms apply to a free consumer account used to view residential sold information on this website.',
  '',
  'You are entering a lawful broker-consumer relationship with PRIME Real Estate Brokerage for the purpose of searching residential listing information. These terms do not create a representation agreement and they do not create a financial obligation.',
  'MLS® listing information is for your personal, non-commercial use. You confirm that you have a bona fide interest in the purchase, sale, or lease of the residential property type offered.',
  'You will not copy, redistribute, retransmit, or otherwise use any of the listing information, except in connection with your consideration of the purchase, sale, or lease of an individual property. You will not, directly or indirectly, display, post, disseminate, distribute, publish, broadcast, transfer, sell, or sublicense any listing information to another individual or entity. You will not use a robot, spider, scraper, data mining, or any other activity or tool intended to collect, store, reorganize, summarize, or manipulate any listing information or related data. For greater certainty, you are prohibited from using any AI system or technology, or providing any listing information to any AI system or technology, for any of these purposes.',
  'You acknowledge that PropTx Innovations Inc. and its licensors, including TRREB, own the MLS® Database, the MLS® System and the listing information, and that their proprietary rights and copyright in them are valid. MLS® is a trademark. These notices must not be removed or altered.',
  'This search does not provide full access to PropTx’s MLS® System. The information is deemed reliable but is not guaranteed accurate by PROPTX.',
  'PropTx and other members may access this area to check compliance.',
  'You sign in with your email address as your username and your password, or with a sign-in link we email to you. Your password, or your email sign-in confirmation, is valid for no more than 90 days. After that you renew it, open these terms again, and confirm your email before sold information is shown. PRIME keeps a record of your name, email address, username, and current password, and keeps it for at least 180 days after it expires, so PRIME can give that record and an audit trail of your activity to PropTx if PropTx identifies a suspected breach or rule violation.',
  'How personal information is collected, used, and disclosed, including sharing with PropTx for audit or legal purposes, is described in the PRIME privacy policy at /prime-privacy-policy. You consent to that collection when you accept these terms.',
  'Realtors and salespersons use the separate member sign-in. A consumer account is not available for that use.',
  'A session ends after 60 minutes without activity. One search shows at most 100 listings. Bulk export is not available.',
].join('\n');

export const VOW_TERMS_DIGEST = createHash('sha256').update(VOW_TERMS_TEXT).digest('hex');
