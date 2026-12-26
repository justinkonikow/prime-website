// Operator-only, aggregate counts with top=0. No records or protected fields saved.
// Provider-reported counts do not establish entitlement or independent completeness.
import fs from 'node:fs/promises';
import {soldFeedQuery,MEMBER_RESIDENTIAL_TYPES} from '../lib/vow-client.mjs';
const [file,output]=process.argv.slice(2);
if(!file||!output)throw Error('Existing private configuration and new aggregate output required');
const env=Object.fromEntries((await fs.readFile(file,'utf8')).split(/\r?\n/).filter(l=>/^[A-Za-z_][A-Za-z_0-9]*=/.test(l)).map(l=>{const i=l.indexOf('=');let v=l.slice(i+1).trim();if((v.startsWith('"')&&v.endsWith('"'))||(v.startsWith("'")&&v.endsWith("'")))v=v.slice(1,-1);return [l.slice(0,i),v];}));
if(!env.TREB_VOW_TOKEN||new URL(env.TREB_VOW_BASE_URL||'https://query.ampre.ca/odata').href!=='https://query.ampre.ca/odata')throw Error('Existing connection requires private review');
const now=new Date(),cutoff=new Date(now);cutoff.setUTCFullYear(cutoff.getUTCFullYear()-2);const cutoffDate=cutoff.toISOString().slice(0,10),deadline=Date.now()+90000;
const markets=['Grand Bend','Exeter','London','St. Thomas','Strathroy-Caradoc'],checks=[];let requests=0;
for(const market of markets){
 const cells=[['allEligible',null],['rollingTwoYears','CloseDate ge '+cutoffDate],['olderThanTwoYears','CloseDate lt '+cutoffDate],['missingCloseDate','CloseDate eq null'],...MEMBER_RESIDENTIAL_TYPES.map(t=>[t,"PropertyType eq '"+t+"'"])];const summary={market,counts:[],partitionsReconcile:null};checks.push(summary);
 for(const [label,predicate] of cells){
  const check={label,httpStatus:null,count:null};summary.counts.push(check);
  if(Date.now()>=deadline){check.result='Session bound reached; unknown';continue;}
  const p=new URLSearchParams(soldFeedQuery(market,0,0,true));p.delete('$orderby');p.set('$select','ListingKey');p.set('$count','true');if(predicate)p.set('$filter',p.get('$filter')+' and '+predicate);
  try{
   requests++;const r=await fetch('https://query.ampre.ca/odata/Property?'+[...p].map(([k,v])=>k+'='+encodeURIComponent(v)).join('&'),{headers:{Authorization:'Bearer '+env.TREB_VOW_TOKEN,Accept:'application/json'},cache:'no-store',redirect:'error',signal:AbortSignal.timeout(Math.min(15000,Math.max(1,deadline-Date.now())))});check.httpStatus=r.status;
   if(!r.ok){check.result='Provider count denied/unavailable';continue;}
   const d=await r.json();if(!Array.isArray(d.value)||d.value.length!==0||!Number.isSafeInteger(d['@odata.count'])||d['@odata.count']<0){check.result='Unexpected zero-row/count shape';continue;}
   check.count=d['@odata.count'];check.zeroRowsReturned=true;
  }catch{check.result='Bounded count failed; unknown';}
 }
 const by=Object.fromEntries(summary.counts.map(c=>[c.label,c.count]));
 if(summary.counts.every(c=>c.count!==null))summary.partitionsReconcile={history:by.allEligible===by.rollingTwoYears+by.olderThanTwoYears+by.missingCloseDate,propertyTypes:by.allEligible===MEMBER_RESIDENTIAL_TYPES.reduce((n,t)=>n+by[t],0)};
}
const result={checkedAt:now.toISOString(),rollingCutoffDate:cutoffDate,readOnly:true,diagnosticOnly:true,requests,maximumRequests:35,requestedListingRows:0,protectedRecordsOrFieldsWritten:false,checks,licensedArchivePermissionVerified:false,independentCompletenessVerified:false,productionFreshnessVerified:false,limitation:'Provider-reported eligible Sold/For Sale/residential/display-permitted counts using existing exact market scope and post-2003 listing filter. Separate requests are not an atomic inventory snapshot. Zero is only the current filtered provider result, not absence of all sales or proof of entitlement. Older counts describe capability, not archive display permission.'};
await fs.writeFile(output,JSON.stringify(result,null,2)+'\n',{flag:'wx',mode:0o600});console.log(JSON.stringify(result));
