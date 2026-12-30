// Private operational check for the website's sold-data adapter. This never
// prints, stores or sends a listing field to an AI service or test report.
import { readFileSync } from 'node:fs';
import { soldFeedQuery } from '../lib/vow-client.mjs';
import { mapSoldRecord } from '../lib/vow-data.mjs';

const envPath = process.argv[2];
if (!envPath) throw Error('Pass the existing private VOW environment file path.');
const env = Object.fromEntries(readFileSync(envPath, 'utf8').split(/\r?\n/)
  .filter(line => /^[A-Za-z_][A-Za-z_0-9]*=/.test(line))
  .map(line => {
    const index = line.indexOf('=');
    let value = line.slice(index + 1).trim();
    if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) value = value.slice(1, -1);
    return [line.slice(0, index), value];
  }));
const base = env.TREB_VOW_BASE_URL || 'https://query.ampre.ca/odata';
const url = new URL(base);
if (url.protocol !== 'https:' || url.hostname !== 'query.ampre.ca' ||
    url.pathname.replace(/\/$/, '') !== '/odata' || url.search || url.hash ||
    !env.TREB_VOW_TOKEN) throw Error('Existing VOW configuration is unavailable.');
const response = await fetch(base.replace(/\/$/, '') + '/Property?' + soldFeedQuery('London', 3), {
  headers: { Authorization: 'Bearer ' + env.TREB_VOW_TOKEN, Accept: 'application/json' },
  redirect: 'error', cache: 'no-store', signal: AbortSignal.timeout(20000),
});
if (!response.ok) throw Error('Website sold-feed query failed with HTTP ' + response.status);
const payload = await response.json();
if (!Array.isArray(payload?.value) || payload.value.length > 3) throw Error('Invalid sold-feed response.');
const rows = payload.value;
const mapped = rows.map(mapSoldRecord);
const priceFaithful = rows.every((row, i) => mapped[i] && mapped[i].soldPrice === Number(row.ClosePrice));
const scopeFaithful = rows.every((row, i) => mapped[i] && row.MlsStatus === 'Sold' &&
  row.InternetEntireListingDisplayYN === true &&
  (row.City === 'London' || row.City?.startsWith('London ')));
const datePresent = mapped.every(row => row?.soldDate !== null);
const attributionPresent = mapped.every(row => row?.listOfficeName !== null);
const passed = rows.length > 0 && priceFaithful && scopeFaithful && datePresent && attributionPresent;
console.log(JSON.stringify({ check: 'PRIME website sold feed', returnedRows: rows.length,
  priceFaithful, scopeFaithful, datePresent, attributionPresent, passed,
  limitation: 'Checks source mapping and sample integrity only; no independent price or complete market coverage verification.' }));
if (!passed) process.exitCode = 1;
