import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import test from 'node:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemberSoldSignIn } from '../lib/sold-gate.mjs';
import { RESIDENTIAL_AREA_SEARCHES, residentialSearchesFor } from '../lib/area-feeds.mjs';
import { countKeyFor } from '../lib/area-faqs.mjs';
import { preflightSearch } from '../lib/preflight-fixtures.mjs';

test('Wave 7 sold gate stays a member form and adds the luxury card', () => {
  const gate = renderToStaticMarkup(createElement(MemberSoldSignIn, { error: '' }));
  assert.match(gate, /data-sold-gate="member"/);
  assert.match(gate, /Member sign-in/);
  assert.match(gate, /action="\/api\/member\/login"/);
  assert.match(gate, /Create a free account/);
  assert.match(gate, /Days on market/);
  assert.doesNotMatch(gate, /ClosePrice|ListingKey|UnparsedAddress|\$[0-9]/);
  assert.doesNotMatch(gate, /\u2014/);
});

test('Wave 7 county boards search the municipalities and keep community chips', async () => {
  assert.equal(countKeyFor('/huron-county/'), 'huron-county');
  assert.equal(countKeyFor('/elgin-county/'), 'elgin-county');
  assert.ok(RESIDENTIAL_AREA_SEARCHES['huron-county'].some(search => search.city === 'Goderich'));
  assert.ok(RESIDENTIAL_AREA_SEARCHES['huron-county'].some(search => search.city === 'Bluewater'));
  assert.ok(residentialSearchesFor('Huron County').length > 1);
  const goderich = preflightSearch({ city: 'Goderich', asset: 'residential', transaction: 'sale' });
  const bayfield = preflightSearch({ city: 'Bluewater', community: 'Bayfield', asset: 'residential', transaction: 'sale' });
  assert.ok(goderich.listings.some(row => row.id === 'SYNTHGOD1'));
  assert.ok(bayfield.listings.some(row => row.id === 'SYNTHBAY1'));
  const board = await fs.readFile('components/AreaBoard.tsx', 'utf8');
  const css = await fs.readFile('app/claude.css', 'utf8');
  const preflight = await fs.readFile('scripts/preflight.mjs', 'utf8');
  const sold = await fs.readFile('app/sold/[key]/page.tsx', 'utf8');
  assert.match(board, /county-chips/);
  assert.match(board, /\/bayfield\//);
  assert.match(css, /listing-mls/);
  assert.match(css, /sold-gate-card/);
  assert.match(css, /min-height: 44px/);
  assert.match(preflight, /assertWave7/);
  assert.match(preflight, /horizontal overflow/);
  assert.match(preflight, /tap target under 44px/);
  assert.match(preflight, /em dash/);
  assert.match(sold, /Wave4Hero/);
  assert.doesNotMatch(board + sold, /\u2014/);
});
