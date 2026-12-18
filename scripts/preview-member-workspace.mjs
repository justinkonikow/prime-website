// Local, wholly synthetic UI review. No process.env credentials or external calls.
import http from 'node:http';import fs from 'node:fs/promises';import os from 'node:os';import path from 'node:path';import esbuild from 'esbuild';
import {createMemberAccounts} from '../lib/member-accounts.mjs';import {createMemberHandler} from '../lib/member-http.mjs';
const packagedRelease=process.argv.includes('--release-r67')?'r67':process.argv.includes('--release-r65')?'r65':'r64';
const packagedReview=process.argv.includes('--release-r64')||process.argv.includes('--release-r65')||process.argv.includes('--release-r67');
const directory=await fs.mkdtemp(path.join(os.tmpdir(),'prime-member-preview-')),version='SYNTHETIC-NONBINDING-REVIEW';
const casesOutageOnce=process.argv.includes('--cases-outage-once'),casesMalformedOnce=process.argv.includes('--cases-malformed-once'),casesEmpty=process.argv.includes('--cases-empty'),casesMultiple=process.argv.includes('--cases-multiple'),soldFixtures=process.argv.includes('--sold-fixtures');let caseRequests=0;
const p={accountId:'synthetic-review-member',email:'member@example.invalid',activeMember:true,brokerageAuthorized:true,entitlementReference:'synthetic-preview-only',reviewedAt:1,expiresAt:Date.now()+86400000};
const c={accountId:p.accountId,caseId:'SYNTHETIC-RESIDENTIAL-CASE',purpose:'residential-consumer-service',lawfulConsumerRelationship:true,cities:['Synthetic City'],expiresAt:p.expiresAt};let invitation;
const accounts=createMemberAccounts({directory,resolvePrincipal:async id=>id===p.accountId?p:null,listServiceCases:async()=>casesMultiple?[c,{...c,caseId:'SYNTHETIC-SECOND-CASE'}]:[c],sendInvitation:async m=>{invitation=m.token;},acknowledgementVersion:version});await accounts.invite(p.accountId);
if(!process.argv.includes('--setup'))await accounts.redeem(invitation,'Synthetic-preview-password-123',version);
const bundle=await esbuild.build({stdin:{contents:"import React from 'react';import{createRoot}from'react-dom/client';import Member from './src/MemberWorkspace.jsx';createRoot(document.getElementById('root')).render(<Member/>);",resolveDir:process.cwd(),loader:'jsx'},bundle:true,write:false,format:'iife'});
const handler=createMemberHandler({enabled:true,accounts,origin:'https://synthetic-review.invalid',acknowledgement:{version,text:'SYNTHETIC REVIEW ONLY. No agreement or real Member access is created. In the future approved workspace, use is restricted to assigned residential consumer-service cases. No general or commercial research, AI use or redistribution.'},env:{TREB_VOW_TOKEN:'synthetic-only'},fetchImpl:async url=>{
 if(!soldFixtures)return Response.json({value:[]});
 const rows=JSON.parse(await fs.readFile('tests/fixtures/vow-sold.json','utf8')).map(row=>({...row,PropertyType:'Residential Freehold'})); // Current permitted Member category; synthetic source only.
 return Response.json({value:new URL(url).searchParams.get('$skip')==='0'?rows:[],...(new URL(url).searchParams.get('$skip')==='0'?{'@odata.nextLink':'synthetic-next'}:{})});
}});
const server=http.createServer(async(req,res)=>{
 const url=new URL(req.url,'http://127.0.0.1:5298');
 if(url.pathname==='/api/member/cases'){
  caseRequests++;
  if(casesOutageOnce&&caseRequests===1){res.writeHead(503,{'Content-Type':'application/json','Cache-Control':'no-store'});return res.end(JSON.stringify({error:'Synthetic assigned-case service outage. Please retry.'}));}
  if((casesMalformedOnce&&caseRequests===1)||casesEmpty){res.writeHead(200,{'Content-Type':'application/json','Cache-Control':'no-store'});return res.end(JSON.stringify({cases:casesEmpty?[]:null}));}
 }
 // Local review only: adapt this fixture's origin; production handler retains HTTPS checks.
 if(['http://127.0.0.1:5298','http://localhost:5298'].includes(req.headers.origin))req.headers.origin='https://synthetic-review.invalid';
 // Only this loopback fixture adapts Secure cookies for local HTTP browser testing.
 const set=res.setHeader.bind(res);res.setHeader=(name,value)=>set(name,name.toLowerCase()==='set-cookie'?value.replace('; Secure',''):value);
 if(url.pathname==='/review'&&process.argv.includes('--signed-in')) {
  const auth=await accounts.login(p.email,'Synthetic-preview-password-123');
  res.writeHead(302,{'Set-Cookie':['prime_member_session=; Path=/; Max-Age=0','prime_member_session='+auth.sessionToken+'; Path=/api/member/; HttpOnly; SameSite=Strict'],Location:packagedReview?'/member-workspace':'/'});return res.end();
 }
 if(url.pathname==='/api/portal/status'){res.writeHead(200,{'Content-Type':'application/json'});return res.end(JSON.stringify({enabled:false,signedIn:false}));}
 if(await handler(req,res,url))return;
 if(packagedReview && url.pathname.startsWith('/assets/')){const name=path.basename(url.pathname);if(!/^index-(search|links|ux)-[a-f0-9]+\.(js|css)$/.test(name)){res.writeHead(404);return res.end();}res.writeHead(200,{'Content-Type':name.endsWith('.js')?'text/javascript':'text/css'});return res.end(await fs.readFile('../prime-website-review/release-'+packagedRelease+'/dist/assets/'+name));}
 if(packagedReview && ['/member-workspace','/account'].includes(url.pathname)){res.writeHead(200,{'Content-Type':'text/html'});return res.end(await fs.readFile('../prime-website-review/release-'+packagedRelease+'/dist/index.html'));}
 if(url.pathname==='/review.css'){res.writeHead(200,{'Content-Type':'text/css'});return res.end(await fs.readFile('src/responsive.css','utf8'));}
 if(url.pathname==='/bundle.js'){res.writeHead(200,{'Content-Type':'text/javascript'});return res.end(bundle.outputFiles[0].text);}
 if(url.pathname==='/setup'&&process.argv.includes('--setup')){res.writeHead(302,{Location:'/#memberInvite='+encodeURIComponent(invitation)});return res.end();}
 if(url.pathname!=='/'){res.writeHead(404);return res.end();}
 res.writeHead(200,{'Content-Type':'text/html','Cache-Control':'no-store'});res.end('<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><title>Synthetic Member workspace review</title><link rel="stylesheet" href="/review.css"><div id="root"></div><script src="/bundle.js"></script>');
});
server.listen(5298,'127.0.0.1',()=>console.log('Synthetic Member review: http://127.0.0.1:5298/ (fixture sign-in member@example.invalid)'));
for(const signal of ['SIGINT','SIGTERM'])process.on(signal,()=>server.close(async()=>{await fs.rm(directory,{recursive:true,force:true});process.exit(0);}));
