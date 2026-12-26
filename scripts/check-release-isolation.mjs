// Private operator QA; never packaged or mounted by the website.
// Run against an immutable prepared release; all request targets are local.
import fs from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import http from 'node:http';
import net from 'node:net';
import assert from 'node:assert/strict';
import {createHash, randomUUID} from 'node:crypto';
import {spawn} from 'node:child_process';

const release=path.resolve(process.argv[2]||'');
if(!process.argv[2])throw Error('Supply an existing prepared release');
const manifest=JSON.parse(await fs.readFile(path.join(release,'release-manifest.json'),'utf8'));
async function verifyOriginal(){
 for(const item of manifest.files){
  assert(!path.isAbsolute(item.path)&&!item.path.split('/').includes('..'));
  assert.equal(createHash('sha256').update(await fs.readFile(path.join(release,item.path))).digest('hex'),item.sha256);
 }
}
await verifyOriginal();
const temporary=await fs.mkdtemp(path.join(os.tmpdir(),'prime-release-isolation-'));
const marker='FICTIONAL_PRIVATE_'+randomUUID();
let child;
try{
 for(const entry of ['server.mjs','lib','dist','public'])await fs.cp(path.join(release,entry),path.join(temporary,entry),{recursive:true});
 // Existing installed dependencies only; no install, credentials or outbound test.
 await fs.symlink(path.join(release,'node_modules'),path.join(temporary,'node_modules'),'dir');
 await fs.mkdir(path.join(temporary,'data'));
 for(const entry of ['.env','private-records.json','data/accounts.json','lib/private-fixture.json'])await fs.writeFile(path.join(temporary,entry),marker);
 await fs.writeFile(path.join(temporary,'dist/isolation-public-control.txt'),'FICTIONAL_PUBLIC_CONTROL');
 const socket=net.createServer();await new Promise(r=>socket.listen(0,'127.0.0.1',r));
 const port=socket.address().port;await new Promise(r=>socket.close(r));
 child=spawn(process.execPath,['server.mjs'],{cwd:temporary,env:{PATH:process.env.PATH,NODE_ENV:'production',HOST:'127.0.0.1',PORT:String(port),PRIME_PUBLIC:'0',PRIME_TEST_MODE:'1',PRIME_PORTAL_ENABLED:'0',MEMBER_WORKSPACE_ENABLED:'0',LEAD_DIRECTORY:path.join(temporary,'lead-store')},stdio:['ignore','pipe','ignore']});
 await new Promise((resolve,reject)=>{
  const timer=setTimeout(()=>reject(Error('Isolated server did not start')),10000);
  child.stdout.on('data',chunk=>{if(String(chunk).includes('PRIME review site:')){clearTimeout(timer);resolve();}});
  child.once('exit',()=>{clearTimeout(timer);reject(Error('Isolated server exited'));});
 });
 const request=target=>new Promise((resolve,reject)=>{
  const req=http.get({host:'127.0.0.1',port,path:target},res=>{
   let body='';res.setEncoding('utf8');res.on('data',s=>{body+=s;});res.on('end',()=>resolve({status:res.statusCode,headers:res.headers,body}));
  });req.setTimeout(5000,()=>req.destroy(Error('Local request timeout')));req.on('error',reject);
 });
 const control=await request('/isolation-public-control.txt');assert.equal(control.status,200);assert.equal(control.body,'FICTIONAL_PUBLIC_CONTROL');
 const results=[];
 for(const target of ['/.env','/.env?raw','/private-records.json','/data/accounts.json','/lib/private-fixture.json','/server.mjs','/package-lock.json','/release-manifest.json','/node_modules/nodemailer/package.json','/content/legacy-properties-review.json','/../.env','/%2e%2e%2f.env','/assets/%2e%2e%2f%2e%2e%2f.env','/assets/../../private-records.json','/%252e%252e%252f.env','/@fs/'+temporary+'/.env?raw']){
  const response=await request(target);
  assert([403,404].includes(response.status),'Unexpected exposure status for '+target);
  assert(!response.body.includes(marker),'Private fixture escaped');
  assert(!response.body.includes('configuredPortal'),'Server source escaped');
  assert.match(response.headers['x-robots-tag']||'',/noindex/);
  results.push({target:target.startsWith('/@fs/')?'/@fs/<isolated-directory>/.env?raw':target,status:response.status,privateFixtureWithheld:true});
 }
 const after=await request('/api/health');assert.equal(after.status,200);assert.equal(JSON.parse(after.body).testMode,true);
 assert.deepEqual(await fs.readdir(path.join(temporary,'lead-store')),[],'No synthetic inquiry records should be created');
 await verifyOriginal();
 console.log(JSON.stringify({checkedAt:new Date().toISOString(),release,originalManifestHashesVerified:manifest.files.length,publicControlServed:true,denials:results,serverHealthyAfter:true,originalReleaseUnchanged:true,providerCredentialsPresent:false,externalRequests:0,leadSubmissions:0,actualParticipantAcceptance:false},null,2));
}finally{
 if(child&&child.exitCode===null){const stopped=new Promise(r=>child.once('exit',r));child.kill();await stopped;}
 await fs.rm(temporary,{recursive:true,force:true});
}
