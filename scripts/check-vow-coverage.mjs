// Operator-only deterministic diagnostic. Never logs protected listing fields,
// credentials, requests, or raw errors. Not a consumer session or entitlement.
import fs from 'node:fs/promises';
import {soldFeedQuery,rowInSoldMarket,MEMBER_RESIDENTIAL_TYPES} from '../lib/vow-client.mjs';
import {mapSoldRecord} from '../lib/vow-data.mjs';
const [file,output]=process.argv.slice(2);
if(!file||!output)throw Error('Existing private environment and aggregate output paths required');
const env=Object.fromEntries((await fs.readFile(file,'utf8')).split(/\r?\n/).filter(l=>/^[A-Za-z_][A-Za-z_0-9]*=/.test(l)).map(l=>{const i=l.indexOf('=');let v=l.slice(i+1).trim();if((v.startsWith('"')&&v.endsWith('"'))||(v.startsWith("'")&&v.endsWith("'")))v=v.slice(1,-1);return [l.slice(0,i),v];}));
if(!env.TREB_VOW_TOKEN||new URL(env.TREB_VOW_BASE_URL||'https://query.ampre.ca/odata').href!=='https://query.ampre.ca/odata')throw Error('Existing configuration needs private review');
const markets=process.argv[4]?[process.argv[4]]:['London','Exeter','St. Thomas','Strathroy-Caradoc'];
if(markets.some(m=>m.length>100||/[\x00-\x1f]/.test(m)))throw Error('Invalid diagnostic municipality');
const byResidentialType=process.argv.includes('--by-residential-type');
const residentialOnly=process.argv.includes('--member-residential')||byResidentialType;
const categories=byResidentialType?MEMBER_RESIDENTIAL_TYPES:[null];
const checks=[];
for(const market of markets)for(const category of categories){
 const record=check=>checks.push({requestedMarket:market,...(category?{requestedPropertyCategory:category}:{}),...check});
 let response;
 try{
  let query=soldFeedQuery(market,1,0,residentialOnly);
  if(category){const params=new URLSearchParams(query);params.set('$filter',params.get('$filter')+" and PropertyType eq '"+category+"'");query=[...params].map(([key,value])=>key+'='+encodeURIComponent(value)).join('&');}
  response=await fetch('https://query.ampre.ca/odata/Property?'+query,{headers:{Authorization:'Bearer '+env.TREB_VOW_TOKEN,Accept:'application/json'},redirect:'error',cache:'no-store',signal:AbortSignal.timeout(20000)});
  if(!response.ok){record({httpStatus:response.status,passed:false,reason:'Provider request denied or unavailable'});continue;}
  const p=await response.json();
  if(!Array.isArray(p?.value)||p.value.length>1){record({httpStatus:200,passed:false,reason:'Unexpected provider shape'});continue;}
  if(!p.value.length){record({httpStatus:200,hasSample:false,passed:false,reason:'No specimen in this query; not evidence of complete absence'});continue;}
  const row=p.value[0],mapped=mapSoldRecord(row);
  const rawPrice=typeof row.ClosePrice==='number'||typeof row.ClosePrice==='string'?Number(row.ClosePrice):NaN;
  const expectedPrice=Number.isFinite(rawPrice)&&rawPrice>0?rawPrice:null;
  const residentialScope=!residentialOnly||MEMBER_RESIDENTIAL_TYPES.includes(row.PropertyType);
  const categoryScope=!category||row.PropertyType===category;
  const scope=residentialScope&&categoryScope&&row.MlsStatus==='Sold'&&rowInSoldMarket(row,market);
  const exactPrice=!!mapped&&mapped.soldPrice===expectedPrice;
  const attribution=!!mapped?.listOfficeName;
  const datePresent=!!mapped?.soldDate;
  const optOutRespected=!!mapped&&row.InternetEntireListingDisplayYN===true&&(row.InternetAddressDisplayYN===true||mapped.address===null);
  record({httpStatus:200,hasSample:true,residentialScopePassed:residentialScope,requestedCategoryPassed:categoryScope,scopePassed:scope,exactSourcePriceMapping:exactPrice,attributionPresent:attribution,soldDatePresent:datePresent,optOutRespected,passed:scope&&exactPrice&&attribution&&datePresent&&optOutRespected});
 }catch{record({httpStatus:response?.status??null,passed:false,reason:'Bounded diagnostic failed; inspect provider/schema privately'});}
}
const result={checkedAt:new Date().toISOString(),readOnly:true,diagnosticOnly:true,residentialOnly,byResidentialType,protectedRecordsWritten:false,customerDataUsed:false,fabricatedSessionsUsed:false,checks,allRequestedMarketsHavePassingSpecimen:markets.every(m=>checks.some(c=>c.requestedMarket===m&&c.passed)),allRequestedChecksPassed:checks.every(c=>c.passed),completeInventoryVerified:false,independentSalePriceVerified:false,agentUseAuthorized:false,limitation:'At most one latest returned specimen per requested market/category. No specimen is an unverified cell, not proof of absent sales. Not complete geography, type, history/archive, freshness or independent price acceptance.'};
await fs.writeFile(output,JSON.stringify(result,null,2)+'\n',{flag:'wx',mode:0o600});console.log(JSON.stringify(result));
