import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import net from 'node:net';
import { spawn } from 'node:child_process';

test('production content routes, missing pages, legacy article redirects and sitemap agree', async () => {
  const directory = await fs.mkdtemp(path.join(os.tmpdir(), 'prime-route-qa-'));
  const socket = net.createServer();
  await new Promise(resolve => socket.listen(0, '127.0.0.1', resolve));
  const port = socket.address().port;
  await new Promise(resolve => socket.close(resolve));
  // Deliberately exclude provider credentials; this check never submits an inquiry.
  const server = spawn(process.execPath, ['server.mjs'], {
    env: { PATH: process.env.PATH, NODE_ENV: 'production', HOST: '127.0.0.1', PORT: String(port), PRIME_TEST_MODE: '1', LEAD_DIRECTORY: directory },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  try {
    await new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error('Production test server did not start')), 10000);
      server.stdout.on('data', data => {
        if (String(data).includes('PRIME review site:')) { clearTimeout(timer); resolve(); }
      });
      server.once('exit', code => { clearTimeout(timer); reject(new Error('Test server exited: ' + code)); });
    });
    const base = 'http://127.0.0.1:' + port;
    // Fictional URL tokens only; no redemption, credentials or account creation.
    for (const route of ['/account?token=synthetic-only', '/account/?token=synthetic-only', '/member-workspace?token=synthetic-only', '/member-workspace/?token=synthetic-only']) {
      const response = await fetch(base + route);
      assert.equal(response.status, 200, route);
      assert.equal(response.headers.get('cache-control'), 'no-store', route);
      assert.equal(response.headers.get('referrer-policy'), 'no-referrer', route);
      assert.equal(response.headers.get('x-frame-options'), 'SAMEORIGIN', route);
      assert.equal(response.headers.get('x-content-type-options'), 'nosniff', route);
    }
    const health = await (await fetch(base + '/api/health')).json();
    assert.equal(health.storage.writable, true);
    assert.equal((await fetch(base + '/api/health')).headers.get('x-robots-tag'), 'noindex, nofollow');
    assert.equal(health.ready, false, 'Test mode cannot pass live delivery readiness');
    assert.equal(health.readinessScope, 'inquiry-delivery');
    assert.match(health.readinessLimit, /Does not verify client sold access/);
    assert.equal((await fetch(base + '/api/ready')).status, 503);
    for (const malformed of ['/broken%ZZ', '/broken%E0%A4%A']) {
      const response = await fetch(base + malformed);
      assert.equal(response.status, 400);
      assert.equal((await response.json()).error, 'This web address is invalid. Check the link and try again.');
    }
    // Raw request targets bypass fetch's URL validation. Bad input must not
    // terminate the process and interrupt every other visitor's session.
    for (const target of ['http://[', '//[']) {
      const response = await new Promise((resolve, reject) => {
        const client = net.createConnection({ host: '127.0.0.1', port });
        let received = '';
        client.setTimeout(3000, () => client.destroy(new Error('Malformed request did not finish')));
        client.once('connect', () => client.end('GET ' + target + ' HTTP/1.1\r\nHost: localhost\r\nConnection: close\r\n\r\n'));
        client.on('data', chunk => { received += chunk; });
        client.once('error', reject);
        client.once('close', () => resolve(received));
      });
      assert.match(response, /^HTTP\/1\.1 400/, 'Malformed request returns a safe error');
      assert.equal((await fetch(base + '/api/health')).status, 200, 'Server survives malformed request');
    }
    const manifest = JSON.parse(await fs.readFile('lib/site-routes.json', 'utf8'));
    assert.equal((await fetch(base + '/new-development/')).status, 200);
    const sitemapResponse = await fetch(base + '/sitemap.xml');
    assert.equal(sitemapResponse.status, 200);
    const sitemap = await sitemapResponse.text();
    const paths = [...sitemap.matchAll(/<loc>https:\/\/www.primebrokerage.ca([^<]*)<\/loc>/g)].map(m => m[1]);
    assert.equal(paths.length, new Set(paths).size, 'No duplicate sitemap entries');
    assert(paths.includes('/prime-life'));
    assert(!paths.includes('/member-workspace'));
    const member=await fetch(base+'/member-workspace');assert.equal(member.status,200);assert.equal(member.headers.get('x-robots-tag'),'noindex, nofollow');
    const memberStatus=await fetch(base+'/api/member/status');assert.deepEqual(await memberStatus.json(),{enabled:false,signedIn:false});
    assert.equal((await fetch(base+'/api/member/sold?city=Synthetic')).status,503);
    for (const route of Object.values(manifest).flat()) assert(paths.includes(route), route + ' in sitemap');
    assert(paths.includes('/new-development'), 'New-home destination is discoverable');
    assert(paths.includes('/find-an-agent'), 'Find an Agent is discoverable');
    for (const route of paths) {
      const response = await fetch(base + route);
      assert.equal(response.status, 200, route);
      assert.equal(response.headers.get('x-robots-tag'), 'noindex, nofollow', route);
      assert.match(response.headers.get('content-type'), /text\/html/);
    }
    for (const route of ['/agents/unknown-profile', '/blog/unknown-article', '/communities/unknown-community', '/missing-page', '/content/legacy-properties-review.json']) {
      assert.equal((await fetch(base + route)).status, 404, route);
    }
    for (const route of manifest.articles) {
      const response = await fetch(base + route.replace('/blog/', '/'), { redirect: 'manual' });
      assert.equal(response.status, 301);
      assert.equal(response.headers.get('location'), route);
    }
    const legacy = await fetch(base + '/sitemap/', { redirect: 'manual' });
    assert.equal(legacy.status, 301);
    assert.equal(legacy.headers.get('location'), '/sitemap.xml');
    for (const route of ['/blog/moving-to-sarnia-lambton-shores-with-kids-a-parents-guide-to-the-best-neighborhoods', '/moving-to-sarnia-lambton-shores-with-kids-a-parents-guide-to-the-best-neighborhoods']) {
      const held = await fetch(base + route, { redirect: 'manual' });
      assert.equal(held.status, 302);
      assert.equal(held.headers.get('location'), '/blog/moving-to-sarnia-and-lambton-shores-family-relocation-guide');
    }
    assert(!sitemap.includes('moving-to-sarnia-lambton-shores-with-kids'));
    assert.equal((await fetch(base + '/content/legacy-article-review.json')).status, 404);
    for (const route of ['/blog%202.json', '/privacy%202.json', '/index%202.html']) assert.equal((await fetch(base + route)).status, 404);
    assert.equal(await (await fetch(base + '/robots.txt')).text(), 'User-agent: *\nDisallow: /\n');
    assert.deepEqual(await fs.readdir(directory), [], 'No lead records created');
  } finally {
    const stopped = new Promise(resolve => server.once('exit', resolve));
    server.kill();
    if (server.exitCode === null) await stopped;
    await fs.rm(directory, { recursive: true, force: true });
  }
});
