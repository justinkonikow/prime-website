import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import { LEAD_PAGES, leadPageByPath, leadPageWordCount } from '../lib/lead-pages.mjs';
import { lookupRedirect, appRedirects } from '../lib/seo-catalog.mjs';
import { consentChoicePending, readConsent } from '../lib/tracking-policy.mjs';
import { areaFaqs } from '../lib/area-faqs.mjs';

const ROUTES = [
  '/commercial/buy/',
  '/commercial/leasing/',
  '/commercial/industrial/',
  '/commercial/land-development/',
  '/commercial/southwestern-ontario/',
  '/commercial/guides/',
  '/commercial/guides/commercial-property-sale-preparation/',
  '/commercial/guides/commercial-acquisition-checklist/',
  '/commercial/guides/commercial-lease-comparison/',
  '/commercial/guides/london-industrial-location/',
  '/new-development/the-chase-at-deer-ridge-bayfield/',
  '/new-development/halcyon-homes-heathwoods-lambeth/',
  '/new-development/landings-port-stanley/',
  '/new-development/south-of-main-grand-bend/',
  '/new-development/sunningdale-court/',
  '/new-development/kent-villas-lucan/',
  '/new-development/westwood-estates-parkhill/',
  '/long-point/guides/',
  '/long-point/bb-ranch-estates/',
  '/long-point/living-in-long-point/',
  '/grand-bend/living-in-grand-bend/',
  '/waterfront/buying-waterfront-property-ontario/',
  '/vacant-land/',
  '/vacant-land/buying-vacant-land-ontario/',
];

