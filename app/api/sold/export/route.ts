import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import { readMemberSession } from '../../../../lib/member-session.mjs';
import { appendVowAudit, auditDirectory } from '../../../../lib/vow-audit.mjs';
import { clientAddress } from '../../../../lib/client-address.mjs';
import { BULK_EXPORT_REFUSAL } from '../../../../lib/vow-policy.mjs';

export async function GET(request: Request) {
  const jar = await cookies();
  const session = readMemberSession(jar.get('prime_member')?.value, process.env, Date.now());
  await appendVowAudit({
    directory: auditDirectory(),
    action: 'vow.export.blocked',
    actor: session?.email || '',
    role: session?.role || '',
    detail: { reason: 'bulk-export', count: 0, ip: clientAddress(request), sessionId: session?.sid || '' },
  });
  return NextResponse.json(
    { error: BULK_EXPORT_REFUSAL },
    { status: 403, headers: { 'cache-control': 'no-store', 'x-robots-tag': 'noindex, nofollow' } },
  );
}
