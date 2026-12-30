import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';

test('R51 homepage photos stay unique and the property-class line is updated', async () => {
  const page = await fs.readFile('app/page.tsx', 'utf8');
  const slides = await fs.readFile('components/HeroSlides.tsx', 'utf8') + '\n' + await fs.readFile('lib/hero-slides.mjs', 'utf8');
  const images = [...(page.replace(/<HeroPhotoCredits[\s\S]*?\/>/, '') + '\n' + slides).matchAll(/\/images\/[^"'`\s]+/g)].map(match => match[0]);
  assert.ok(images.length >= 12);
  assert.equal(new Set(images).size, images.length);
  assert.match(page, /specialists dedicated to your property class/);
  assert.match(page, /HeroPhotoCredits/);
  assert.match(slides, /poi-perth-county\.jpg/);
  assert.match(slides, /label: 'Byron'/);
  assert.match(slides, /label: 'Stratford'/);
  assert.doesNotMatch(slides, /asset-farms\.jpg|asset-commercial\.jpg/);
  assert.doesNotMatch(page + slides, /Brucefield|Driftwood|Pinetree|HULS/);
});

test('R51 form labels, join placeholder, team layout, and new-development bar', async () => {
  const landing = await fs.readFile('components/LeadLanding.tsx', 'utf8');
  const blog = await fs.readFile('components/BlogLeadCapture.tsx', 'utf8');
  const hub = await fs.readFile('components/ServiceHub.tsx', 'utf8');
  const pilot = await fs.readFile('components/AreaPilot.tsx', 'utf8');
  const form = await fs.readFile('components/LeadForm.tsx', 'utf8');
  const chrome = await fs.readFile('components/Chrome.tsx', 'utf8');
  const css = await fs.readFile('app/claude.css', 'utf8');
  assert.match(landing, /Request project details/);
  assert.match(landing, /Send to a commercial specialist/);
  assert.match(blog, /submitLabel="Request a consultation"/);
  assert.match(hub, /submitLabel="Send to a commercial specialist"/);
  assert.match(pilot, /Send to a commercial specialist/);
  assert.match(form, /Town, city or area/);
  assert.doesNotMatch(form, /e\.g\. London or Huron County/);
  assert.doesNotMatch(form, /Grand Bend, Huron County/);
  assert.match(chrome, /Request VIP access/);
  assert.match(chrome, /#vip-access/);
  assert.match(chrome, /#inquiry/);
  assert.match(css, /\.team-intro \{ grid-template-columns: minmax\(0, 1fr\) minmax\(280px, 380px\); gap: 32px;/);
  assert.doesNotMatch([landing, blog, hub, form, chrome].join('\n'), /\u2014|\u2013/);
});
