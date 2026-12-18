import path from 'node:path';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {createMemberAccounts} from './member-accounts.mjs';
import {createMemberHandler} from './member-http.mjs';
import {createMailTransport} from './mail-transport.mjs';
import {productionPortalOrigin} from './portal-release.mjs';
const digest=text=>createHash('sha256').update(text).digest('hex');
const overlap=(a,b)=>a===b||a.startsWith(b+path.sep)||b.startsWith(a+path.sep);
// This loader never provisions a roster or sends mail on startup. Exact private
// scope bytes and explicit phase/display/credential-storage approval are required.
// Changing or removing the source invalidates existing sessions on the next call.
function memberRuntime({env=process.env,sendInvitation,fetchImpl,now=Date.now}={}){
 if(env.MEMBER_WORKSPACE_ENABLED!=='1')return null;
 try{
  const publicRelease=env.PRIME_PUBLIC==='1';
  if(env.VOW_MEMBER_DISPLAY_APPROVED!=='1'||env.MEMBER_VOW_SECRET_STORAGE_APPROVED!=='1')throw Error('Bounded Member approval required');
  let approvedOrigin='https://prototype.primebrokerage.ca';
  if(publicRelease){
   if(env.MEMBER_PUBLIC_RELEASE_APPROVED!=='1'||env.MEMBER_PUBLIC_ORIGIN_APPROVED!=='1')throw Error('Separate Member production release and destination approval required');
   approvedOrigin=productionPortalOrigin(env.MEMBER_BASE_URL);
  }else if(env.PRIME_TEST_MODE!=='1'||env.MEMBER_PRIVATE_PILOT_APPROVED!=='1')throw Error('Bounded Member pilot approval required');
  const directory=env.MEMBER_DIRECTORY,file=env.MEMBER_SCOPE_FILE,checkout=process.cwd();
  if(!path.isAbsolute(directory||'')||!path.isAbsolute(file||'')||overlap(path.resolve(directory),checkout)||path.resolve(file).startsWith(checkout+path.sep))throw Error('Separate private Member configuration required');
  for(const other of [env.PORTAL_DIRECTORY,env.LEAD_DIRECTORY||'data/leads',env.PORTAL_LEAD_DIRECTORY].filter(Boolean))if(overlap(path.resolve(directory),path.resolve(other)))throw Error('Separate Member record store required');
  if(!/^[a-f0-9]{64}$/.test(env.MEMBER_SCOPE_SHA256||'')||!env.TREB_VOW_TOKEN)throw Error('Approved Member scope and connection required');
  function source(){
   const bytes=readFileSync(file);if(bytes.length>256000||digest(bytes)!==env.MEMBER_SCOPE_SHA256)throw Error('Member scope needs review');const s=JSON.parse(bytes);
   if(s.version!==1||s.origin!==approvedOrigin||!s.acknowledgement?.text?.trim()||s.acknowledgement.text.length>64000||typeof s.acknowledgement.version!=='string'||!s.acknowledgement.version.trim()||!Array.isArray(s.principals)||s.principals.length<1||s.principals.length>20||!Array.isArray(s.serviceCases)||s.serviceCases.length>200)throw Error('Member source needs review');
   const ids=s.principals.map(p=>p?.accountId),emails=s.principals.map(p=>p?.email?.trim()?.toLowerCase());
   if(ids.some(id=>typeof id!=='string'||!id.trim())||emails.some(e=>typeof e!=='string'||! /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e))||new Set(ids).size!==ids.length||new Set(emails).size!==emails.length)throw Error('Unambiguous Member roster required');
   const caseKeys=s.serviceCases.map(c=>JSON.stringify([c?.accountId,c?.caseId]));if(new Set(caseKeys).size!==caseKeys.length)throw Error('Unambiguous service cases required');
   return s;
  }
  const initial=source(),acknowledgement={text:initial.acknowledgement.text,version:initial.acknowledgement.version+':'+digest(initial.acknowledgement.text)};
  let sender=sendInvitation;
  if(!sender){
   if(!env.SMTP_HOST||!env.SMTP_USER||!env.SMTP_PASS||!env.MAIL_FROM)throw Error('Member service sender required');
   const transport=createMailTransport(env);
   sender=async({email,token})=>{
    const link=new URL('/member-workspace',initial.origin);link.hash='memberInvite='+encodeURIComponent(token);
    const receipt=await transport.sendMail({from:env.MAIL_FROM,to:email,subject:'Your requested PRIME Member workspace invitation',text:'PRIME has invited you to its bounded residential consumer-service Member workspace. Review the Member acknowledgement and choose your own password using this link within 30 minutes:\n\n'+link.href+'\n\nThis does not create consumer access or subscribe you to marketing. If unexpected, contact info@primebrokerage.ca.'});
    if(!receipt?.accepted?.some(value=>String(value).toLowerCase()===email.toLowerCase()))throw Error('Member invitation not accepted by mail service');
   };
  }
  const accounts=createMemberAccounts({directory,now,acknowledgementVersion:acknowledgement.version,sendInvitation:sender,resolvePrincipal:async id=>source().principals.find(p=>p.accountId===id),listServiceCases:async id=>source().serviceCases.filter(c=>c.accountId===id)});
  return {
   handler:createMemberHandler({enabled:true,accounts,origin:initial.origin,acknowledgement,env,fetchImpl,now}),
   async invite(accountId,expectedEmail){
    const principal=source().principals.find(p=>p.accountId===accountId);
    if(!principal||principal.email.trim().toLowerCase()!==expectedEmail||(await accounts.listCases(accountId)).length===0)
     throw Object.assign(Error('Exact approved recipient and current assigned residential service case required.'),{status:403});
    return accounts.invite(accountId);
   },
  };
 }catch{return null;}
}
export function configuredMember(options={}){
 return memberRuntime(options)?.handler||createMemberHandler();
}
// Operator-only entry point. It is not mounted in member-http or returned by
// configuredMember, and never runs during application startup.
export async function inviteConfiguredMember({accountId,expectedEmail,confirmedInvitation=false,...options}={}){
 if(confirmedInvitation!==true||typeof accountId!=='string'||!accountId.trim()||typeof expectedEmail!=='string'||! /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(expectedEmail.trim()))
  throw Object.assign(Error('Explicit confirmed invitation, exact account and expected recipient required.'),{status:400});
 const runtime=memberRuntime(options);
 if(!runtime)throw Object.assign(Error('Approved Member configuration is unavailable.'),{status:503});
 return runtime.invite(accountId,expectedEmail.trim().toLowerCase());
}

