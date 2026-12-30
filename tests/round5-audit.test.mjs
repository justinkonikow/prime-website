import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { acceptLead, routeLead, validateLead, notification } from '../lib/leads.mjs';
import { homeValueSubject, commercialAwardSentence, commercialAwardProof } from '../lib/seller-copy.mjs';
import { businessDays, callWindows } from '../lib/call-times.mjs';
import { visitorMessage } from '../lib/visitor-mail.mjs';
import { normalizePlace, placeDetails, proofItems, reviewsFallback } from '../lib/google-place.mjs';
import { activeListingQuery, classListingQuery } from '../lib/active-listings.mjs';
import { analyticsEnabled } from '../lib/seo-catalog.mjs';

test('home value subjects, tags, and the award flag stay exact', () => {
  const hot = validateLead({
    name: 'Preview Person',
    email: 'preview@example.invalid',
    consent: true,
    kind: 'walkthrough',
    city: 'Byron',
    propertyAddress: '1 Sample Street',
    timeline: '0-3',
    sourcePage: '/home-valuation/',
  });
  assert.equal(homeValueSubject(hot), '[HOT 0-3mo] Home value, Byron');
  assert.ok(routeLead(hot).tags.includes('Hot - 0-3 mo'));
  assert.ok(routeLead(hot).tags.includes('Timeline: 0-3 months'));
  assert.equal(routeLead(hot).owner, undefined);
  const warm = { ...hot, timeline: '3-12', preferredTime: 'Tuesday, December 16, Morning' };
  assert.equal(homeValueSubject(warm), '[WARM 3-12mo] Home value, Byron: Tuesday, December 16, Morning');
  assert.ok(routeLead(warm).tags.includes('Warm - 3-12 mo'));
  const curious = { ...hot, timeline: 'curious', city: '' };
  assert.equal(homeValueSubject(curious), '[NURTURE] Home value');
  assert.ok(routeLead(curious).tags.includes('Nurture - home value'));
  assert.equal(commercialAwardSentence({}), '');
  assert.equal(commercialAwardProof({}), 'Consumer Choice Award: Commercial Brokerage of the Year');
  assert.equal(commercialAwardProof({ COMMERCIAL_AWARD_YEAR: '2024' }), 'Consumer Choice Award: Commercial Brokerage of the Year 2024');
  assert.match(commercialAwardSentence({ COMMERCIAL_AWARD_YEAR: '2024' }), /Commercial Brokerage of the Year by the Consumer Choice Award 2024/);
  const mail = notification({ id: 'synthetic-value', lead: hot, channels: { crm: { done: true } }, newsletterRequest: false }, { MAIL_FROM: 'website@primebrokerage.ca' });
  assert.equal(mail.subject, '[HOT 0-3mo] Home value, Byron');
  const failed = notification({ id: 'synthetic-value', lead: hot, channels: { crm: { done: false } }, newsletterRequest: false }, { MAIL_FROM: 'website@primebrokerage.ca' });
  assert.equal(failed.subject, '[ACTION REQUIRED - CRM SYNC FAILED] [HOT 0-3mo] Home value, Byron');
  assert.equal(mail.to, 'info@primebrokerage.ca');
  assert.match(mail.text, /Timeline: Within 3 months/);
  assert.doesNotMatch(mail.text, /assignedTo|assignedUserId/);
});

test('call windows are the next five business days, morning afternoon and evening', () => {
  const days = businessDays(new Date('2026-12-16T15:00:00Z'), 5);
  assert.deepEqual(days, [
    'Wednesday, December 16',
    'Thursday, December 17',
    'Friday, December 18',
    'Monday, December 21',
    'Tuesday, December 22',
  ]);
  const windows = callWindows(new Date('2026-12-16T15:00:00Z'), 5);
  assert.equal(windows.length, 14);
  assert.deepEqual(windows.slice(0, 2).map(item => item.part), ['Afternoon', 'Evening']);
  assert.equal(windows.some(item => item.day.startsWith('Wednesday') && item.part === 'Morning'), false);
  assert.equal(windows.some(item => /Saturday|Sunday/.test(item.day)), false);
});

