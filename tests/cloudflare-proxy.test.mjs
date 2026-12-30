import test from 'node:test';
import assert from 'node:assert/strict';
import { createPrototypeProxy } from '../cloudflare-review/_worker.js';

test('prototype proxy retains request origin/body and response cookie without following redirects or caching accounts', async () => {
  let received;
  const proxy = createPrototypeProxy(async request => {
    received = { url: request.url, method: request.method, body: await request.text(), origin: request.headers.get('Origin'), cookie: request.headers.get('Cookie'), redirect: request.redirect };
    return new Response('{"synthetic":true}', { headers: { 'Set-Cookie': 'synthetic=fixture; Path=/; Secure; HttpOnly', 'Content-Type': 'application/json' } });
  });
  const response = await proxy(new Request('https://prototype.primebrokerage.ca/api/portal/login?test=synthetic', { method: 'POST', headers: { Origin: 'https://prototype.primebrokerage.ca', Cookie: 'synthetic=fixture' }, body: '{"synthetic":true}' }));
  assert.deepEqual(received, { url: 'https://prime-website-backend.onrender.com/api/portal/login?test=synthetic', method: 'POST', body: '{"synthetic":true}', origin: 'https://prototype.primebrokerage.ca', cookie: 'synthetic=fixture', redirect: 'manual' });
  assert(response.headers.get('set-cookie').includes('HttpOnly'));
  assert.equal(response.headers.get('Cache-Control'), 'no-store');
  assert.equal(response.headers.get('X-Robots-Tag'), 'noindex, nofollow');
});

test('unregistered Pages aliases cannot accept portal requests or expose the backend through alternate hosts', async () => {
  const proxy = createPrototypeProxy(async () => { throw Error('Unexpected upstream request'); });
  const alias = await proxy(new Request('https://synthetic.prime-staging.pages.dev/account'));
  assert.equal(alias.status, 302);
  assert.equal(alias.headers.get('Location'), 'https://prototype.primebrokerage.ca/account');
  const post = await proxy(new Request('https://prime-staging.pages.dev/api/portal/register', { method: 'POST', body: '{}' }));
  assert.equal(post.status, 421);
  assert.equal((await proxy(new Request('https://unexpected.example.invalid/account'))).status, 421);
});

test('backend failures remain explicit with safe contact recovery and preview indexing disabled', async () => {
  const response = await createPrototypeProxy(async () => { throw Error('Internal connection detail'); })(new Request('https://prototype.primebrokerage.ca/account'));
  assert.equal(response.status, 503);
  const text = await response.text();
  assert(text.includes('info@primebrokerage.ca'));
  assert(!text.includes('Internal connection detail'));
  assert.equal(response.headers.get('X-Robots-Tag'), 'noindex, nofollow');
});
