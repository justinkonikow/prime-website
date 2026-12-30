import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import { lookupRedirect, sitemapEntries } from '../lib/seo-catalog.mjs';
import { indexablePaths, sitePaths } from '../lib/public-routes.mjs';
import { routeLead, validateLead } from '../lib/leads.mjs';

test('R52a referral route, nav, homepage photo, and lead source stay wired', async () => {
  const page = await fs.readFile('app/find-an-agent/page.tsx', 'utf8');
  const home = await fs.readFile('app/page.tsx', 'utf8');
  const chrome = await fs.readFile('components/Chrome.tsx', 'utf8');
  const form = await fs.readFile('components/LeadForm.tsx', 'utf8');
  const buyers = await fs.readFile('app/buyers/page.tsx', 'utf8');
  const sellers = await fs.readFile('app/sellers/page.tsx', 'utf8');
  const css = await fs.readFile('app/claude.css', 'utf8');
  await fs.access('public/images/homepage/asset-residential-resale.jpg');

  assert.match(page, /Looking for a trusted agent anywhere on the planet\?/);
  assert.match(page, /Tap into the PRIME Partner Referral Network/);
  assert.match(page, /How it works/);
  assert.match(page, /Why use PRIME/);
  assert.match(page, /variant="referral"/);
  assert.match(page, /sourcePage="\/find-an-agent\/"/);
  assert.match(page, /Match me with a vetted agent/);
  assert.match(form, /Destination City\/Province\/Country/);
  assert.match(form, /Buying, selling, or both/);
  assert.match(form, /name="timeline"/);
  assert.match(form, /inquiryFields/);
  assert.match(form, /\/api\/leads/);
  assert.match(chrome, /\['\/find-an-agent\/', 'Find an Agent'\]/);
  assert.match(chrome, /\['Find an Agent', '\/find-an-agent\/'\]/);
  assert.match(home, /Global Partner Network/);
  assert.match(home, /Looking for an agent anywhere on the planet\?/);
  assert.match(home, /href="\/find-an-agent\/"/);
  assert.match(home, /\/images\/homepage\/asset-residential-resale\.jpg/);
  assert.match(buyers, /Moving outside our region\? Tap into the PRIME Partner Referral Network/);
  assert.match(sellers, /Moving outside our region\? Tap into the PRIME Partner Referral Network/);
  assert.match(css, /\.endorsement-logo[\s\S]*min-height: 44px/);
  assert.equal(lookupRedirect('/find-an-agent/'), '/our-team/');
  assert.equal(lookupRedirect('/find-an-agent'), '/our-team/');
  assert.equal(sitePaths().includes('/find-an-agent'), true);
  assert.equal(indexablePaths().includes('/find-an-agent'), false);
  assert.equal(sitemapEntries('core').includes('/find-an-agent/'), false);
  assert.doesNotMatch(page + home + buyers + sellers + form, /\u2014|\u2013/);

  const lead = validateLead({
    name: 'Synthetic Referral',
    email: 'referral@example.invalid',
    phone: '5195550100',
    city: 'Calgary, Alberta, Canada',
    intent: 'both',
    timeline: '3-12',
    message: 'Also selling an Ontario property.',
    consent: true,
    kind: 'contact',
    sourcePage: '/find-an-agent/',
    subject: 'Partner referral request',
  });
  assert.equal(lead.intent, 'both');
  assert.equal(lead.timeline, '3-12');
  assert.equal(lead.city, 'Calgary, Alberta, Canada');
  const route = routeLead(lead);
  assert.ok(route.tags.includes('PRIME-Web:Source:find-an-agent'));
  assert.ok(route.tags.includes('PRIME-Web:Intent:both'));
});
