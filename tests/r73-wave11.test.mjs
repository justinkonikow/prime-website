import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';

test('Wave 11 remaining templates keep asset-class hubs, recovery links, and slide credits', async () => {
  const home = await fs.readFile('app/page.tsx', 'utf8');
  const credits = await fs.readFile('components/HeroPhotoCredits.tsx', 'utf8');
  const slides = await fs.readFile('lib/hero-slides.mjs', 'utf8');
  const waterfront = await fs.readFile('app/waterfront/page.tsx', 'utf8');
  const luxury = await fs.readFile('app/luxury/page.tsx', 'utf8');
  const estates = await fs.readFile('app/estates/page.tsx', 'utf8');
  const farms = await fs.readFile('app/farms/page.tsx', 'utf8');
  const commercial = await fs.readFile('app/commercial/page.tsx', 'utf8');
  const development = await fs.readFile('app/new-development/page.tsx', 'utf8');
  const recreational = await fs.readFile('app/recreational/page.tsx', 'utf8');
  const investing = await fs.readFile('app/investing/page.tsx', 'utf8');
  const profile = await fs.readFile('components/AgentProfile.tsx', 'utf8');
  const teamSlug = await fs.readFile('app/our-team/[slug]/page.tsx', 'utf8');
  const blog = await fs.readFile('app/blog/page.tsx', 'utf8');
  const article = await fs.readFile('app/blog/[slug]/page.tsx', 'utf8');
  const missing = await fs.readFile('app/not-found.tsx', 'utf8');
  const preflight = await fs.readFile('scripts/preflight.mjs', 'utf8');
  const css = await fs.readFile('app/claude.css', 'utf8');

  assert.match(home, /HeroPhotoCredits/);
  assert.doesNotMatch(home, /PhotoCredit src="\/images\/communities\/poi-perth-county\.jpg"/);
  assert.match(credits, /photoCredit/);
  assert.match(slides, /poi-perth-county\.jpg/);
  assert.match(css, /hero-photo-credit-3/);
  for (const source of [waterfront, luxury, estates, farms, commercial, development, recreational, investing]) {
    assert.match(source, /AssetHubSearch/);
    assert.match(source, /AreaBoard/);
    assert.equal(source.includes('Villagewalk'), false);
    assert.doesNotMatch(source, /Brucefield|Driftwood|Pinetree|HULS/);
    assert.doesNotMatch(source, /\u2014|\u2013/);
  }
  assert.match(waterfront, /asset class/);
  assert.match(luxury, /asset class/);
  assert.match(estates, /property class/);
  assert.match(await fs.readFile('components/PlatformLanding.tsx', 'utf8'), /PhotoCredit/);
  assert.match(luxury, /poi-perth-county\.jpg/);
  assert.match(estates, /poi-huron-county\.jpg/);
  assert.doesNotMatch(luxury + estates, /asset-luxury\.jpg|asset-residential\.jpg/);
  assert.match(profile, /Book a consultation/);
  assert.match(profile, /agent-area-chips/);
  assert.match(profile, /MobileActionBar/);
  assert.match(teamSlug, /AgentProfile/);
  assert.match(blog, /BlogHub/);
  assert.match(article, /Related guides/);
  assert.match(article, /blog-measure/);
  assert.match(missing, /Map Search/);
  assert.match(missing, /\/sellers\//);
  assert.match(missing, /\/communities\//);
  assert.match(missing, /\/contact-us\//);
  assert.match(preflight, /assertWave11/);
  assert.match(preflight, /homepage photo credit does not match the active slide/);
  assert.match(css, /\.blog-featured h2 a/);
  assert.match(await fs.readFile('lib/public-routes.mjs', 'utf8'), /\/our-team\/' \+ agent\.slug/);
});
