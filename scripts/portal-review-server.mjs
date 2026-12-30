// Local browser QA only: mock email to a private temporary file, no feed/CRM
// access and no external mail delivery. Never packaged as production runtime.
import http from 'node:http';
import {createHash} from 'node:crypto';
const termsText='Synthetic browser test notice only. No legally binding agreement, subscription or live account is created.';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { createVowAccounts } from '../lib/vow-accounts.mjs';
import { createPortalHandler } from '../lib/vow-http.mjs';
import { createVowClient } from '../lib/vow-client.mjs';
import { acceptLead } from '../lib/leads.mjs';
const soldFixtures = process.argv.includes('--sold-fixtures');
const soldRetryFixture=process.argv.includes('--sold-retry-fixture');
let soldRetryFailed=false;
const intakeFixtures = process.argv.includes('--intake-fixtures');
const logoutOutageOnce = process.argv.includes('--logout-outage-once');
const publicFixtures=process.argv.includes('--public-fixtures'),publicOutageOnce=process.argv.includes('--public-outage-once');
const port=Number(process.argv.find(a=>a.startsWith('--port='))?.split('=')[1]||5292);
const leadDelay=Number(process.argv.find(a=>a.startsWith('--lead-delay-ms='))?.split('=')[1]||0);
if(![5292,5296].includes(port)||!Number.isInteger(leadDelay)||leadDelay<0||leadDelay>20000||(publicFixtures&&port!==5296))throw Error('Use the separate loopback5296 public fixture; bounded delay only');
if(logoutOutageOnce&&(port!==5296||!soldFixtures))throw Error('Logout outage requires the separate5296 sold fixture');
const directory = await fs.mkdtemp(path.join(os.tmpdir(),'prime-portal-browser-'));
const origin = 'http://127.0.0.1:'+port;
let publicRequests=0,logoutRequests=0;
const publicRows=Array.from({length:25},(_,i)=>({ListingKey:'SYNTHETIC-PUBLIC-'+(i+1),ListingId:'SYNTHETIC-PUBLIC-'+(i+1),StandardStatus:'Active',MlsStatus:'New',TransactionType:'For Sale',UnparsedAddress:'SYNTHETIC PUBLIC QA '+(i+1),City:'London',PropertyType:i===1?'Farm':'Residential',PropertySubType:i===1?'Farm':'Detached',ListPrice:500000+i*100000,BedroomsTotal:3,BathroomsTotalInteger:2,ListOfficeName:'SYNTHETIC PUBLIC BROKERAGE',PublicRemarks:'Fictional browser test property. No real listing or offering.',InternetEntireListingDisplayYN:true,InternetAddressDisplayYN:true}));
const accounts = createVowAccounts({directory,termsVersion:'SYNTHETIC-NONBINDING-ONLY',termsDigest:createHash('sha256').update(termsText).digest('hex'),privacyVersion:'SYNTHETIC-NONBINDING-ONLY',consumerAccessApproved:soldFixtures,
  ...(intakeFixtures?{deliverVerifiedAccount:async job=>{await fs.writeFile(path.join(directory,'synthetic-intake.json'),JSON.stringify(job),{mode:0o600});return {delivered:true,reference:'synthetic-no-external-delivery'};}}:{}),
  sendVerification:async ({token}) => fs.writeFile(path.join(directory,'verification-link.json'),JSON.stringify({url:origin+'/account#verify='+token}),{mode:0o600})});
