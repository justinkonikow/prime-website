'use server';

import { cookies, headers } from 'next/headers';
import { touchMemberSession } from '../../lib/member-session.mjs';
import { requestIsSecure } from '../../lib/request-origin.mjs';

export async function touchVowSession() {
  const jar = await cookies();
  const next = touchMemberSession(jar.get('prime_member')?.value, process.env, Date.now());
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
