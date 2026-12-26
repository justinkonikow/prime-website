import { NextResponse } from 'next/server';
import { createMailTransport } from '../../../lib/mail-transport.mjs';

const INBOX = 'info@primebrokerage.ca';

export async function POST(request: Request) {
  let raw: { email?: string } = {};
  try { raw = await request.json(); } catch { return NextResponse.json({ ok: false, error: 'Invalid request.' }, { status: 400 }); }
  const email = String(raw.email || '').trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) {
    return NextResponse.json({ ok: false, error: 'Please enter a valid email address.' }, { status: 400 });
  }
  const env = process.env;
  if (env.PRIME_TEST_MODE === '1') return NextResponse.json({ ok: true, testOnly: true });
  if (!env.SMTP_HOST || !env.SMTP_USER || !env.SMTP_PASS || !env.MAIL_FROM) {
    return NextResponse.json({ ok: false, error: 'Email info@primebrokerage.ca with Unsubscribe in the subject, or call 519-473-9992.' }, { status: 503 });
  }
  const transport = createMailTransport(env);
  const result = await transport.sendMail({
    to: INBOX,
    from: { name: 'PRIME Website', address: env.MAIL_FROM },
    replyTo: email,
    subject: 'Unsubscribe',
    text: 'Unsubscribe market updates for ' + email + '.\nPRIME Real Estate Brokerage\n519-473-9992',
  });
  const accepted = Array.isArray(result.accepted) ? result.accepted : [];
  if (!accepted.some(value => String(value).toLowerCase() === INBOX)) {
    return NextResponse.json({ ok: false, error: 'Call 519-473-9992.' }, { status: 503 });
  }
  return NextResponse.json({ ok: true }, { headers: { 'cache-control': 'no-store' } });
}
