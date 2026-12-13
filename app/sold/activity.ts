'use server';

import { cookies, headers } from 'next/headers';
import { readActiveMemberSession, touchMemberSession } from '../../lib/member-session.mjs';
import { requestIsSecure } from '../../lib/request-origin.mjs';

export async function touchVowSession() {
  const jar = await cookies();
  const now = Date.now();
  const token = jar.get('prime_member')?.value;
  const active = await readActiveMemberSession(token, process.env, now);
  const next = active ? touchMemberSession(token, process.env, now) : null;
  if (!next) return;
  const headerStore = await headers();
  jar.set('prime_member', next.token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: requestIsSecure({ headers: headerStore, url: 'http://127.0.0.1/' }),
    path: '/',
    expires: new Date(next.payload.expiresAt),
  });
}
