import { NextResponse } from 'next/server';
import { AccountError } from '../../../../lib/vow-accounts.mjs';
import { adminRequestAuthorized } from '../../../../lib/vow-access.mjs';
import { consumerAccounts } from '../../../../lib/consumer-portal.mjs';

export const dynamic = 'force-dynamic';

const JSON_HEADERS = { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex, nofollow' };

function json(status: number, body: Record<string, unknown>) {
  return new NextResponse(JSON.stringify(body), { status, headers: JSON_HEADERS });
}

export async function POST(request: Request) {
  const auth = adminRequestAuthorized(request, process.env);
  if (!auth.ok) return json(auth.status || 503, { error: auth.error || 'Admin access is unavailable.' });
  try {
    const text = await request.text();
    if (text.length > 4000) return json(413, { error: 'That request is too large.' });
    const input = JSON.parse(text);
    if (!input || typeof input !== 'object' || Array.isArray(input)) return json(400, { error: 'Invalid request.' });
    if (typeof input.revoked !== 'boolean') return json(400, { error: 'Set revoked to true or false.' });
    const result = await consumerAccounts().setEmailRevoked(input.email, input.revoked);
    return json(200, result);
  } catch (error) {
    const status = error instanceof AccountError ? error.status : 400;
    const safe = status === 400 || status === 403 || status === 404;
    return json(safe ? status : 503, { error: safe && error instanceof Error ? error.message : 'Admin access is unavailable.' });
  }
}

export async function GET(request: Request) {
  const auth = adminRequestAuthorized(request, process.env);
  if (!auth.ok) return json(auth.status || 503, { error: auth.error || 'Admin access is unavailable.' });
  return json(405, { error: 'Use POST to revoke or restore VOW access.' });
}
