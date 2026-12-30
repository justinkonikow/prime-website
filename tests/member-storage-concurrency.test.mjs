import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {fileURLToPath} from 'node:url';
import {createMemberAccounts} from '../lib/member-accounts.mjs';
const run=promisify(execFile),modulePath=fileURLToPath(new URL('../lib/member-accounts.mjs',import.meta.url));
const delay=ms=>new Promise(resolve=>setTimeout(resolve,ms));
async function fixture(t){const directory=await fs.mkdtemp(path.join(os.tmpdir(),'prime-member-process-test-'));t.after(()=>fs.rm(directory,{recursive:true,force:true}));await fs.writeFile(path.join(directory,'member-accounts.json'),JSON.stringify({version:1,accounts:[],invitations:[],sessions:[],audit:[]}));return directory;}
test('separate website/operator processes preserve both Member invitation writes',async t=>{
 const directory=await fixture(t);
 const worker=`import fs from 'node:fs/promises';import path from 'node:path';import {pathToFileURL} from 'node:url';
 const [directory,id,modulePath]=process.argv.slice(1),filename=path.join(directory,'member-accounts.json');
 const read=fs.readFile.bind(fs),delay=ms=>new Promise(r=>setTimeout(r,ms));
 fs.readFile=async(...args)=>{const result=await read(...args);if(args[0]===filename)await delay(150);return result;};
 const {createMemberAccounts}=await import(pathToFileURL(modulePath));
 await fs.writeFile(path.join(directory,id+'.ready'),'ready');
 while(!(await fs.stat(path.join(directory,'go')).catch(()=>null)))await delay(10);
 const accounts=createMemberAccounts({directory,resolvePrincipal:async accountId=>({accountId,email:accountId+'@example.invalid',activeMember:true,brokerageAuthorized:true,entitlementReference:'fictional-only',reviewedAt:1,expiresAt:Date.now()+60000}),listServiceCases:async()=>[],sendInvitation:async()=>{},acknowledgementVersion:'SYNTHETIC'});
 await accounts.invite(id);`;
 const workers=['synthetic-one','synthetic-two'].map(id=>run(process.execPath,['--input-type=module','-e',worker,directory,id,modulePath]));
 try{const until=Date.now()+5000;while(!(await Promise.all(['synthetic-one','synthetic-two'].map(id=>fs.stat(path.join(directory,id+'.ready')).catch(()=>null)))).every(Boolean)){if(Date.now()>until)throw Error('Synthetic workers did not start');await delay(10);}await fs.writeFile(path.join(directory,'go'),'go');await Promise.all(workers);}finally{await fs.writeFile(path.join(directory,'go'),'go');await Promise.allSettled(workers);}
 const state=JSON.parse(await fs.readFile(path.join(directory,'member-accounts.json'),'utf8'));
 assert.deepEqual(state.invitations.map(x=>x.accountId).sort(),['synthetic-one','synthetic-two']);
 assert.equal(state.audit.filter(x=>x.action==='member.invitation.issued').length,2);
});
test('an existing Member storage lock denies safely and is never removed automatically',async t=>{
 const directory=await fixture(t),filename=path.join(directory,'member-accounts.json'),before=await fs.readFile(filename);
 await fs.mkdir(filename+'.lock');
 const accounts=createMemberAccounts({directory,resolvePrincipal:async accountId=>({accountId,email:'synthetic@example.invalid',activeMember:true,brokerageAuthorized:true,entitlementReference:'fictional-only',reviewedAt:1,expiresAt:Date.now()+60000}),listServiceCases:async()=>[],sendInvitation:async()=>assert.fail('No email while locked'),acknowledgementVersion:'SYNTHETIC'});
 await assert.rejects(accounts.invite('synthetic-one'),{status:503});
 assert.deepEqual(await fs.readFile(filename),before);
 assert((await fs.stat(filename+'.lock')).isDirectory());
});
