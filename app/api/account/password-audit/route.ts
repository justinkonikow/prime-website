import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import { AGENT_COMP_COOKIE, readAgentCompSession } from '../../../../lib/agent-comp.mjs';
import { consumerDirectory } from '../../../../lib/consumer-portal.mjs';
import { exportPasswordAudit } from '../../../../lib/vow-password-record.mjs';

export async function POST() {
  const jar = await cookies();
  const session = await readAgentCompSession(jar.get(AGENT_COMP_COOKIE)?.value, process.env, Date.now());
  if (!session || session.admin !== true || session.licensed !== true) {
    return NextResponse.json({ error: 'Only a licensed agent administrator can export this record.' }, { status: 403 });
  }
  try {
    const body = await exportPasswordAudit({
      directory: consumerDirectory(process.env),
      key: process.env.VOW_PASSWORD_RECORD_KEY || '',
      actor: session.email,
    });
    return new NextResponse(body, {
      headers: {
        'content-type': 'text/plain; charset=utf-8',
        'content-disposition': 'attachment; filename="proptx-password-audit.txt"',
        'cache-control': 'no-store',
        'x-robots-tag': 'noindex',
      },
    });
  } catch {
    return NextResponse.json({ error: 'Password records are unavailable.' }, { status: 503 });
  }
}