const soldClient = soldFixtures ? createVowClient({enabled:true,resolveSession:req=>accounts.resolveSession(String(req.headers.cookie||'').match(/(?:^|;\s*)prime_portal_session=([^;]+)/)?.[1]),env:{TREB_VOW_TOKEN:'synthetic-test-not-real'},fetchImpl:async url=>{
  const query=new URL(url);
  let fixtures=JSON.parse(await fs.readFile('tests/fixtures/vow-sold.json','utf8'));
  if(soldRetryFixture){
    fixtures=Array.from({length:25},(_,i)=>({...fixtures[0],ListingKey:'SYNTHETIC-RETRY-'+i,UnparsedAddress:'SYNTHETIC RETRY '+i}));
    if(query.searchParams.get('$skip')==='24'&&!soldRetryFailed){soldRetryFailed=true;return {ok:false,status:503,json:async()=>({})};}
  }
  const skip=Number(query.searchParams.get('$skip')||0),top=Number(query.searchParams.get('$top')||24);
  const value=fixtures.slice(skip,skip+top);
  return {ok:true,json:async()=>({value,...(skip+value.length<fixtures.length?{'@odata.nextLink':'synthetic-next'}:{})})};
}}) : null;
const portal = createPortalHandler({enabled:true,origin,accounts,soldClient,termsText,documents:{termsUrl:'/synthetic-portal-terms',privacyUrl:'/synthetic-privacy',serviceIntakeRequired:intakeFixtures}});
const root = path.resolve(process.argv.find(a=>a.startsWith('--dist='))?.slice('--dist='.length)||'dist');
await fs.access(path.join(root,'index.html'));
const server = http.createServer(async (req,res) => {
  try {
    const url = new URL(req.url,origin);
    if(logoutOutageOnce&&url.pathname==='/api/portal/logout'&&req.method==='POST'&&++logoutRequests===1){
      res.writeHead(503,{'Content-Type':'application/json','Cache-Control':'no-store'});
      return res.end(JSON.stringify({error:'Synthetic sign-out interruption. No server session revoked.'}));
    }
    if(publicFixtures&&url.pathname.startsWith('/synthetic-proxy/')){res.writeHead(200,{'Content-Type':'application/json','Cache-Control':'no-store'});return res.end(JSON.stringify({value:[]}));}
    if(publicFixtures&&url.pathname==='/api/listings'){
      if(publicOutageOnce&&++publicRequests===1){res.writeHead(503,{'Content-Type':'application/json'});return res.end(JSON.stringify({error:'Synthetic property search outage. Please retry.'}));}
      let rows=publicRows.filter(r=>!url.searchParams.get('q')||r.UnparsedAddress.toLowerCase().includes(url.searchParams.get('q').toLowerCase()));
      const asset=url.searchParams.get('asset');if(asset&&asset!=='All')rows=rows.filter(r=>asset==='farm'?r.PropertyType==='Farm':r.PropertyType==='Residential');
      const page=Math.max(1,Number(url.searchParams.get('page'))||1),value=rows.slice((page-1)*24,page*24);
      res.writeHead(200,{'Content-Type':'application/json','Cache-Control':'no-store'});return res.end(JSON.stringify({value,count:rows.length,page,hasNext:page*24<rows.length}));
    }
    if(publicFixtures&&url.pathname.startsWith('/api/listing/')){
      const row=publicRows.find(r=>r.ListingKey===decodeURIComponent(url.pathname.slice(13)));
      res.writeHead(row?200:404,{'Content-Type':'application/json'});return res.end(JSON.stringify(row?{value:row}:{error:'Synthetic property not found.'}));
    }
    if(publicFixtures&&url.pathname==='/api/leads'&&req.method==='POST'){
      let body='';for await(const chunk of req){body+=chunk;if(body.length>12000){res.writeHead(413);return res.end();}}
      let result;try{result=await acceptLead(JSON.parse(body),{env:{PRIME_TEST_MODE:'1'},directory:path.join(directory,'synthetic-public-leads')});}catch{result={status:400,body:{ok:false,error:'Invalid synthetic inquiry.'}};}
      if(leadDelay)await new Promise(resolve=>setTimeout(resolve,leadDelay));
      res.writeHead(result.status,{'Content-Type':'application/json','Cache-Control':'no-store'});return res.end(JSON.stringify(result.body));
    }
    if (url.pathname==='/synthetic-inbox') {
      let link;
      try {link=JSON.parse(await fs.readFile(path.join(directory,'verification-link.json'),'utf8')).url;}catch{}
      res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store','X-Robots-Tag':'noindex, nofollow','Content-Security-Policy':"default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; frame-ancestors 'none'"});
      const safeLink=typeof link==='string'&&link.startsWith(origin+'/account#verify=')?link.replace(/&/g,'&amp;').replace(/"/g,'&quot;').replace(/</g,'&lt;'):null;
      return res.end('<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><title>PRIME demo inbox</title><style>body{font:18px system-ui;max-width:700px;margin:48px auto;padding:24px;line-height:1.6}a{color:#174d3c}</style><h1>Synthetic demo inbox</h1><p>No email was sent. This temporary local inbox contains only the latest synthetic verification link. Use a made-up name and an email ending in example.invalid.</p>'+(safeLink?'<p><a href="'+safeLink+'">Open demo verification and choose your test password</a></p>':'<p>No demo message yet. Register on the account screen, then refresh this page.</p>')+'<p><a href="/account">Return to the account screen</a></p>');
    }
    if (await portal(req,res,url)) return;
    if (url.pathname.startsWith('/synthetic-')) {res.writeHead(200,{'Content-Type':'text/plain'});return res.end('Synthetic browser test notice only. No legally binding agreement, subscription or live account is created.');}
    if (url.pathname.startsWith('/api/')) {res.writeHead(503);return res.end('{}');}
    const file = path.resolve(root,'.'+url.pathname);
    if (!file.startsWith(root+path.sep)) {res.writeHead(403);return res.end();}
    let bytes,ext=path.extname(file);
    try {bytes=await fs.readFile(file);} catch {bytes=await fs.readFile(path.join(root,'index.html'));ext='.html';}
    if (ext==='.html' && (soldFixtures || intakeFixtures || publicFixtures)) bytes=Buffer.from(bytes.toString().replace('<body>','<body><aside style="padding:12px;background:#fff0b8;color:#171717">SYNTHETIC LOCAL QA ONLY — no live listing data, emails or binding agreements. Use a made-up name and an example.invalid email. <a href="/synthetic-inbox">Open demo inbox</a>. Search <strong>Synthetic City</strong> to review sold-result examples.</aside>'));
    if(ext==='.html'&&publicFixtures){bytes=Buffer.from(bytes.toString().replace('<head>','<head><script>window.AMPRE_CONFIG={proxyUrl:"/synthetic-proxy",token:"",mode:"synthetic"};</script>'));res.setHeader('Content-Security-Policy',"default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self'; font-src 'self' data:");}
    res.writeHead(200,{'Content-Type':({'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.png':'image/png','.jpg':'image/jpeg','.woff2':'font/woff2','.otf':'font/otf'}[ext]||'application/octet-stream')});res.end(bytes);
  } catch {res.writeHead(503);res.end('Local review unavailable');}
});
server.listen(port,'127.0.0.1',()=>console.log(JSON.stringify({url:origin+(publicFixtures?'/listings':'/account'),privateFixtureDirectory:directory,emailMode:'mock-file-only'})));
process.on('SIGTERM',()=>server.close(async()=>{await fs.rm(directory,{recursive:true,force:true});process.exit(0);}));
process.on('SIGINT',()=>process.kill(process.pid,'SIGTERM'));
