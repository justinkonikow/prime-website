// Separate Member authentication. Only a trusted operator can issue invitations;
// there is no public enrolment or browser-controlled role/entitlement assignment.
import fs from 'node:fs/promises';
import path from 'node:path';
import {randomBytes,randomUUID,createHash,scrypt,timingSafeEqual} from 'node:crypto';
import {promisify} from 'node:util';
import {createMemberScopeAuthorizer} from './vow-member-policy.mjs';
const derive=promisify(scrypt),locks=new Map();
const digest=value=>createHash('sha256').update(value).digest('hex');
const token=()=>randomBytes(32).toString('base64url');
const validToken=value=>typeof value==='string'&&/^[A-Za-z0-9_-]{43}$/.test(value);
const email=value=>typeof value==='string'?value.trim().toLowerCase():'';
const failure=(status,message)=>Object.assign(Error(message),{status});
export function createMemberAccounts({directory,resolvePrincipal,listServiceCases,sendInvitation,acknowledgementVersion,now=Date.now}){
 if(!path.isAbsolute(directory||'')||typeof resolvePrincipal!=='function'||typeof listServiceCases!=='function'||typeof sendInvitation!=='function'||!acknowledgementVersion)throw Error('Separate persistent store, trusted roster/cases, sender and acknowledgement version required');
 const filename=path.join(directory,'member-accounts.json');
 const active=p=>p&&typeof p.accountId==='string'&&p.accountId.trim()&&p.activeMember===true&&p.brokerageAuthorized===true&&typeof p.entitlementReference==='string'&&p.entitlementReference.trim()&&Number.isFinite(p.reviewedAt)&&p.reviewedAt>0&&p.reviewedAt<=now()&&Number.isFinite(p.expiresAt)&&p.expiresAt>now()&&/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email(p.email));
 async function principal(id){const p=await resolvePrincipal(id);return active(p)&&p.accountId===id?p:null;}
 async function transaction(action){
  const previous=locks.get(filename)||Promise.resolve();
  const operation=previous.catch(()=>{}).then(async()=>{
   await fs.mkdir(directory,{recursive:true,mode:0o700});
   // The HTTP service and operator invitation command are separate processes.
   // Atomic rename protects bytes, but does not prevent lost read/modify/write
   // updates. A shared exclusive directory covers the complete transaction.
   const lockDirectory=filename+'.lock',deadline=Date.now()+2000;
   for(;;){
    try{await fs.mkdir(lockDirectory,{mode:0o700});break;}
    catch(e){if(e.code!=='EEXIST')throw failure(503,'Member storage needs review.');
     if(Date.now()>=deadline)throw failure(503,'Member storage is busy or needs review. Please retry.');
     await new Promise(resolve=>setTimeout(resolve,20));}
   }
   // A crashed writer leaves a hold for operator review. Never guess that an
   // existing lock is stale or remove another process's lock automatically.
   try{let state;
   try{state=JSON.parse(await fs.readFile(filename,'utf8'));}catch(e){if(e.code!=='ENOENT')throw failure(503,'Member storage needs review.');state={version:1,accounts:[],invitations:[],sessions:[],audit:[]};}
   if(state.version!==1||![state.accounts,state.invitations,state.sessions,state.audit].every(Array.isArray))throw failure(503,'Member storage needs review.');
   const result=await action(state),temporary=filename+'.'+randomUUID()+'.tmp';
   try{await fs.writeFile(temporary,JSON.stringify(state)+'\n',{flag:'wx',mode:0o600});await fs.rename(temporary,filename);}finally{await fs.rm(temporary,{force:true});}return result;
   }finally{await fs.rmdir(lockDirectory);}
  });locks.set(filename,operation);try{return await operation;}finally{if(locks.get(filename)===operation)locks.delete(filename);}
 }
 const audit=(s,action,id)=>s.audit.push({eventId:randomUUID(),action,accountId:id,at:now()});
 function start(s,a){const sessionToken=token(),expiresAt=Math.min(now()+86400000,a.password.expiresAt);s.sessions.push({tokenHash:digest(sessionToken),accountId:a.accountId,expiresAt,lastSeenAt:now(),acknowledgementVersion});audit(s,'member.session.started',a.accountId);return {sessionToken,expiresAt};}
 async function casesFor(id){
  const p=await principal(id);if(!p)return [];
  const cases=await listServiceCases(id);if(!Array.isArray(cases))return [];
  const allowed=[];
  for(const c of cases){
   // Roster controls membership; case records cannot override it.
   const scope={...c,accountId:id,activeMember:p.activeMember,brokerageAuthorized:p.brokerageAuthorized,entitlementReference:p.entitlementReference,reviewedAt:p.reviewedAt,expiresAt:Math.min(p.expiresAt,c?.expiresAt||0)};
   if(c?.accountId!==id)continue;
   const check=createMemberScopeAuthorizer({resolveCase:async()=>scope,now});
   if(Array.isArray(c.cities)&&c.cities.every(v=>typeof v==='string'&&v.trim()&&v.length<=100)&&await check(null,{accountId:id},{city:c.cities[0]}))allowed.push(scope);
  }return allowed;
 }
 return {
  // Operator-only method. Never expose through an HTTP route.
  async invite(accountId){
   const p=await principal(accountId);if(!p)throw failure(403,'Current Member authorization required.');
   const invitationToken=token();await transaction(s=>{s.invitations=s.invitations.filter(i=>i.accountId!==accountId);s.invitations.push({accountId,email:email(p.email),tokenHash:digest(invitationToken),expiresAt:now()+30*60000});audit(s,'member.invitation.issued',accountId);});
   try{await sendInvitation({email:email(p.email),token:invitationToken});}catch{await transaction(s=>{s.invitations=s.invitations.filter(i=>i.tokenHash!==digest(invitationToken));});throw failure(503,'Member invitation could not be sent.');}
   return {invited:true};
  },
  async redeem(invitationToken,password,acknowledgedVersion){
   if(!validToken(invitationToken)||typeof password!=='string'||password.length<12||password.length>128||!password.trim()||acknowledgedVersion!==acknowledgementVersion)throw failure(400,'Valid invitation, password and Member acknowledgement required.');
   return transaction(async s=>{
    const i=s.invitations.find(i=>i.tokenHash===digest(invitationToken)&&i.expiresAt>now());const p=i&&await principal(i.accountId);
    if(!p||email(p.email)!==i.email)throw failure(403,'Member invitation is unavailable.');
    const salt=randomBytes(16).toString('hex'),hash=(await derive(password,salt,64)).toString('hex');
    let a=s.accounts.find(a=>a.accountId===p.accountId);if(!a){a={accountId:p.accountId};s.accounts.push(a);}
    Object.assign(a,{email:i.email,memberAcknowledgedAt:now(),acknowledgementVersion,failedLogins:0,lockedUntil:0,password:{salt,hash,expiresAt:now()+90*86400000}});
    s.invitations=s.invitations.filter(j=>j.accountId!==p.accountId);s.sessions=s.sessions.filter(j=>j.accountId!==p.accountId);audit(s,'member.invitation.redeemed',p.accountId);return start(s,a);
   });
  },
  async login(address,password){
   const username=email(address);
   if(!username||username.length>254||typeof password!=='string'||password.length<12||password.length>128)throw failure(401,'Member sign-in failed.');
   // Commit denials before throwing so an account's attempt limit survives a
   // restart. Match consumer policy: five failures, then a 15-minute hold.
   const result=await transaction(async s=>{
    const a=s.accounts.find(a=>a.email===username);
    if(a?.lockedUntil>now())return {denied:true};
    const p=a&&await principal(a.accountId),credential=a?.password;
    const expected=credential&&/^[a-f0-9]{32}$/.test(credential.salt)&&/^[a-f0-9]{128}$/.test(credential.hash);
    const check=await derive(password,expected?credential.salt:'synthetic-dummy-salt',64);
    const correct=expected&&timingSafeEqual(check,Buffer.from(credential.hash,'hex'));
    if(!correct||!p||email(p.email)!==a.email||a.acknowledgementVersion!==acknowledgementVersion||
       !Number.isFinite(credential?.expiresAt)||credential.expiresAt<=now()){
     if(a){
      a.failedLogins=(Number.isSafeInteger(a.failedLogins)&&a.failedLogins>=0?a.failedLogins:0)+1;
      if(a.failedLogins>=5){a.lockedUntil=now()+15*60000;a.failedLogins=0;}
      audit(s,'member.login.denied',a.accountId);
     }
     return {denied:true};
    }
    a.failedLogins=0;a.lockedUntil=0;return start(s,a);
   });
   if(result.denied)throw failure(401,'Member sign-in failed.');
   return result;
  },
  async resolveSession(sessionToken){
   if(!validToken(sessionToken))return null;
   return transaction(async s=>{const session=s.sessions.find(j=>j.tokenHash===digest(sessionToken));if(!session)return null;
    const a=s.accounts.find(a=>a.accountId===session.accountId),p=a&&await principal(a.accountId);
    if(!p||email(p.email)!==a.email||session.expiresAt<=now()||session.lastSeenAt+3600000<=now()||a.password.expiresAt<=now()||a.acknowledgementVersion!==acknowledgementVersion||session.acknowledgementVersion!==acknowledgementVersion)return null;
    session.lastSeenAt=now();return {accountId:a.accountId,verified:true,role:'agent',permissions:['vow:member:residential-service'],memberAcknowledgedAt:a.memberAcknowledgedAt,expiresAt:Math.min(session.expiresAt,p.expiresAt,a.password.expiresAt)};
   });
  },
  async logout(sessionToken){if(validToken(sessionToken))await transaction(s=>{s.sessions=s.sessions.filter(j=>j.tokenHash!==digest(sessionToken));});return {signedOut:true};},
  async listCases(id){return (await casesFor(id)).map(c=>({caseId:c.caseId,cities:c.cities}));},
  async resolveCase(id,caseId){return (await casesFor(id)).find(c=>c.caseId===caseId)||null;},
 };
}