test('visitor confirmation emails use the seller and buyer copy once per submit', async () => {
  const directory = await os.tmpdir();
  const leadDir = await fs.mkdtemp(path.join(directory, 'prime-visitor-'));
  const seller = {
    name: 'Preview Person',
    email: 'preview@example.invalid',
    consent: true,
    kind: 'walkthrough',
    city: 'Byron',
    propertyAddress: '1 Sample Street',
    timeline: 'curious',
    phone: '5195550100',
    sourcePage: '/home-valuation/',
    message: 'Recent updates',
  };
  const message = visitorMessage(seller, { SITE_ORIGIN: 'https://prototype.primebrokerage.ca' });
  assert.equal(message.to, seller.email);
  assert.equal(message.from.address, 'info@primebrokerage.ca');
  assert.equal(message.from.name, 'PRIME Real Estate Brokerage');
  assert.match(message.subject, /Got it, Preview\. Your value range is on its way/);
  assert.match(message.text, /1 Sample Street/);
  assert.match(message.text, /A PRIME local specialist is reviewing your home now and will reach out shortly with your value range/);
  assert.match(message.text, /Have recent renovations, upgrades, or a target timeline in mind\? Just hit reply/);
  assert.match(message.text, /The PRIME Team\nPRIME Real Estate Brokerage/);
  assert.doesNotMatch(message.text, /The PRIME platform/);
  assert.doesNotMatch(message.text, /Every month you'll get a short home value update/);
  assert.doesNotMatch(message.text, /Seller Prep Checklist/);
  assert.doesNotMatch(message.text, /market snapshot/);
  assert.doesNotMatch(message.text, /seller-prep-checklist/);
  assert.match(message.text, /Unsubscribe/);
  assert.match(message.text, /519-473-9992/);
  assert.match(message.text, /N5X 0A6/);
  const buyer = visitorMessage({
    ...seller,
    kind: 'alert',
    intent: 'buy',
    asset: 'residential',
    timeline: '',
    city: 'Grand Bend',
  }, { SITE_ORIGIN: 'https://prototype.primebrokerage.ca' });
  assert.match(buyer.subject, /We're watching Grand Bend for you, Preview/);
  assert.match(buyer.text, /aren't automated alerts/);
  assert.match(buyer.text, /Buyer's First-Conversation Checklist/);
  assert.match(buyer.text, /\/buyer-checklist\//);
  assert.equal(visitorMessage({ ...seller, kind: 'contact' }), null);
  const sent = [];
  const env = {
    FUB_API_KEY: 'synthetic',
    SMTP_HOST: 'smtp.example.invalid',
    SMTP_USER: 'synthetic',
    SMTP_PASS: 'synthetic',
    MAIL_FROM: 'website@primebrokerage.ca',
    SITE_ORIGIN: 'https://prototype.primebrokerage.ca',
  };
  const opts = {
    directory: leadDir,
    env,
    now: 1_700_000_000_000,
    fetcher: async () => Response.json({ id: 101 }, { status: 201 }),
    sendMail: async mail => {
      sent.push(mail);
      return { accepted: [mail.to], messageId: 'synthetic' };
    },
  };
  try {
    await acceptLead(seller, opts);
    await acceptLead(seller, opts);
    const visitor = sent.filter(mail => mail.to === seller.email);
    const inbox = sent.filter(mail => mail.to === 'info@primebrokerage.ca');
    assert.equal(visitor.length, 1);
    assert.equal(inbox.length, 1);
  } finally {
    await fs.rm(leadDir, { recursive: true, force: true });
  }
});

test('google reviews fall back without a key and do not store review text', async () => {
  const fallback = await placeDetails({ env: {}, fetchImpl: async () => { throw new Error('should not be called'); } });
  assert.equal(fallback.live, false);
  assert.equal(fallback.count, null);
  assert.deepEqual(fallback.reviews, []);
  assert.match(fallback.mapsUrl, /query_place_id=ChIJvWzs9QDyLogRB9YT58bQLWQ/);
  assert.deepEqual(proofItems(reviewsFallback(), {}), [
    '5.0 from 142 Google reviews',
    'The PRIME platform since 2015',
  ]);
  const live = normalizePlace({
    rating: 4.8,
    userRatingCount: 12,
    googleMapsUri: 'https://maps.google.com/?cid=1',
    reviews: [{
      name: 'places/1/reviews/1',
      rating: 5,
      text: { text: 'Exact words.' },
      relativePublishTimeDescription: 'a week ago',
      authorAttribution: { displayName: 'A Reviewer', uri: 'https://www.google.com/maps/contrib/1' },
    }],
  });
  assert.equal(live.rating, '4.8');
  assert.equal(live.reviews[0].text, 'Exact words.');
  assert.equal(live.reviews[0].authorName, 'A Reviewer');
  const source = await fs.readFile('lib/google-place.mjs', 'utf8');
  assert.doesNotMatch(source, /writeFile|appendFile|aggregateRating/);
  assert.equal(analyticsEnabled({}), false);
});

test('new area filters, copy, and pages stay on the published words', async () => {
  const bend = activeListingQuery({ city: 'Lambton Shores', community: 'Grand Bend' });
  assert.match(bend.get('$filter'), /City eq 'Lambton Shores'/);
  assert.match(bend.get('$filter'), /CityRegion eq 'Grand Bend'/);
  const london = classListingQuery('commercial', { cities: ['London'], cityPrefix: true, transactions: ['sale', 'lease', 'sale-or-lease'] });
  assert.match(london.get('$filter'), /PropertyType eq 'Commercial'/);
  assert.match(london.get('$filter'), /City eq 'London'/);
  assert.match(london.get('$filter'), /startswith\(City,'London '\)/);
  assert.match(london.get('$filter'), /For Sale/);
  assert.match(london.get('$filter'), /For Lease/);
  assert.match(london.get('$filter'), /For Sale or Lease/);
  const shore = await fs.readFile('app/api/area-listings/route.ts', 'utf8');
  assert.match(await fs.readFile('lib/area-loaders.mjs', 'utf8'), /South Huron/);
  assert.match(shore, /grand-bend|AREA_LOADERS/);
  const pages = [
    'components/pilots/byron.tsx',
    'app/waterfront/page.tsx',
    'components/pilots/huron-county-farms.tsx',
    'components/pilots/grand-bend-homes.tsx',
    'components/pilots/bayfield-homes.tsx',
    'components/pilots/south-huron-farms.tsx',
    'components/pilots/london-commercial.tsx',
    'components/pilots/goderich-waterfront.tsx',
  ];
  const text = (await Promise.all(pages.map(file => fs.readFile(file, 'utf8')))).join('\n');
  assert.match(text, /Byron homes for sale: village feel, London address/);
  assert.match(text, /Lake Huron living, from Grand Bend to Bayfield/);
  assert.match(text, /Huron County farms, with people who understand farming/);
  assert.match(text, /who knows the shore/);
  assert.doesNotMatch(text, /works the shore every week/);
  assert.doesNotMatch(text, /9 million|most trusted|team of \d+/i);
  assert.match(text, /South Huron/);
  assert.match(text, /Ashfield-Colborne-Wawanosh/);
  assert.match(await fs.readFile('app/page.tsx', 'utf8'), /Think real estate\. Think PRIME\./);
  assert.match(await fs.readFile('components/HomeSearch.tsx', 'utf8'), /What&apos;s my home worth\?/);
  assert.doesNotMatch(await fs.readFile('components/HomeSearch.tsx', 'utf8'), /Get matching listings by email/);
  assert.match(await fs.readFile('components/ValuationForm.tsx', 'utf8'), /When are you thinking of moving/);
  assert.match(await fs.readFile('lib/seller-copy.mjs', 'utf8'), /Within 3 months/);
  assert.match(await fs.readFile('lib/seller-copy.mjs', 'utf8'), /In 3 to 12 months/);
  assert.match(await fs.readFile('lib/seller-copy.mjs', 'utf8'), /Just curious/);
  assert.match(await fs.readFile('components/ValuationForm.tsx', 'utf8'), /does not book a calendar/);
  assert.match(await fs.readFile('lib/seo-catalog.mjs', 'utf8'), /grand-bend-homes/);
  assert.match(await fs.readFile('components/SiteFooter.tsx', 'utf8'), /goderich\/waterfront/);
  const sellerChecklist = await fs.readFile('content/seller-prep-checklist.md', 'utf8');
  const buyerChecklist = await fs.readFile('content/buyer-checklist.md', 'utf8');
  assert.match(sellerChecklist, /Before you spend a dollar/);
  assert.match(buyerChecklist, /mortgage pre-approval/);
  assert.equal((await fs.readFile('app/seller-prep-checklist/page.tsx', 'utf8')).includes('false'), true);
  assert.equal((await fs.readFile('app/buyer-checklist/page.tsx', 'utf8')).includes('false'), true);
});
