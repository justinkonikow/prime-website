import fs from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const PROMISE = 'A PRIME local specialist is reviewing your home now and will reach out shortly with your value range.';
const FOLLOW = 'A PRIME local specialist is reviewing your home now and will reach out shortly with your value range.';
const PICKER_NOTE = "No time works? We'll email your value range either way.";
const WATCH = 'Ask PRIME to watch this area';

export function visibleHtml(html) {
  return String(html || '')
    .replace(/<script[\s\S]*?<\/script>/gi, '')
    .replace(/<style[\s\S]*?<\/style>/gi, '')
    .replace(/&#x27;|&#39;|&apos;/gi, "'");
}

function hasAnalytics(html) {
  return /gtag|googletagmanager|G-VJ35R91YHD/i.test(String(html || ''));
}

function hasNoindex(sample) {
  return /noindex/i.test(sample.robots || '') || /noindex/i.test(sample.body || '');
}

function soldRows(html) {
  const visible = visibleHtml(html);
  return /sold-card|data-listing-card|ClosePrice|ListingKey|UnparsedAddress|\$[0-9]/.test(visible);
}

export function smokeFindings(samples) {
  const errors = [];
  const need = (ok, message) => { if (!ok) errors.push(message); };
  const health = samples.health || {};
  need(health.status === 200, 'health is 200');
  need(hasNoindex(health), 'health sends noindex');
  need(!hasAnalytics(health.body), 'health has no analytics tag');

  for (const name of ['home', 'soldPage']) {
    const sample = samples[name] || {};
    need(sample.status === 200, name + ' is 200');
    need(hasNoindex(sample), name + ' sends noindex');
    need(!hasAnalytics(sample.body), name + ' has no analytics tag');
  }

  for (const name of ['soldApi', 'soldApiSlash']) {
    const sample = samples[name] || {};
    need(sample.status === 401, name + ' is 401');
    need(!/ClosePrice|ListingKey|UnparsedAddress/.test(sample.body || ''), name + ' has no sold fields');
  }

  need(!soldRows((samples.soldPage || {}).body), 'signed-out sold page failed the gate');

  const previews = samples.previews || {};
  for (const [flag, path] of [['soon', 'soon'], ['plan', 'plan'], ['curious', 'curious'], ['thanksSoon', 'soon'], ['thanksPlan', 'plan'], ['thanksCurious', 'curious']]) {
    const sample = previews[flag] || {};
    const visible = visibleHtml(sample.body);
    need(sample.status === 200, flag + ' preview is 200');
    need(hasNoindex(sample), flag + ' preview sends noindex');
    need(!hasAnalytics(sample.body), flag + ' preview has no analytics tag');
    need(visible.includes('data-value-path="' + path + '"'), flag + ' renders ' + path);
    const dayCount = (visible.match(/within one business day/g) || []).length;
    if (path === 'soon' || path === 'plan') {
      need(visible.includes(FOLLOW), flag + ' renders the one follow-up sentence');
      need(dayCount === 0, flag + ' does not use the slow one-business-day promise');
      need(visible.includes(PICKER_NOTE), flag + ' renders the picker note');
      need(visible.includes('Request this time'), flag + ' renders the session button');
      need(!/call you today|business morning/i.test(visible), flag + ' does not promise a same-day call');
    }
    if (path === 'curious') {
      need(visible.includes(PROMISE), flag + ' renders the email promise');
      need(dayCount === 0, flag + ' does not use the slow one-business-day promise');
      need(visible.includes(WATCH), flag + ' renders the area watch link');
      need(visible.includes('tel:+15194739992'), flag + ' renders the office phone link');
      need(!visible.includes('Pick a time for your call'), flag + ' does not open the picker');
      need(visible.includes("Thanks, we've got your request."), flag + ' thanks the visitor');
      need(!visible.includes('Request this time'), flag + ' does not offer a session');
    }
  }
  return errors;
}

export function soldGateResult(samples) {
  return smokeFindings(samples).some(item => /sold/i.test(item)) ? 'FAIL' : 'PASS';
}

async function grab(base, pathname) {
  const response = await fetch(base + pathname, {
    headers: { 'user-agent': 'prime-smoke-check', accept: 'text/html' },
    redirect: 'manual',
  });
  return {
    status: response.status,
    robots: response.headers.get('x-robots-tag') || '',
    body: await response.text(),
  };
}

export async function writeSmokeLog(findings, file) {
  const target = file || process.env.SMOKE_LOG || '/tmp/prime-smoke.log';
  await fs.mkdir(path.dirname(target), { recursive: true, mode: 0o700 });
  const lines = findings.length ? findings : ['checks completed'];
  await fs.writeFile(target, lines.join('\n') + '\n', { mode: 0o600 });
  await fs.chmod(target, 0o600);
  return findings.length ? 'FAIL' : 'PASS';
}

export function smokeBase(env = process.env) {
  return String(env.SMOKE_BASE_URL || env.SMOKE_BASE || 'https://prototype.primebrokerage.ca').replace(/\/$/, '');
}

async function main() {
  const base = smokeBase();
  let verdict = 'FAIL';
  try {
    const samples = {
      health: await grab(base, '/api/health'),
      home: await grab(base, '/'),
      soldApi: await grab(base, '/api/sold'),
      soldApiSlash: await grab(base, '/api/sold/'),
      soldPage: await grab(base, '/sold/'),
      previews: {
        soon: await grab(base, '/home-valuation/?preview=soon'),
        plan: await grab(base, '/home-valuation/?preview=plan'),
        curious: await grab(base, '/home-valuation/?preview=curious'),
        thanksSoon: await grab(base, '/home-valuation/?preview=thanks&timeline=soon'),
        thanksPlan: await grab(base, '/home-valuation/?preview=thanks&timeline=plan'),
        thanksCurious: await grab(base, '/home-valuation/?preview=thanks&timeline=curious'),
      },
    };
    verdict = await writeSmokeLog(smokeFindings(samples));
  } catch {
    verdict = await writeSmokeLog(['request failed']).catch(() => 'FAIL');
  }
  console.log(verdict);
  if (verdict !== 'PASS') process.exitCode = 1;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch(() => {
    console.log('FAIL');
    process.exitCode = 1;
  });
}
