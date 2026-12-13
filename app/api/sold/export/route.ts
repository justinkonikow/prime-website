import { NextResponse } from 'next/server';
import { appendVowAudit, auditDirectory } from '../../../../lib/vow-audit.mjs';
import { BULK_EXPORT_REFUSAL } from '../../../../lib/vow-policy.mjs';

export async function GET() {
  await appendVowAudit({ directory: auditDirectory(), action: 'vow.export.blocked', detail: { reason: 'bulk-export' } });
  return NextResponse.json(
    { error: BULK_EXPORT_REFUSAL },
    { status: 403, headers: { 'cache-control': 'no-store', 'x-robots-tag': 'noindex, nofollow' } },
  );
}
