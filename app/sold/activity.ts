'use server';

import { cookies, headers } from 'next/headers';
import { touchMemberSession } from '../../lib/member-session.mjs';

export async function touchVowSession() {
  const jar = await cookies();
  const next = touchMemberSession(jar.get('prime_member')?.value, process.env, Date.now());
  if (!next) return;
  const proto = (await headers()).get('x-forwarded-proto') || '';
  jar.set('prime_member', next.token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: proto === 'https',
    path: '/',
    expires: new Date(next.payload.expiresAt),
  });
}
