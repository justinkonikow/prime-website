// Private operator diagnostic only. No listing records/fields are logged or saved.
// A recent source modification is sample evidence, not complete refresh acceptance.
import fs from 'node:fs/promises';
import {soldFeedQuery,rowInSoldMarket,MEMBER_RESIDENTIAL_TYPES} from '../lib/vow-client.mjs';
const [file,output]=process.argv.slice(2);
if(!file||!output)throw Error('Existing private source and new aggregate output required');
const env=Object.fromEntries((await fs.readFile(file,'utf8')).split(/\r?\n/).filter(l=>/^[A-Za-z_][A-Za-z_0-9]*=/.test(l)).map(l=>{const i=l.indexOf('=');let v=l.slice(i+1).trim();if((v.startsWith('"')&&v.endsWith('"'))||(v.startsWith("'")&&v.endsWith("'")))v=v.slice(1,-1);return [l.slice(0,i),v];}));
if(!env.TREB_VOW_TOKEN||new URL(env.TREB_VOW_BASE_URL||'https://query.ampre.ca/odata').href!=='https://query.ampre.ca/odata')throw Error('Existing configuration requires private review');
const markets=['Grand Bend','Exeter','London','St. Thomas','Strathroy-Caradoc'],checks=[];const now=Date.now();
for(const market of markets){
 const params=new URLSearchParams(soldFeedQuery(market,1,0,true));
 params.set('$select','ListingKey,City,CityRegion,PropertyType,MlsStatus,InternetEntireListingDisplayYN,ListingContractDate,ModificationTimestamp');params.set('$orderby','ModificationTimestamp desc');
 const query=[...params].map(([k,v])=>k+'='+encodeURIComponent(v)).join('&');let response;const check={requestedMarket:market,httpStatus:null};checks.push(check);
 try{
  response=await fetch('https://query.ampre.ca/odata/Property?'+query,{headers:{Authorization:'Bearer '+env.TREB_VOW_TOKEN,Accept:'application/json'},cache:'no-store',redirect:'error',signal:AbortSignal.timeout(20000)});
  check.httpStatus=response.status;
  if(!response.ok){check.result='Provider request denied/unavailable; freshness unknown';continue;}
  const p=await response.json();if(!Array.isArray(p?.value)||p.value.length>1){check.result='Unexpected provider response; unknown';continue;}
  check.hasSample=p.value.length===1;if(!p.value.length){check.result='No specimen; freshness unknown';continue;}
  const row=p.value[0],modified=typeof row.ModificationTimestamp==='string'?Date.parse(row.ModificationTimestamp):NaN;
  check.exactScope=rowInSoldMarket(row,market)&&MEMBER_RESIDENTIAL_TYPES.includes(row.PropertyType)&&row.MlsStatus==='Sold'&&row.InternetEntireListingDisplayYN===true;
  check.timestampValid=Number.isFinite(modified)&&modified>0;check.futureTimestamp=check.timestampValid&&modified>now+5*60000;
  check.sourceModificationWithin24Hours=check.timestampValid&&!check.futureTimestamp&&modified>=now-86400000;
  check.result=check.exactScope&&check.timestampValid&&!check.futureTimestamp?'Bounded source timestamp check completed':'Scope/timestamp requires private review';
 }catch{check.httpStatus=response?.status??null;check.result='Bounded source check failed; inspect privately';}
}
const result={checkedAt:new Date(now).toISOString(),readOnly:true,diagnosticOnly:true,requests:markets.length,checks,protectedRecordsOrFieldsWritten:false,customerDataUsed:false,fabricatedSessionsUsed:false,completeInventoryOrRefreshVerified:false,independentSalePriceVerified:false,limitation:'Latest modified eligible sold specimen at most per market. Does not establish provider update SLA, complete listing removals/history, all-row freshness or production cache refresh. Missing/older timestamps are unknown, not proof of an outage.'};
await fs.writeFile(output,JSON.stringify(result,null,2)+'\n',{flag:'wx',mode:0o600});console.log(JSON.stringify(result));
