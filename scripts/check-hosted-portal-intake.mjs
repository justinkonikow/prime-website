// Isolated hosted synthetic recovery. All CRM/email calls mocked; no feed access.
import fs from 'node:fs/promises';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import {createHash,randomBytes} from 'node:crypto';
const root='/var/data/prime-website/qa/r32-portal-intake';
const mode=process.argv[2];if(!['seed','recover'].includes(mode))throw Error('Mode required');
if(process.env.PRIME_PORTAL_ENABLED!=='0'||process.env.PRIME_TEST_MODE!=='1')throw Error('Setup holds required');
const {createVowAccounts}=await import(pathToFileURL(path.join(process.cwd(),'lib/vow-accounts.mjs')));
const {createPortalIntake}=await import(pathToFileURL(path.join(process.cwd(),'lib/portal-intake.mjs')));
const {acceptLead}=await import(pathToFileURL(path.join(process.cwd(),'lib/leads.mjs')));
const marker=path.join(root,'fixture.json');
await fs.mkdir(root,{recursive:true,mode:0o700});
let fixture;
if(mode==='seed'){
 try{await fs.access(marker);throw Error('Fixture already exists; inspect it');}catch(e){if(e.code!=='ENOENT')throw e;}
 fixture={counts:{event:0,mail:0,task:0},now:1000};
}else fixture=JSON.parse(await fs.readFile(marker,'utf8'));
const now=mode==='seed'?1000:40*86400000;
const save=()=>fs.writeFile(marker,JSON.stringify(fixture),{mode:0o600});
const env={FUB_API_KEY:'synthetic-not-real',SMTP_HOST:'synthetic.invalid',SMTP_USER:'synthetic',SMTP_PASS:'synthetic-not-real',MAIL_FROM:'synthetic@example.invalid'};
const adapter=createPortalIntake({env,accept:(raw,o)=>acceptLead(raw,{...o,directory:path.join(root,'leads'),now,fetcher:async(u,options)=>{
 if(u.includes('/people?'))return Response.json({people:[{id:100,assignedTo:'Synthetic existing owner'}]});
 if(u.includes('/tasks?'))return Response.json({tasks:[]});
 if(u.endsWith('/tasks')){fixture.counts.task++;await save();return Response.json({id:101});}
 if(u.includes('/users?'))throw Error('Do not reassign existing owner');
 fixture.counts.event++;await save();return Response.json({id:100,assignedTo:'Synthetic existing owner',assignedUserId:102},{status:201});
},sendMail:async()=>{fixture.counts.mail++;await save();return {accepted:['info@primebrokerage.ca']};}})});
const text='SYNTHETIC hosted nonbinding notice only. No real account, listing access, email or agreement.';
let emailedToken;
const store=createVowAccounts({directory:path.join(root,'accounts'),termsVersion:'SYNTHETIC-ONLY',privacyVersion:'SYNTHETIC-ONLY',termsDigest:createHash('sha256').update(text).digest('hex'),now:()=>now,sendVerification:async m=>{emailedToken=m.token;},deliverVerifiedAccount:async job=>{const r=await adapter(job);if(mode==='seed')throw Error('Synthetic loss after accepted mocked delivery');return r;}});
if(mode==='seed'){
 const {receipt}=await store.recordTermsView(text);
 await store.requestVerification({name:'Synthetic Hosted Portal Intake',email:'synthetic@example.invalid',password:'Synthetic-hosted-1',termsAccepted:true,privacyAccepted:true,relationshipAcknowledged:true,bonaFideInterest:true,consumerAttestation:true,portalServiceAcknowledged:true,termsReceipt:receipt});
 await store.verify(emailedToken,randomBytes(24).toString('base64url'));
 await store.deliverVerifiedIntakes();
}else await store.deliverVerifiedIntakes();
const state=JSON.parse(await fs.readFile(path.join(root,'accounts/accounts.json'),'utf8'));
const leadFiles=(await fs.readdir(path.join(root,'leads'))).filter(n=>n.endsWith('.json'));
const entry=JSON.parse(await fs.readFile(path.join(root,'leads',leadFiles[0]),'utf8'));
if(Object.values(fixture.counts).some(n=>n!==1)||!entry.delivered||state.intakes.length!==1||state.intakes[0].done!==(mode==='recover'))throw Error('Recovery invariant failed');
const proof={mode,synthetic:true,externalCalls:0,counts:fixture.counts,accountIntakeDone:state.intakes[0].done,retainedDeliveryReceipt:mode==='recover'?state.intakes[0].reference===entry.id:true,portalDisabled:true,publicIntakeTestMode:true};
await fs.writeFile(path.join(root,mode+'-proof.json'),JSON.stringify(proof),{mode:0o600});console.log(JSON.stringify(proof));
