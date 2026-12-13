// Private operator diagnostic. Never print provider rows, keys or mapped fields.
// Each market is one inquiry bounded to at most 100 records. No account/session fabrication.
import fs from 'node:fs/promises';
import {soldFeedQuery,rowInSoldMarket,MEMBER_RESIDENTIAL_TYPES} from '../lib/vow-client.mjs';
import {mapSoldRecord} from '../lib/vow-data.mjs';
const [configuration,output]=process.argv.slice(2);
if(!configuration||!output)throw Error('Existing private configuration and new aggregate evidence path required');
const env=Object.fromEntries((await fs.readFile(configuration,'utf8')).split(/\r?\n/).filter(l=>/^[A-Za-z_][A-Za-z_0-9]*=/.test(l)).map(l=>{const i=l.indexOf('=');let v=l.slice(i+1).trim();if((v.startsWith('"')&&v.endsWith('"'))||(v.startsWith("'")&&v.endsWith("'")))v=v.slice(1,-1);return[l.slice(0,i),v];}));
if(!env.TREB_VOW_TOKEN||new URL(env.TREB_VOW_BASE_URL||'https://query.ampre.ca/odata').href!=='https://query.ampre.ca/odata')throw Error('Existing source configuration requires review');
const deadline=Date.now()+90000,checks=[];let requests=0;
for(const market of ['Grand Bend','Exeter','London','St. Thomas','Strathroy-Caradoc']){
 const check={market,pages:[],retrieved:0,duplicates:0,scopeFailures:0,typeFailures:0,withheld:0,addressWithholdingFailures:0,sourceMappingFailures:0,descendingDateFailures:0};checks.push(check);
 const seen=new Set();let previous=null;
 for(let page=1;page<=5;page++){
  if(Date.now()>=deadline){check.boundReached=true;break;}
  const offset=(page-1)*24,size=Math.min(24,100-offset),p={page,offset,requested:size,status:null};check.pages.push(p);
  try{
   requests++;const response=await fetch('https://query.ampre.ca/odata/Property?'+soldFeedQuery(market,size,offset,true),{headers:{Authorization:'Bearer '+env.TREB_VOW_TOKEN,Accept:'application/json'},redirect:'error',cache:'no-store',signal:AbortSignal.timeout(Math.min(15000,Math.max(1,deadline-Date.now())))});p.status=response.status;
   if(!response.ok){p.failed=true;break;}const data=await response.json();
   if(!Array.isArray(data.value)||data.value.length>size){p.invalidShape=true;break;}
   p.returned=data.value.length;p.hasNext=typeof data['@odata.nextLink']==='string'&&!!data['@odata.nextLink'];
   for(const row of data.value){
    check.retrieved++;if(seen.has(row.ListingKey))check.duplicates++;seen.add(row.ListingKey);
    if(!rowInSoldMarket(row,market))check.scopeFailures++;
    if(!MEMBER_RESIDENTIAL_TYPES.includes(row.PropertyType))check.typeFailures++;
    const mapped=mapSoldRecord(row);if(!mapped){check.withheld++;continue;}
    if(row.InternetAddressDisplayYN!==true&&mapped.address!==null)check.addressWithholdingFailures++;
    const validPrice=(typeof row.ClosePrice==='number'||typeof row.ClosePrice==='string')&&String(row.ClosePrice).trim()&&Number.isFinite(Number(row.ClosePrice))&&Number(row.ClosePrice)>0;
    if(mapped.soldPrice!==(validPrice?Number(row.ClosePrice):null))check.sourceMappingFailures++;
    if(previous&&mapped.soldDate&&mapped.soldDate>previous)check.descendingDateFailures++;
    if(mapped.soldDate)previous=mapped.soldDate;
   }
   if(!p.hasNext||data.value.length<size)break;
  }catch{p.failed=true;break;}
 }
 check.uniqueKeys=seen.size;check.inquiryCapRespected=check.retrieved<=100;
}
const report={checkedAt:new Date().toISOString(),readOnly:true,requests,maximumRequests:25,maximumRowsPerInquiry:100,checks,protectedRecordsOrFieldsWritten:false,actualUserAcceptance:false,independentSaleAccuracyVerified:false,completeInventoryVerified:false,limitation:'Bounded provider offset pagination under current production ordering. Only aggregate counts/booleans written; private keys and records stay in process memory. No atomic snapshot or independent source comparison; a passing sample cannot establish all-row completeness, stable future ordering or removal/refresh acceptance.'};
await fs.writeFile(output,JSON.stringify(report,null,2)+'\n',{flag:'wx',mode:0o600});console.log(JSON.stringify(report));
