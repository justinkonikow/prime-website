import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
import {createVowAccounts} from '../lib/vow-accounts.mjs';
const run=promisify(execFile),modulePath=fileURLToPath(new URL('../lib/vow-accounts.mjs',import.meta.url));
const delay=ms=>new Promise(resolve=>setTimeout(resolve,ms));
const terms='SYNTHETIC NONBINDING CONCURRENT STORAGE REVIEW';
async function fixture(t){const directory=await fs.mkdtemp(path.join(os.tmpdir(),'prime-consumer-process-test-'));t.after(()=>fs.rm(directory,{recursive:true,force:true}));await fs.writeFile(path.join(directory,'accounts.json'),JSON.stringify({version:1,accounts:[{accountId:'synthetic-client',email:'synthetic@example.invalid',revoked:false}],challenges:[],sessions:[],audit:[],reviews:[],intakes:[]}));return directory;}
test('website Terms-view write cannot overwrite a concurrent operator closure or its audit',async t=>{
 const directory=await fixture(t);
 const worker=`import fs from 'node:fs/promises';import path from 'node:path';import{createHash}from'node:crypto';import{pathToFileURL}from'node:url';
 const [directory,mode,modulePath]=process.argv.slice(1),filename=path.join(directory,'accounts.json');
 const read=fs.readFile.bind(fs),delay=ms=>new Promise(r=>setTimeout(r,ms));fs.readFile=async(...args)=>{const result=await read(...args);if(args[0]===filename)await delay(200);return result;};
 const{createVowAccounts}=await import(pathToFileURL(modulePath)),terms='SYNTHETIC NONBINDING CONCURRENT STORAGE REVIEW';
 await fs.writeFile(path.join(directory,mode+'.ready'),'ready');while(!(await fs.stat(path.join(directory,'go')).catch(()=>null)))await delay(10);
 const store=createVowAccounts({directory,sendVerification:async()=>{throw Error('No sends');},termsVersion:'SYNTHETIC',privacyVersion:'SYNTHETIC',termsDigest:createHash('sha256').update(terms).digest('hex')});
 if(mode==='close')await store.closeAccount('synthetic-client');else await store.recordTermsView(terms);`;
 const workers=['close','view'].map(mode=>run(process.execPath,['--input-type=module','-e',worker,directory,mode,modulePath]));
 try{const until=Date.now()+5000;while(!(await Promise.all(['close','view'].map(mode=>fs.stat(path.join(directory,mode+'.ready')).catch(()=>null)))).every(Boolean)){if(Date.now()>until)throw Error('Synthetic workers did not start');await delay(10);}await fs.writeFile(path.join(directory,'go'),'go');await Promise.all(workers);}finally{await fs.writeFile(path.join(directory,'go'),'go');await Promise.allSettled(workers);}
 const state=JSON.parse(await fs.readFile(path.join(directory,'accounts.json'),'utf8'));
 assert.equal(state.accounts[0].revoked,true);assert.equal(state.audit.filter(e=>e.action==='account.closed').length,1);assert.equal(state.reviews.length,1);
});
test('consumer storage lock denies writes without revoking or deleting unrelated records',async t=>{
 const directory=await fixture(t),filename=path.join(directory,'accounts.json'),before=await fs.readFile(filename);await fs.mkdir(filename+'.lock');
 const store=createVowAccounts({directory,sendVerification:async()=>assert.fail('No sends'),termsVersion:'SYNTHETIC',privacyVersion:'SYNTHETIC',termsDigest:createHash('sha256').update(terms).digest('hex')});
 await assert.rejects(store.closeAccount('synthetic-client'),{status:503});assert.deepEqual(await fs.readFile(filename),before);assert((await fs.stat(filename+'.lock')).isDirectory());
});
