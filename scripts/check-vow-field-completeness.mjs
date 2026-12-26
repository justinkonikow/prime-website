// Private operator diagnostic: provider counts only, no listing rows/fields.
// This is neither a user session nor independent market/price verification.
import fs from 'node:fs/promises';
import {soldFeedQuery} from '../lib/vow-client.mjs';
const [file,output]=process.argv.slice(2);
if(!file||!output)throw Error('Existing private source and new aggregate output required');
const env=Object.fromEntries((await fs.readFile(file,'utf8')).split(/\r?\n/).filter(l=>/^[A-Za-z_][A-Za-z_0-9]*=/.test(l)).map(l=>{const i=l.indexOf('=');let v=l.slice(i+1).trim();if((v.startsWith('"')&&v.endsWith('"'))||(v.startsWith("'")&&v.endsWith("'")))v=v.slice(1,-1);return[l.slice(0,i),v];}));
if(!env.TREB_VOW_TOKEN||(env.TREB_VOW_BASE_URL||'https://query.ampre.ca/odata')!=='https://query.ampre.ca/odata')throw Error('Existing source requires private review');
const checkedAt=new Date().toISOString(),deadline=Date.now()+60000,checks=[];
const cells=[['eligibleTotal',null],['positiveSoldPrice','ClosePrice gt 0'],['missingSoldPrice','ClosePrice eq null'],['nonpositiveSoldPrice','ClosePrice le 0'],['missingSoldDate','CloseDate eq null'],['missingListingBrokerage',"(ListOfficeName eq null or ListOfficeName eq '')"]];
let requests=0;
for(const[label,predicate]of cells){
 const check={label,httpStatus:null,count:null,zeroRowsReturned:false};checks.push(check);
 if(Date.now()>=deadline){check.result='Diagnostic time bound reached; unknown';continue;}
 const p=new URLSearchParams(soldFeedQuery('London',0,0,true));p.delete('$orderby');p.set('$select','ListingKey');p.set('$count','true');
 if(predicate)p.set('$filter',p.get('$filter')+' and '+predicate);
 try{
  requests++;const response=await fetch('https://query.ampre.ca/odata/Property?'+[...p].map(([k,v])=>k+'='+encodeURIComponent(v)).join('&'),{headers:{Authorization:'Bearer '+env.TREB_VOW_TOKEN,Accept:'application/json'},redirect:'error',cache:'no-store',signal:AbortSignal.timeout(Math.min(10000,Math.max(1,deadline-Date.now())))});check.httpStatus=response.status;
  if(!response.ok){check.result='Provider count unavailable; field completeness unknown';continue;}
  const data=await response.json();if(!Array.isArray(data?.value)||data.value.length!==0||!Number.isSafeInteger(data['@odata.count'])||data['@odata.count']<0){check.result='Unexpected zero-row/count response; unknown';continue;}
  check.count=data['@odata.count'];check.zeroRowsReturned=true;
 }catch{check.result='Bounded diagnostic failed; unknown';}
}
const counts=Object.fromEntries(checks.map(c=>[c.label,c.count]));
const pricePartitionReconciles=['eligibleTotal','positiveSoldPrice','missingSoldPrice','nonpositiveSoldPrice'].every(k=>counts[k]!==null)?counts.eligibleTotal===counts.positiveSoldPrice+counts.missingSoldPrice+counts.nonpositiveSoldPrice:null;
const result={checkedAt,market:'London',scope:'Eligible Sold/For Sale/residential/display-permitted/post-2003 feed scope',readOnly:true,diagnosticOnly:true,requests,maximumRequests:6,requestedListingRows:0,checks,pricePartitionReconciles,protectedRecordsOrFieldsWritten:false,customerDataUsed:false,fabricatedSessionsUsed:false,independentPriceAccuracyVerified:false,completeMarketInventoryVerified:false,actualParticipantAcceptance:false,limitation:'Separate provider count requests are not an atomic snapshot. Missing-value counts describe this filtered feed only, not independent sale truth, all market sales, licensed archive scope, future availability, refresh/removal performance or hosted user acceptance. A zero missing count does not prove every value is accurate. Missing/denied counts remain unknown.'};
await fs.writeFile(output,JSON.stringify(result,null,2)+'\n',{flag:'wx',mode:0o600});console.log(JSON.stringify(result));
