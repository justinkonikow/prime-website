// One controlled hosted acceptance inquiry. Not a public endpoint or runtime release file.
import fs from 'node:fs/promises';
import path from 'node:path';
import {spawn} from 'node:child_process';
const root='/var/data/prime-website/qa/r31-real-delivery';
if(process.env.PRIME_TEST_MODE!=='1' || process.env.PRIME_PORTAL_ENABLED!=='0')throw Error('Main-site setup holds required');
await fs.mkdir(root,{recursive:true,mode:0o700});
const marker=path.join(root,'attempt.json');
try{await fs.access(marker);throw Error('Acceptance attempt already exists; inspect saved outbox rather than resubmit');}catch(e){if(e.code!=='ENOENT')throw e;}
const child=spawn(process.execPath,['server.mjs'],{cwd:process.cwd(),env:{...process.env,HOST:'127.0.0.1',PORT:'5197',PRIME_TEST_MODE:'0',PRIME_PUBLIC:'0',PRIME_PORTAL_ENABLED:'0',LEAD_DIRECTORY:path.join(root,'leads')},stdio:'ignore'});
try{
 let up=false;for(let i=0;i<60;i++){try{const r=await fetch('http://127.0.0.1:5197/api/health');if(r.ok){up=true;break;}}catch{}await new Promise(r=>setTimeout(r,250));}if(!up)throw Error('Isolated hosted HTTP server unavailable');
 await fs.writeFile(marker,JSON.stringify({startedAt:new Date().toISOString(),synthetic:true}),{mode:0o600,flag:'wx'});
 const r=await fetch('http://127.0.0.1:5197/api/leads',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({name:'PRIME Internal Hosted QA Do Not Contact',email:'info+prime-hosted-qa-20261016@primebrokerage.ca',consent:true,kind:'contact',intent:'buy',asset:'residential',sourcePage:'/account?synthetic-hosted-acceptance=20261016',subject:'SYNTHETIC HOSTED ACCEPTANCE — no customer inquiry',message:'Internal PRIME website hosted delivery test. Synthetic person; no property request. Do not contact or enrol in marketing. Verify website source, intake owner, context tags and inbox delivery only.'})});
 const receipt=await r.json();
 const files=(await fs.readdir(path.join(root,'leads'))).filter(n=>n.endsWith('.json'));
 const entries=await Promise.all(files.map(n=>fs.readFile(path.join(root,'leads',n),'utf8').then(JSON.parse)));
 const e=entries.find(x=>x.id===receipt.reference);
 const proof={at:new Date().toISOString(),synthetic:true,httpStatus:r.status,receipt:receipt.reference,testOnly:receipt.testOnly,queued:receipt.queued,delivered:e?.delivered,source:e?.route?.source,channels:e?Object.fromEntries(Object.entries(e.channels).map(([k,v])=>[k,{done:v.done,attempts:v.attempts,status:v.status,personId:v.personId,taskId:v.taskId,assignedTo:v.assignedTo,assignedUserId:v.assignedUserId,messageId:v.messageId}])):{},publicIntakeTestMode:true,portalDisabled:true};
 await fs.writeFile(path.join(root,'proof.json'),JSON.stringify(proof,null,2),{mode:0o600});console.log(JSON.stringify(proof));
}finally{child.kill('SIGTERM');}
