import fs from 'node:fs/promises';

const base = process.env.SMOKE_BASE || 'https://prototype.primebrokerage.ca';
const logFile = process.env.SMOKE_LOG || '/tmp/prime-durable.log';

const response = await fetch(base.replace(/\/$/, '') + '/api/durable-sentinel/', {
  headers: { 'user-agent': 'prime-smoke-check', accept: 'text/plain' },
});
const body = (await response.text()).trim();
const verdict = body === 'PASS' ? 'PASS' : 'FAIL';
await fs.writeFile(logFile, verdict + '\n', { mode: 0o600 });
console.log(verdict);
if (verdict !== 'PASS') process.exitCode = 1;
