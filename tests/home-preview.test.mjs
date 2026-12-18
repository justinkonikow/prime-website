import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import vm from 'node:vm';
import { transformSync } from 'esbuild';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

// Synthetic only: never fetch or embed live listing records. Hook/Leaflet doubles
// check user-visible behavior and resource lifecycle; they are not visual QA.
const source = transformSync(readFileSync(new URL('../src/legacy/HomeMap.jsx', import.meta.url), 'utf8'), { loader: 'jsx' }).code;
const rows = () => Array.from({ length: 24 }, (_, i) => ({ id: `synthetic-${i}`, addr: `Synthetic address ${i}`, cityRaw: 'London', price: 500000, listOfficeName: 'Synthetic Brokerage' }));
const nodes = node => node && typeof node === 'object' ? [node, ...node.children.flatMap(nodes)] : [];
const text = node => (node && typeof node === 'object' ? node.children.map(text).join(' ') : String(node ?? '')).replace(/\s+/g, ' ').trim();
function harness() {
  const stats = { maps: 0, tiles: 0, removed: 0, pins: 0 };
  const nav = [];
  let opened = false, effects = [], stateIndex = 0;
  const layer = { addTo() { return this; }, clearLayers() {} };
  const control = () => ({ addTo() { return this; } });
  control.attribution = () => ({ addAttribution() { return this; }, addTo() { return this; } });
  const L = {
    map() { stats.maps++; return { remove() { stats.removed++; }, removeControl() {} }; },
    tileLayer() { stats.tiles++; return { on() { return this; }, addTo() { return this; } }; },
    control, layerGroup() { return layer; }, divIcon(value) { return value; },
    marker() { stats.pins++; return { on() { return this; }, addTo() { return this; } }; },
  };
  const hooks = {
    useRef() { return { current: {} }; },
    useState() { return [stateIndex++ === 0 ? opened : null, value => { opened = typeof value === 'function' ? value(opened) : value; }]; },
    useEffect(fn) { effects.push(fn); },
    createElement(type, props, ...children) { return { type, props: props || {}, children: children.flat(Infinity) }; },
  };
  const context = vm.createContext({ React: hooks, window: { L } });
  vm.runInContext(source, context);
  return {
    stats, nav,
    render(extra = {}) { effects = []; stateIndex = 0; return context.window.HomeMapSearch({ go: (...args) => nav.push(args), listings: rows(), count: 4786, ...extra }); },
    runEffects() { const cleanup = effects.map(fn => fn()).filter(Boolean); return () => cleanup.forEach(fn => fn()); },
  };
}
function button(tree, label) { return nodes(tree).find(node => node.type === 'button' && text(node) === label); }

test('homepage labels eight-card preview and navigates categories to full search', () => {
  const h = harness(), tree = h.render();
  const links = nodes(tree).filter(node => node.type === 'a');
  assert.equal(links.length, 8);
  assert.match(text(tree), /4,786/);
  assert.match(text(tree), /preview, not the full search/);
  assert(links.every(node => node.props.href.startsWith('/listing/')));
  button(tree, 'Commercial →').props.onClick();
  assert.equal(h.nav[0][0], 'listings');
  assert.equal(h.nav[0][2].asset, 'commercial');
  let prevented = false;
  links[0].props.onClick({ button: 0, preventDefault() { prevented = true; } });
  assert(prevented);
  assert.equal(h.nav[1][0], 'detail');
  links[0].props.onClick({ button: 0, ctrlKey: true, preventDefault() { assert.fail('modified click should retain native new-tab behavior'); } });
  assert.equal(h.nav.length, 2);
});

test('loading, empty results and outage remain distinct; outage offers working retry', () => {
  const h = harness();
  assert.match(text(h.render({ loading: true })), /Loading recent listings/);
  assert.match(text(h.render({ listings: [], count: 0 })), /No recent listings/);
  let retried = 0;
  const tree = h.render({ error: 'synthetic outage', retry: () => retried++ });
  assert.equal(nodes(tree).filter(node => node.type === 'a').length, 0);
  assert(nodes(tree).some(node => node.props.role === 'alert'));
  button(tree, 'Try again').props.onClick();
  assert.equal(retried, 1);
});

test('optional map makes no initial requests, never fabricates pins and removes resources', () => {
  const h = harness();
  let tree = h.render();
  h.runEffects()();
  assert.equal(h.stats.maps, 0);
  assert.equal(h.stats.tiles, 0);
  button(tree, 'Show region map').props.onClick();
  tree = h.render();
  let cleanup = h.runEffects();
  assert.equal(button(tree, 'Hide region map').props['aria-expanded'], true);
  assert.equal(h.stats.maps, 1);
  assert.equal(h.stats.tiles, 1);
  assert.equal(h.stats.pins, 0);
  cleanup();
  assert.equal(h.stats.removed, 1);
  const listings = rows();
  listings[0].lat = 43; listings[0].lng = -81;
  h.render({ listings });
  cleanup = h.runEffects();
  assert.equal(h.stats.pins, 1);
  cleanup();
  assert.equal(h.stats.removed, 2);
});

test('server markup preserves heading, native links and collapsed map without tiles', () => {
  const context = vm.createContext({ React, window: {} });
  vm.runInContext(source, context);
  const markup = renderToStaticMarkup(React.createElement(context.window.HomeMapSearch, { go() {}, listings: rows(), count: 4786 }));
  assert.match(markup, /aria-labelledby="home-property-heading"/);
  assert.match(markup, /aria-expanded="false"/);
  assert.match(markup, /Listed by Synthetic Brokerage/);
  assert.equal((markup.match(/href="\/listing\//g) || []).length, 8);
  assert(!markup.includes('tile.openstreetmap.org'));
  assert(!markup.includes('id="home-region-map"'));
  // CSS rules are structural checks only; browser review establishes visual fit.
  const css = readFileSync(new URL('../src/responsive.css', import.meta.url), 'utf8');
  assert.match(css, /\.home-property-preview button\s*\{[^}]*min-height:\s*44px/);
  assert.match(css, /@media\s*\(max-width:\s*600px\)[\s\S]*\.home-property-cards\s*\{\s*grid-template-columns:\s*minmax\(0,\s*1fr\)/);
});
