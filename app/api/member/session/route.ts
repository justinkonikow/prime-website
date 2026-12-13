import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import { readMemberSession } from '../../../../lib/member-session.mjs';

const headers = { 'cache-control': 'no-store', 'x-robots-tag': 'noindex, nofollow' };

export async function GET() {
  const jar = await cookies();
  const session = readMemberSession(jar.get('prime_member')?.value, process.env, Date.now());
  if (!session) return NextResponse.json({ signedIn: false }, { headers });
  return NextResponse.json({
    signedIn: true,
    role: session.role,
    name: session.name,
    email: session.email,
  }, { headers });
}
