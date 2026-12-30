import fs from 'node:fs';

const base = (process.env.DETAIL_CHECK_BASE || 'https://prototype.primebrokerage.ca').replace(/\/$/, '');
const logPath = process.env.DETAIL_CHECK_LOG || '/tmp/prime-detail-check.log';
const limit = Math.min(8, Math.max(1, Number(process.env.DETAIL_CHECK_N || 5)));

function writeLog(text) {
  fs.writeFileSync(logPath, text, { mode: 0o600 });
}

async function main() {
  const headers = { 'user-agent': 'prime-smoke-check', accept: 'text/html' };
  const notes = [];
  try {
    const search = await fetch(base + '/listings/?asset=residential&transaction=sale', { headers, redirect: 'follow' });
    const html = await search.text();
    const hrefs = [];
    const pattern = /href="(\/listings\/[^"]+\/)"/g;
    let match;
    while ((match = pattern.exec(html)) && hrefs.length < limit) {
      const href = match[1];
      if (href === '/listings/' || hrefs.includes(href)) continue;
      hrefs.push(href);
    }
    if (search.status !== 200 || !hrefs.length) {
      writeLog('search status=' + search.status + ' cards=' + hrefs.length);
      console.log('FAIL');
      return;
    }
    let failures = 0;
    for (const href of hrefs) {
      const response = await fetch(base + href, { headers, redirect: 'follow' });
      const body = await response.text();
      const marker = body.includes('Listing unavailable');
      if (response.status !== 200 || marker) {
        failures += 1;
        notes.push('status=' + response.status + ' marker=' + marker);
      }
    }
    writeLog(notes.join('\n'));
    console.log(failures ? 'FAIL ' + failures : 'PASS');
  } catch {
    writeLog('request-failed');
    console.log('FAIL');
  }
}

main();
