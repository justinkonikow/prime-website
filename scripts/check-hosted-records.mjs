// Isolated QA only. Existing synthetic records; no live account changes or sends.
import fs from 'node:fs/promises';
import {createHash} from 'node:crypto';
const {snapshotAccounts,exportAccountAudit}=await import('/var/data/prime-website/qa/portal-records-20261019.mjs');
const directory='/var/data/prime-website/qa/r32-portal-intake/accounts';
const file=directory+'/accounts.json';
if(process.env.PRIME_PORTAL_ENABLED!=='0'||process.env.PRIME_TEST_MODE!=='1')throw Error('Setup holds required');
const before=await fs.readFile(file);const state=JSON.parse(before);
if(state.accounts.length!==1||!state.accounts.every(a=>a.name.startsWith('Synthetic ')&&a.email.endsWith('@example.invalid')))throw Error('Only known synthetic fixture allowed');
const snapshot=await snapshotAccounts({directory,publicKeyFile:'/var/data/prime-website/qa/recovery-public-20261019.pem',output:'/var/data/prime-website/qa/r32-offhost-20261019.backup'});
const audit=await exportAccountAudit({directory,output:'/var/data/prime-website/qa/r32-audit-20261019.json'});
const unchanged=before.equals(await fs.readFile(file));if(!unchanged)throw Error('Source changed');
console.log(JSON.stringify({synthetic:true,snapshot,audit,sourceUnchanged:unchanged,sourceSha256:createHash('sha256').update(before).digest('hex'),privateRecoveryKeyTransferred:false,externalCalls:0}));
