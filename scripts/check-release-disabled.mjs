import fs from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import {spawn} from 'node:child_process';
import {createHash} from 'node:crypto';
const release=path.resolve(process.argv[2]);
const manifest=JSON.parse(await fs.readFile(path.join(release,'release-manifest.json'),'utf8'));
for(const item of manifest.files){if(createHash('sha256').update(await fs.readFile(path.join(release,item.path))).digest('hex')!==item.sha256)throw Error('Manifest mismatch');}
const directory=await fs.mkdtemp(path.join(os.tmpdir(),'prime-release-disabled-'));
const child=spawn(process.execPath,['server.mjs'],{cwd:release,env:{...process.env,NODE_ENV:'production',HOST:'127.0.0.1',PORT:'5294',PRIME_PUBLIC:'0',PRIME_TEST_MODE:'1',PRIME_PORTAL_ENABLED:'0',LEAD_DIRECTORY:path.join(directory,'leads'),PORTAL_DIRECTORY:path.join(directory,'accounts'),FUB_API_KEY:'',SMTP_HOST:'',SMTP_USER:'',SMTP_PASS:'',MAIL_FROM:''},stdio:'ignore'});
try{
 for(let i=0;i<80;i++){try{if((await fetch('http://127.0.0.1:5294/api/health')).ok)break;}catch{}await new Promise(r=>setTimeout(r,100));}
 const results=[];
 for(const [p,expected] of [['/api/health',200],['/api/portal/status',200],['/account',200],['/not-a-prime-route',404]]){
  const r=await fetch('http://127.0.0.1:5294'+p);if(r.status!==expected||!r.headers.get('x-robots-tag')?.includes('noindex'))throw Error('Disabled runtime check failed');
  if(p==='/api/portal/status' && (await r.json()).enabled!==false)throw Error('Portal unexpectedly enabled');results.push({path:p,status:r.status});
 }
 const r=await fetch('http://127.0.0.1:5294/api/portal/register',{method:'POST',headers:{'Content-Type':'application/json'},body:'{}'});if(r.status!==503)throw Error('Unexpected registration access');results.push({path:'/api/portal/register',status:r.status});
 console.log(JSON.stringify({release,hashes:manifest.files.length,checks:results,externalCalls:0}));
}finally{child.kill('SIGTERM');await fs.rm(directory,{recursive:true,force:true});}