test('the 24 thin routes are full lead pages with verified photos', async () => {
  assert.equal(LEAD_PAGES.length, 24);
  assert.deepEqual(LEAD_PAGES.map(page => page.path).sort(), [...ROUTES].sort());
  const seo = await fs.readFile('components/SeoPage.tsx', 'utf8');
  const landing = await fs.readFile('components/LeadLanding.tsx', 'utf8');
  assert.match(seo, /leadPageByPath/);
  assert.match(seo, /LeadLanding/);
  assert.match(landing, /SpecialistInquiry/);
  for (const path of ROUTES) {
    const page = leadPageByPath(path);
    assert.ok(page, path);
    assert.ok(leadPageWordCount(page) >= 150, path + ' words ' + leadPageWordCount(page));
    assert.match(page.image, /^\/images\/(areas|homepage)\//);
    await fs.access('public' + page.image);
    const text = JSON.stringify(page);
    assert.doesNotMatch(text, /Brucefield|Driftwood|Pinetree|HULS/i);
    assert.doesNotMatch(text, /\u2014/);
    assert.equal(page.faqs.length >= 2, true, path);
    assert.equal(page.sections.length >= 2, true, path);
  }
  for (const path of ROUTES.filter(item => item.startsWith('/new-development/'))) {
    const text = JSON.stringify(leadPageByPath(path));
    assert.doesNotMatch(text, /\$[0-9]/);
    assert.match(text, /VIP private info and registration/i);
  }
  assert.match(JSON.stringify(leadPageByPath('/new-development/landings-port-stanley/')), /Domus Developments/);
  assert.match(JSON.stringify(leadPageByPath('/new-development/sunningdale-court/')), /Crown Homes/);
  assert.match(JSON.stringify(leadPageByPath('/long-point/bb-ranch-estates/')), /37-lot/);
});

test('blog pages and consent banner keep the lead and tracking rules', async () => {
  const blog = await fs.readFile('app/blog/page.tsx', 'utf8');
  const post = await fs.readFile('app/blog/[slug]/page.tsx', 'utf8');
  const capture = await fs.readFile('components/BlogLeadCapture.tsx', 'utf8');
  const banner = await fs.readFile('components/ConsentBanner.tsx', 'utf8');
  const layout = await fs.readFile('app/layout.tsx', 'utf8');
  const inquiry = await fs.readFile('components/SpecialistInquiry.tsx', 'utf8');
  assert.match(blog, /BlogLeadCapture/);
  assert.match(post, /BlogLeadCapture/);
  assert.match(capture, /SpecialistInquiry/);
  assert.match(capture, /home valuation/i);
  assert.match(capture, /buyer guide/i);
  assert.match(inquiry, /inquiry_id/);
  assert.match(inquiry, /first_discovery/);
  assert.match(inquiry, /current_inquiry/);
  assert.match(inquiry, /reportConfirmedLead/);
  const chrome = await fs.readFile('components/Chrome.tsx', 'utf8');
  assert.match(chrome, /ConsentBanner/);
  assert.match(layout, /Chrome/);
  assert.match(banner, /prime_consent=/);
  assert.match(banner, /Accept/);
  assert.match(banner, /Decline/);
  assert.match(banner, /granted/);
  assert.match(banner, /denied/);
  assert.equal(readConsent(''), 'denied');
  assert.equal(consentChoicePending(''), true);
  assert.equal(consentChoicePending('prime_consent=granted'), false);
  assert.equal(consentChoicePending('prime_consent=denied'), false);
  assert.equal(readConsent('prime_consent=granted'), 'granted');
  assert.doesNotMatch(banner + capture + blog + post, /\u2014/);
});

test('community aliases, menu density, and polish copy stay in place', async () => {
  assert.equal(lookupRedirect('/communities/byron'), '/london/byron/');
  assert.equal(lookupRedirect('/communities/byron/'), '/london/byron/');
  assert.equal(lookupRedirect('/communities/london'), '/london/');
  assert.equal(lookupRedirect('/communities/grand-bend'), '/grand-bend/');
  assert.equal(appRedirects().find(rule => rule.source === '/communities/byron').statusCode, 301);
  const slug = await fs.readFile('app/communities/[slug]/page.tsx', 'utf8');
  assert.match(slug, /permanentRedirect/);
  const communities = await fs.readFile('app/communities/page.tsx', 'utf8');
  const home = await fs.readFile('app/page.tsx', 'utf8');
  const byron = await fs.readFile('components/pilots/byron.tsx', 'utf8');
  const account = await fs.readFile('components/AccountDesk.tsx', 'utf8');
  const css = await fs.readFile('app/claude.css', 'utf8');
  const marketData = await fs.readFile('lib/community-markets.mjs', 'utf8');
  assert.doesNotMatch(communities, /No two signature cards share a photograph/);
  assert.match(marketData, /href: '\/featured-listings\/'/);
  assert.doesNotMatch(communities + marketData, /name: 'Luxury & Estates',\s*href: '\/sellers\/'/);
  assert.match(home, /asset-residential-resale\.jpg/);
  assert.doesNotMatch(home, /hero-glendon-twilight\.jpg/);
  assert.doesNotMatch(home.slice(home.indexOf('const assetClasses'), home.indexOf('export default function HomePage')), /asset-residential\.jpg/);
  assert.match(byron, /Byron homes/);
  assert.match(byron, /Byron commercial/);
  assert.doesNotMatch(byron, /London homes|London commercial/);
  assert.match(areaFaqs('Huron County').map(item => item.a).join(' '), /Ask PRIME to watch listings in Huron County/);
  assert.doesNotMatch(areaFaqs('Huron County').map(item => item.a).join(' '), /Tick the box/);
  const signup = account.slice(account.indexOf('New account'), account.indexOf('function MagicLink'));
  assert.match(signup, /Choose a password of 8 to 128 characters/);
  assert.doesNotMatch(signup, /90 days/);
  assert.match(account, /90 days/);
  assert.match(account, /name="terms"/);
  assert.match(account, /name="privacy"/);
  assert.match(account, /name="bonaFide"/);
  assert.match(account, /name="relationship"/);
  assert.match(css, /min-height: 44px/);
  assert.match(css, /nav-links\.open a/);
  assert.match(css, /consent-banner/);
  assert.doesNotMatch(communities + home + byron + account, /\u2014/);
});
