import fs from 'node:fs';
import path from 'node:path';
import {spawn} from 'node:child_process';
import {createHash} from 'node:crypto';
import {snapshotAccounts,snapshotMemberAccounts,snapshotLeadRecords,snapshotNotices} from './scripts/portal-records.mjs';
const root=path.dirname(new URL(import.meta.url).pathname),env=process.env,hash=b=>createHash('sha256').update(b).digest('hex');
if(env.PRIME_PUBLIC!=='0'||env.PRIME_TEST_MODE!=='1')throw Error('Private test service required');
if(env.RENDER_GIT_COMMIT!==JSON.parse(fs.readFileSync(path.join(root,'expected.json'))).commit)throw Error('Installed release changed');
const src=path.join(root,'capture');fs.mkdirSync(src,{mode:0o700});
process.on('exit',()=>{fs.rmSync(src,{recursive:true,force:true});});
const pids=fs.readdirSync('/proc').filter(x=>/^\d+$/.test(x)&&Number(x)!==process.pid).filter(x=>{try{const a=fs.readFileSync('/proc/'+x+'/cmdline','utf8').split('\0');return /(?:^|\/)node$/.test(a[0])&&a.some(v=>/(?:^|\/)server\.mjs$/.test(v));}catch{return false;}}).map(Number);
if(pids.length!==1)throw Error('Expected exactly one website writer');
const pid=pids[0],receipts=[],abs=v=>{if(!v||!path.isAbsolute(v))throw Error('Absolute source required');return v;};
let total=0;function copy(file,to){const s=fs.lstatSync(file);if(!s.isFile()||s.isSymbolicLink()||s.size>64000000||(total+=s.size)>64000000)throw Error('Invalid source');const b=fs.readFileSync(file);fs.mkdirSync(path.dirname(to),{recursive:true,mode:0o700});fs.writeFileSync(to,b,{flag:'wx',mode:0o600});receipts.push({source:file,sha256:hash(b)});}
function account(dir,name,file){dir=abs(dir);if(!fs.existsSync(path.join(dir,file)))return false;if(fs.existsSync(path.join(dir,file+'.lock')))throw Error('Writer transaction active; retry later');copy(path.join(dir,file),path.join(src,name,file));if(name==='consumer'&&fs.existsSync(path.join(dir,'documents')))for(const n of fs.readdirSync(path.join(dir,'documents'))){if(!/^[a-f0-9]{64}\.txt$/.test(n))throw Error('Unknown notice');copy(path.join(dir,'documents',n),path.join(src,name,'documents',n));}return true;}
function leads(dir,name){if(!dir)return false;dir=abs(dir);if(!fs.existsSync(dir))return false;fs.mkdirSync(path.join(src,name),{mode:0o700});for(const n of fs.readdirSync(dir)){if(!/^[a-f0-9]{64}\.json$/.test(n))throw Error('Inquiry writes active or unknown file');copy(path.join(dir,n),path.join(src,name,n));}return true;}
let consumer,member,publicLeads,portalLeads,notices=[];const start=Date.now();
const watchdog=spawn('/bin/sh',['-c',`sleep 15; kill -CONT ${pid}`],{stdio:'ignore',detached:true});watchdog.unref();
try{process.kill(pid,'SIGSTOP');consumer=account(env.PORTAL_DIRECTORY,'consumer','accounts.json');member=account(env.MEMBER_DIRECTORY,'member','member-accounts.json');if(member)copy(abs(env.MEMBER_SCOPE_FILE),path.join(src,'member-scope.json'));publicLeads=leads(env.LEAD_DIRECTORY,'public-leads');portalLeads=leads(env.PORTAL_LEAD_DIRECTORY,'portal-leads');
for(const kind of ['TERMS','PRIVACY'])if(env['PORTAL_'+kind+'_FILE']){const file=abs(env['PORTAL_'+kind+'_FILE']),sha256=env['PORTAL_'+kind+'_SHA256'];if(!/^[a-f0-9]{64}$/.test(sha256||''))throw Error('Notice digest absent');const to=path.join(src,kind+'.txt');copy(file,to);if(hash(fs.readFileSync(to))!==sha256)throw Error('Notice mismatch');notices.push({file:to,sha256});}
if(Date.now()-start>10000)throw Error('Capture exceeded bounded hold');for(const r of receipts)if(hash(fs.readFileSync(r.source))!==r.sha256)throw Error('Source moved');
}finally{process.kill(pid,'SIGCONT');}
const pausedMs=Date.now()-start,publicKeyFile=path.join(root,'public.pem'),results={};
if(member)results.member=await snapshotMemberAccounts({directory:path.join(src,'member'),scopeFile:path.join(src,'member-scope.json'),publicKeyFile,output:path.join(root,'member.backup')});
if(consumer)results.consumer=await snapshotAccounts({directory:path.join(src,'consumer'),noticeFiles:notices,publicKeyFile,output:path.join(root,'consumer.backup')});
if(notices.length)results.notices=await snapshotNotices({noticeFiles:notices,publicKeyFile,output:path.join(root,'notices.backup')});
for(const [name,exists] of [['public-leads',publicLeads],['portal-leads',portalLeads]])if(exists)results[name]=await snapshotLeadRecords({directory:path.join(src,name),publicKeyFile,output:path.join(root,name+'.backup')});
const report={capturedAt:new Date(start).toISOString(),pausedMs,sourceFiles:receipts.length,sourceBytes:total,sourcesVerifiedBeforeResume:true,consumer,member,publicLeads,portalLeads,results};
fs.writeFileSync(path.join(root,'report.json'),JSON.stringify(report),{mode:0o600,flag:'wx'});fs.rmSync(src,{recursive:true});console.log('CAPTURE_REPORT '+JSON.stringify(report));

const exported={report,files:{}};for(const n of fs.readdirSync(root).filter(n=>n.endsWith('.backup')))exported.files[n]=fs.readFileSync(path.join(root,n)).toString('base64');console.log('ENCRYPTED_EXPORT '+Buffer.from(JSON.stringify(exported)).toString('base64'));
