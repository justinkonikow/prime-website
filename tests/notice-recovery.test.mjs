import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {createKeyPair,snapshotNotices,stageNoticeRecovery} from '../scripts/portal-records.mjs';
const hash=b=>createHash('sha256').update(b).digest('hex');
const repo=path.resolve(import.meta.dirname,'..');
async function fixture(t){
 const root=await fs.mkdtemp(path.join(os.tmpdir(),'prime-notice-test-'));t.after(()=>fs.rm(root,{recursive:true,force:true}));
 const privateKeyFile=path.join(root,'private.pem'),publicKeyFile=path.join(root,'public.pem'),output=path.join(root,'notices.backup');
 await createKeyPair({privateKeyFile,publicKeyFile});
 const noticeFiles=[];
 for(const kind of ['terms','privacy']){const bytes='SYNTHETIC NONBINDING '+kind+' notice\n';const file=path.join(root,kind+'.txt');await fs.writeFile(file,bytes);noticeFiles.push({file,sha256:hash(bytes)});}
 return {root,privateKeyFile,publicKeyFile,output,noticeFiles};
}
test('notices survive absent consumer store, encrypted packaging and packaged operator held restore',async t=>{
 const f=await fixture(t),result=await snapshotNotices(f),encrypted=await fs.readFile(f.output);
 assert.equal(result.files,2);assert.equal(result.accountsIncluded,false);
 assert(!encrypted.includes('SYNTHETIC'));await assert.rejects(fs.access(path.join(f.root,'consumer')));
 const workspace=path.join(f.root,'workspace'),scripts=path.join(workspace,'work/prime-website/scripts'),outputs=path.join(workspace,'outputs'),run=path.join(f.root,'capture');
 await fs.mkdir(scripts,{recursive:true});await fs.mkdir(outputs);await fs.mkdir(run);
 for(const name of ['finish-recurring-backup.py','portal-records.mjs'])await fs.copyFile(path.join(repo,'scripts',name),path.join(scripts,name));
 await fs.cp(path.join(repo,'lib'),path.join(workspace,'work/prime-website/lib'),{recursive:true});
 const proof={commit:'synthetic-installed'},proofPath=path.join(outputs,'installed.json'),old=path.join(f.root,'previous.zip');
 await fs.writeFile(proofPath,JSON.stringify(proof));
 execFileSync('python3',['-c',`import zipfile,sys,json\nwith zipfile.ZipFile(sys.argv[1],'x') as z:\n z.writestr('installed-release-proof.json',json.dumps({'commit':'synthetic-installed'}))\n z.writestr('operator/scripts/portal-records.mjs','obsolete operator')\n z.writestr('runtime/marker.txt','synthetic unchanged runtime')`,old]);
 const config={installedProof:proofPath,primaryKey:f.privateKeyFile,archive:old,archiveSha256:hash(await fs.readFile(old))};
 await fs.writeFile(path.join(outputs,'prime-recovery-monitor-config.json'),JSON.stringify(config));
 await fs.writeFile(path.join(run,'run.json'),JSON.stringify(proof));
 await fs.writeFile(path.join(run,'export.json'),JSON.stringify({report:{capturedAt:new Date().toISOString(),pausedMs:1,sourcesVerifiedBeforeResume:true,consumer:false,results:{notices:result}},files:{'notices.backup':encrypted.toString('base64')}}));
 const receipt=JSON.parse(execFileSync('python3',[path.join(scripts,'finish-recurring-backup.py'),run],{encoding:'utf8'}));
 assert.equal(receipt.heldRestoreVerified,true);assert.equal(receipt.restores['notices.backup'].accountsCreated,0);assert.equal(receipt.cloudVerified,false);
 const extracted=path.join(f.root,'extracted');
 execFileSync('python3',['-c',`import zipfile,sys\nwith zipfile.ZipFile(sys.argv[1]) as z:\n assert len(z.namelist())==len(set(z.namelist()))\n assert z.read('runtime/marker.txt')==b'synthetic unchanged runtime'\n z.extractall(sys.argv[2])`,receipt.archive,extracted]);
 assert.equal(await fs.readFile(path.join(extracted,'operator/scripts/portal-records.mjs'),'utf8'),await fs.readFile(path.join(repo,'scripts/portal-records.mjs'),'utf8'));
 // Real packages retain the existing operator lib; supply it in this synthetic fixture.
 await fs.cp(path.join(repo,'lib'),path.join(extracted,'operator/lib'),{recursive:true});
 const restored=path.join(f.root,'restored');
 const held=JSON.parse(execFileSync('node',[path.join(extracted,'operator/scripts/portal-records.mjs'),'notice-stage-recovery',path.join(extracted,'notices.backup'),f.privateKeyFile,restored],{encoding:'utf8'}));
 assert.equal(held.activationApproved,false);assert.equal(held.accountsCreated,0);assert.equal(held.sessionsCreated,0);
 for(const notice of f.noticeFiles)assert.deepEqual(await fs.readFile(path.join(restored,'documents',notice.sha256+'.txt')),await fs.readFile(notice.file));
 assert.deepEqual((await fs.readdir(restored)).sort(),['documents','recovery-hold.json']);
 await assert.rejects(stageNoticeRecovery({input:f.output,privateKeyFile:f.privateKeyFile,directory:restored}),/EEXIST/);
 assert.deepEqual(JSON.parse(await fs.readFile(path.join(outputs,'prime-recovery-monitor-config.json'))),config);
});
test('bad digest, moving source and tampered ciphertext fail without producing recovery output',async t=>{
 const f=await fixture(t);
 await assert.rejects(snapshotNotices({...f,noticeFiles:[{...f.noticeFiles[0],sha256:'0'.repeat(64)}]}),/bytes changed/);
 await assert.rejects(fs.access(f.output));
 const original=fs.readFile;let changed=false;
 fs.readFile=async(...args)=>{const bytes=await original(...args);if(args[0]===f.publicKeyFile&&!changed){changed=true;await fs.appendFile(f.noticeFiles[0].file,' changed');}return bytes;};
 try{await assert.rejects(snapshotNotices(f),/source changed/);}finally{fs.readFile=original;}
 await assert.rejects(fs.access(f.output));
 f.noticeFiles[0].sha256=hash(await fs.readFile(f.noticeFiles[0].file));await snapshotNotices(f);
 const envelope=JSON.parse(await fs.readFile(f.output));const data=Buffer.from(envelope.data,'base64');data[0]^=1;envelope.data=data.toString('base64');await fs.writeFile(f.output,JSON.stringify(envelope));
 const directory=path.join(f.root,'tampered');await assert.rejects(stageNoticeRecovery({input:f.output,privateKeyFile:f.privateKeyFile,directory}));await assert.rejects(fs.access(directory));
});
