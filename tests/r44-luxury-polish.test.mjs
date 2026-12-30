import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';

test('R44 chrome removes the duplicate action bar and keeps one header', async () => {
  const chrome = await fs.readFile('components/Chrome.tsx', 'utf8');
  const home = await fs.readFile('app/page.tsx', 'utf8');
  const css = await fs.readFile('app/claude.css', 'utf8');
  assert.doesNotMatch(chrome, /site-actions/);
  assert.doesNotMatch(chrome, /className="topbar"/);
  assert.match(chrome, /Book a Home Valuation/);
  assert.match(chrome, /footer-fold footer-col/);
  assert.match(home, /<CredibilityBanner \/>/);
  assert.ok(home.indexOf('hc-hero') < home.indexOf('<CredibilityBanner />'));
  assert.match(css, /mask-image: linear-gradient\(to right, transparent, #000 72px, #000 calc\(100% - 72px\), transparent\)/);
  assert.match(css, /\.site-chrome \.prime-nav \{[\s\S]*height: 64px/);
  assert.doesNotMatch(home + chrome, /\u2014/);
});

test('R44 team, valuation, homepage, and sellers copy stay polished', async () => {
  const team = await fs.readFile('components/TeamGrid.tsx', 'utf8');
  const valuation = await fs.readFile('app/home-valuation/page.tsx', 'utf8');
  const form = await fs.readFile('components/ValuationForm.tsx', 'utf8');
  const home = await fs.readFile('app/page.tsx', 'utf8');
  const sellers = await fs.readFile('app/sellers/page.tsx', 'utf8');
  const endorsements = await fs.readFile('components/EndorsementsShowcase.tsx', 'utf8');
  const css = await fs.readFile('app/claude.css', 'utf8');
  assert.doesNotMatch(team, /className="num"/);
  assert.match(team, /agent\.slug !== 'justin-konikow'/);
  assert.match(valuation, /Every valuation is reviewed by a local PRIME specialist/);
  assert.doesNotMatch(valuation, /You receive a value range by email within one business day/);
  assert.match(form, /Rural lot without a street address\?/);
  assert.match(css, /\.crumb-sep \{ color: #1b2562; padding: 0 0\.55em/);
  assert.match(home, /Prepared personally by a local PRIME advisor/);
  assert.match(home, /explore popular areas below/);
  assert.doesNotMatch(home, /Browse recent listings below/);
  assert.doesNotMatch(home, /This is not an automated listing email/);
  assert.match(sellers, /heroClassName="is-sellers"/);
  assert.match(css, /object-position: center 35%/);
  assert.match(endorsements, /endorsement-card is-studio/);
  assert.match(css, /\.endorsement-card\.is-studio/);
  assert.doesNotMatch(team + valuation + form + home + sellers + endorsements, /\u2014/);
});
