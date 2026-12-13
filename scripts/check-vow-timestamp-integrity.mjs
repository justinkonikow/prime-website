// Private operator diagnostic: zero listing rows, aggregate counts only.
// Timestamp presence is not update-speed, removal or independent accuracy acceptance.
import fs from 'node:fs/promises';
import {soldFeedQuery} from '../lib/vow-client.mjs';
const [file, output] = process.argv.slice(2);
if (!file || !output) throw Error('Existing private source and new aggregate output required');
const env = Object.fromEntries((await fs.readFile(file, 'utf8')).split(/\r?\n/)
  .filter(line => /^[A-Za-z_][A-Za-z_0-9]*=/.test(line)).map(line => {
    const i = line.indexOf('='); let value = line.slice(i + 1).trim();
    if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) value = value.slice(1, -1);
    return [line.slice(0, i), value];
  }));
if (!env.TREB_VOW_TOKEN || (env.TREB_VOW_BASE_URL || 'https://query.ampre.ca/odata') !== 'https://query.ampre.ca/odata')
  throw Error('Existing source requires private review');
const checkedAt = new Date().toISOString();
const futureThreshold = new Date(Date.now() + 5 * 60000).toISOString();
const deadline = Date.now() + 45000, checks = [];
let requests = 0;
for (const [label, predicate] of [
  ['eligibleTotal', null],
  ['missingModificationTimestamp', 'ModificationTimestamp eq null'],
  ['modificationBeyondFiveMinuteClockAllowance', 'ModificationTimestamp gt ' + futureThreshold],
]) {
  const check = {label, httpStatus:null, count:null, zeroRowsReturned:false}; checks.push(check);
  if (Date.now() >= deadline) { check.result = 'Diagnostic time bound reached; unknown'; continue; }
  const params = new URLSearchParams(soldFeedQuery('London', 0, 0, true));
  params.delete('$orderby'); params.set('$select', 'ListingKey'); params.set('$count', 'true');
  if (predicate) params.set('$filter', params.get('$filter') + ' and ' + predicate);
  try {
    requests++;
    const response = await fetch('https://query.ampre.ca/odata/Property?' + [...params].map(([k,v]) => k + '=' + encodeURIComponent(v)).join('&'), {
      headers:{Authorization:'Bearer ' + env.TREB_VOW_TOKEN, Accept:'application/json'}, redirect:'error', cache:'no-store',
      signal:AbortSignal.timeout(Math.min(10000, Math.max(1, deadline - Date.now()))),
    });
    check.httpStatus = response.status;
    if (!response.ok) { check.result = 'Provider count unavailable; unknown'; continue; }
    const data = await response.json();
    if (!Array.isArray(data?.value) || data.value.length !== 0 || !Number.isSafeInteger(data['@odata.count']) || data['@odata.count'] < 0) {
      check.result = 'Unexpected zero-row/count response; unknown'; continue;
    }
    check.count = data['@odata.count']; check.zeroRowsReturned = true;
  } catch { check.result = 'Bounded diagnostic failed; unknown'; }
}
const result = {checkedAt, futureThreshold, market:'London', scope:'Eligible Sold/For Sale/residential/display-permitted/post-2003 feed scope',
  readOnly:true, diagnosticOnly:true, requests, maximumRequests:3, requestedListingRows:0, checks,
  protectedRecordsOrFieldsWritten:false, customerDataUsed:false, fabricatedSessionsUsed:false,
  providerUpdateSpeedVerified:false, removalsVerified:false, independentPriceAccuracyVerified:false, actualParticipantAcceptance:false,
  limitation:'Separate counts are not an atomic snapshot. No missing or future timestamp does not prove dates are accurate, recently sold records arrive promptly, changed/withdrawn records propagate correctly, all market sales are covered, or any hosted participant journey succeeds. Older unchanged sold records are not automatically stale. A denied or failed query is unknown, never zero.'};
await fs.writeFile(output, JSON.stringify(result, null, 2) + '\n', {flag:'wx', mode:0o600});
console.log(JSON.stringify(result));
