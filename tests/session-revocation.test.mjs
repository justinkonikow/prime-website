import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { loginMember } from '../lib/member-session.mjs';
import { memberSessionRevoked, revokeMemberSession } from '../lib/member-revocation.mjs';
import { logoutPost, sessionGet, soldGet } from '../lib/vow-member-routes.mjs';

const PASSWORD = 'Local-preview-1';

function withCookie(url, token, method = 'GET') {
  return new Request(url, { method, headers: { cookie: 'prime_member=' + token } });
}

test('logout revocation is immediate for sold search and session status', async () => {
  const directory = await fs.mkdtemp(path.join(os.tmpdir(), 'prime-revoke-'));
  const env = {
    MEMBER_SESSION_SECRET: 'synthetic-session-secret-1',
    MEMBER_DIRECTORY: directory,
    SOLD_SEARCH_SOURCE: 'fixture',
  };
  try {
    const { token, payload } = loginMember({
      email: 'alex@primebrokerage.ca',
      password: PASSWORD,
      env: { MEMBER_DEMO_PASSWORD: PASSWORD, MEMBER_SESSION_SECRET: env.MEMBER_SESSION_SECRET, SOLD_SEARCH_SOURCE: 'fixture' },
      now: Date.now(),
    });
    assert.equal(typeof payload.sid, 'string');
    const sessionBefore = await sessionGet(withCookie('http://127.0.0.1/api/member/session', token), env);
    assert.equal((await sessionBefore.json()).signedIn, true);
    const soldBefore = await soldGet(withCookie('http://127.0.0.1/api/sold?city=London', token), env);
    assert.equal(soldBefore.status, 200);
    const logout = await logoutPost(withCookie('http://127.0.0.1/api/member/logout', token, 'POST'), env);
    assert.equal(logout.status, 303);
    const soldAfter = await soldGet(withCookie('http://127.0.0.1/api/sold?city=London', token), env);
    assert.equal(soldAfter.status, 401);
    const sessionAfter = await sessionGet(withCookie('http://127.0.0.1/api/member/session', token), env);
    assert.equal((await sessionAfter.json()).signedIn, false);
    const stored = JSON.parse(await fs.readFile(path.join(directory, 'revoked-sessions.json'), 'utf8'));
    assert.equal(stored.sessions[payload.sid] > Date.now(), true);
    assert.equal(JSON.stringify(stored).includes(PASSWORD), false);
  } finally {
    await fs.rm(directory, { recursive: true, force: true });
  }
});

test('revoked session ids stay in memory when no directory is configured and expire', async () => {
  const sid = 'memory-only-sid';
  const now = Date.now();
  await revokeMemberSession({ sid, expiresAt: now + 1000, env: {}, now });
  assert.equal(await memberSessionRevoked({ sid, env: {}, now: now + 10 }), true);
  assert.equal(await memberSessionRevoked({ sid, env: {}, now: now + 5000 }), false);
});
