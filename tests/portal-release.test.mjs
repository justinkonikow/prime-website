import test from 'node:test';import assert from 'node:assert/strict';
import fs from 'node:fs/promises';import os from 'node:os';import path from 'node:path';import {createHash} from 'node:crypto';
import {productionPortalOrigin} from '../lib/portal-release.mjs';import {configuredPortal} from '../lib/vow-http.mjs';
test('production origin excludes paths, queries, credentials, alternate ports and unrelated destinations',()=>{
 for(const value of ['https://primebrokerage.ca','https://www.primebrokerage.ca/'])assert.equal(productionPortalOrigin(value),new URL(value).origin);
 for(const value of [undefined,'http://primebrokerage.ca','https://primebrokerage.ca:443','https://primebrokerage.ca/path','https://primebrokerage.ca?x=1','https://primebrokerage.ca#x','https://user@primebrokerage.ca','https://primebrokerage.ca.other.invalid','https://prototype.primebrokerage.ca'])assert.throws(()=>productionPortalOrigin(value));
});
test('public indexing cannot silently remove the consumer trial allowlist without separate registration and destination approvals',async t=>{
 const root=await fs.mkdtemp(path.join(os.tmpdir(),'prime-public-transition-'));t.after(()=>fs.rm(root,{recursive:true,force:true}));
 const file=path.join(root,'synthetic-notice.txt'),text='SYNTHETIC NONBINDING NOTICE ONLY';await fs.writeFile(file,text);const digest=createHash('sha256').update(text).digest('hex');
 const env={PRIME_PORTAL_ENABLED:'1',PRIME_PUBLIC:'1',PRIME_TEST_MODE:'0',PORTAL_BASE_URL:'https://primebrokerage.ca',PORTAL_DIRECTORY:path.join(root,'accounts'),PORTAL_TERMS_VERSION:'synthetic',PORTAL_PRIVACY_VERSION:'synthetic',PORTAL_TERMS_FILE:file,PORTAL_TERMS_SHA256:digest,PORTAL_PRIVACY_FILE:file,PORTAL_PRIVACY_SHA256:digest,PORTAL_TERMS_URL:'/api/portal/terms',PORTAL_PRIVACY_URL:'/api/portal/privacy',PORTAL_ACCOUNT_SERVICE_NOTICE_APPROVED:'1',LEAD_DIRECTORY:path.join(root,'leads'),FUB_API_KEY:'synthetic-only',SMTP_HOST:'synthetic.invalid',SMTP_USER:'synthetic',SMTP_PASS:'synthetic-only',MAIL_FROM:'synthetic@example.invalid',PORTAL_PRIVATE_TRIAL_APPROVED:'1',PORTAL_TRIAL_EMAILS:'synthetic@example.invalid'};
 async function status(settings){let result;await configuredPortal(settings)({url:'/api/portal/status',method:'GET',headers:{}},{writeHead:()=>{},end:v=>result=JSON.parse(v)},new URL('https://primebrokerage.ca/api/portal/status'));return result;}
 assert.equal((await status(env)).enabled,false);
 assert.equal((await status({...env,PORTAL_PUBLIC_REGISTRATION_APPROVED:'1'})).enabled,false);
 assert.equal((await status({...env,PORTAL_PUBLIC_ORIGIN_APPROVED:'1'})).enabled,false);
 const approved={...env,PORTAL_PUBLIC_REGISTRATION_APPROVED:'1',PORTAL_PUBLIC_ORIGIN_APPROVED:'1'};
 assert.equal((await status(approved)).enabled,true);
 assert.equal((await status({...approved,PORTAL_BASE_URL:'https://other.invalid'})).enabled,false);
 assert.equal((await status({...approved,PORTAL_PUBLIC_REGISTRATION_APPROVED:'0'})).enabled,false);
 // Status-only configuration must not create an account or deliver anything.
 await assert.rejects(fs.access(env.PORTAL_DIRECTORY));await assert.rejects(fs.access(env.LEAD_DIRECTORY));
});
