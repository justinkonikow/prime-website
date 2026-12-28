import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import { lookupRedirect } from '../lib/seo-catalog.mjs';
import { projectBySlug, agentProfile } from '../lib/wave4.mjs';

test('Wave 4 templates keep luxury heroes, lead CTAs, and live agent profiles', async () => {
  const files = [
    'app/not-found.tsx',
    'app/agents/page.tsx',
    'app/agents/[slug]/page.tsx',
    'app/new-development/page.tsx',
    'app/new-development/[slug]/page.tsx',
    'app/blog/page.tsx',
    'app/blog/[slug]/page.tsx',
    'app/alerts/page.tsx',
    'app/about/page.tsx',
    'app/testimonials/page.tsx',
    'app/accreditations/page.tsx',
    'app/join/page.tsx',
    'app/sold/page.tsx',
    'app/waterfront/page.tsx',
    'app/farms/page.tsx',
    'app/commercial/page.tsx',
    'app/investing/page.tsx',
    'app/recreational/page.tsx',
    'components/AreaPilot.tsx',
    'components/SubmarketPage.tsx',
    'components/EditorialSeo.tsx',
    'docs/wave4-audit.md',
  ];
  const blob = (await Promise.all(files.map(file => fs.readFile(file, 'utf8')))).join('\n');
  assert.doesNotMatch(blob, /\u2014|\u2013/);
  assert.doesNotMatch(blob, /Tennessee|Brucefield|Driftwood|Pinetree|HULS/);
  assert.equal(lookupRedirect('/agents/justin-konikow/'), '/our-team/justin-konikow/');
  assert.equal(agentProfile('justin-konikow').name.includes('Justin'), true);
  assert.equal(projectBySlug('landings-port-stanley').status, 'Now Selling');
  const waterfront = await fs.readFile('app/waterfront/page.tsx', 'utf8');
  const profile = await fs.readFile('components/AgentProfile.tsx', 'utf8');
  const missing = await fs.readFile('app/not-found.tsx', 'utf8');
  const blog = await fs.readFile('app/blog/[slug]/page.tsx', 'utf8');
  const preflight = await fs.readFile('scripts/preflight.mjs', 'utf8');
  const css = await fs.readFile('app/claude.css', 'utf8');
  const join = await fs.readFile('app/join/page.tsx', 'utf8');
  assert.match(css, /\.agent-directory-card img \{[^}]*aspect-ratio: 4 \/ 5/);
  assert.match(css, /\.agent-directory-card img \{[^}]*object-position: 50% 15%/);
  assert.match(join, /join-hero-grad/);
  assert.match(css, /\.join-hero-grad/);
  assert.match(waterfront, /Why PRIME for waterfront/);
  assert.match(waterfront, /\/agents\/justin-konikow\//);
  assert.match(profile, /EndorsementsShowcase/);
  assert.match(profile, /agent-contact-card/);
  assert.match(missing, /HomeSearch/);
  assert.match(blog, /blog-measure/);
  assert.match(preflight, /r66_/);
  assert.match(preflight, /assertWave4/);
});
