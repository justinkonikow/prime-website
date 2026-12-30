import test from 'node:test';
import assert from 'node:assert/strict';
import communities from '../lib/communities.json' with { type: 'json' };
import { pageMetadata, preparePageHtml, escapeHtml, countyGuideMarkup } from '../lib/page-metadata.mjs';
import { COUNTY_SCOPES } from '../lib/geography.mjs';
import fs from 'node:fs/promises';

const shell = '<html><head><title>PRIME</title></head><body><div id="root"></div></body></html>';
test('all community pages expose their correct metadata, links and content before JavaScript', () => {
  const titles = new Set();
  for (const [slug, name, city] of communities) {
    const path = '/communities/' + slug;
    const html = preparePageHtml(shell, path);
    titles.add(pageMetadata(path).title);
    assert(html.includes('<h1>' + name + '</h1>'));
    assert(html.includes('https://www.primebrokerage.ca' + path));
    assert(html.includes('/listings?city=' + encodeURIComponent(city)));
    assert(html.includes('name="description"'));
    assert(html.includes('href="tel:+15194739992"'));
    assert.equal(pageMetadata(path + '/').title, pageMetadata(path).title);
  }
  assert.equal(titles.size, communities.length);
});
test('published articles expose original archive content, dates and contextual metadata before JavaScript', async () => {
  const posts = JSON.parse(await fs.readFile('public/blog.json', 'utf8'));
  for (const post of posts) {
    const path = '/blog/' + post.slug;
    const html = preparePageHtml(shell, path, 200, posts);
    assert(html.includes('<h1>' + escapeHtml(post.title) + '</h1>'));
    assert(html.includes(post.content));
    assert(html.includes('Published ' + post.date.slice(0, 10)));
    assert(html.includes('https://www.primebrokerage.ca' + path));
    assert(html.includes('Contact PRIME'));
    const blocked = preparePageHtml(shell, path, 200, [{...post, content:'<script>unexpected()</script>'}]);
    assert(!blocked.includes('unexpected()'));
  }
  for (const path of ['/blog', '/prime-life']) {
    const html = preparePageHtml(shell, path, 200, posts);
    for (const post of posts) assert(html.includes('/blog/' + post.slug));
  }
});
test('new relocation guide uses current publication context and official resources without legacy ranking or discount claims', async () => {
  const posts = JSON.parse(await fs.readFile('public/blog.json', 'utf8'));
  const guide = posts.find(post => post.slug === 'moving-to-sarnia-and-lambton-shores-family-relocation-guide');
  assert.equal(guide.archive, false);
  const html = preparePageHtml(shell, '/blog/' + guide.slug, 200, posts);
  assert(!html.includes('From the PRIME archive'));
  assert(!/30.?50%|low crime|top-rated|safest|most affordable/i.test(guide.content));
  for (const domain of ['www.lkdsb.net', 'register.sccdsb.net', 'www.sarnia.ca', 'www.lambtonshores.ca']) assert(guide.content.includes('https://' + domain));
  assert(guide.content.includes('does not establish admission'));
});
test('county guides include sourced geography and exact search scopes in initial HTML', () => {
  for (const [slug, name] of communities.filter(([, name]) => name.endsWith('County'))) {
    const guide = countyGuideMarkup(slug);
    const html = preparePageHtml(shell, '/communities/' + slug);
    assert(html.includes(guide));
    assert(guide.includes('Official local resources'));
    assert(guide.includes('target="_blank" rel="noopener noreferrer"'));
    for (const city of COUNTY_SCOPES[name]) assert(guide.includes('/listings?city=' + encodeURIComponent(city)));
  }
  assert(countyGuideMarkup('perth-county').includes('They are not included'));
  assert(!countyGuideMarkup('perth-county').includes('city=Stratford'));
  assert.equal(countyGuideMarkup('unknown'), '');
});
test('community directory exposes all known links and unknown routes do not invent content or canonicals', () => {
  const html = preparePageHtml(shell, '/communities');
  for (const [slug] of communities) assert(html.includes('href="/communities/' + slug + '"'));
  assert.equal(pageMetadata('/communities/nonexistent'), null);
  const missing = preparePageHtml(shell, '/communities/nonexistent', 404);
  assert(missing.includes('Page Not Found'));
  assert(!missing.includes('rel="canonical"'));
  assert(!missing.includes('<h1>'));
  assert.equal(escapeHtml('<script>"&\''), '&lt;script&gt;&quot;&amp;&#39;');
});
