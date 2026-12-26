// Private operator tool only. Never a public route or part of runtime packaging.
// Full account snapshots are encrypted; audit exports explicitly omit credentials
// and identity fields. Verified-request closure denies access and holds pending
// service intake; no deletion, retention purge, sending or access grant.
import fs from 'node:fs/promises';
import {createVowAccounts} from '../lib/vow-accounts.mjs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash,randomBytes,createCipheriv,createDecipheriv,generateKeyPairSync,createPublicKey,createPrivateKey,publicEncrypt,privateDecrypt,constants} from 'node:crypto';
const MAX=64*1024*1024, FORMAT='prime-portal-records-v1';
const hash=bytes=>createHash('sha256').update(bytes).digest('hex');
const allowedPath=name=>name==='accounts.json'||/^documents\/[a-f0-9]{64}\.txt$/.test(name);
function absolute(value){if(!value||!path.isAbsolute(value))throw Error('An explicit absolute operator path is required');return path.resolve(value);}
async function regular(file){const s=await fs.lstat(file);if(!s.isFile()||s.isSymbolicLink()||s.size>MAX)throw Error('Expected a bounded regular file');return fs.readFile(file);}
async function publicAt(file){const bytes=await regular(absolute(file));if(!bytes.toString().startsWith('-----BEGIN PUBLIC KEY-----'))throw Error('Only a public backup key belongs on the host');const key=createPublicKey(bytes);if(key.asymmetricKeyType!=='rsa'||key.asymmetricKeyDetails.modulusLength<3072)throw Error('RSA3072 or stronger required');return key;}
async function privateAt(file){const key=createPrivateKey(await regular(absolute(file)));if(key.asymmetricKeyType!=='rsa'||key.asymmetricKeyDetails.modulusLength<3072)throw Error('RSA3072 or stronger required');return key;}
function stateAt(bytes){
 const state=JSON.parse(bytes.toString('utf8'));
 if(state.version!==1||Object.keys(state).some(k=>!['version','accounts','challenges','sessions','audit','reviews','intakes','revokedEmails'].includes(k))||
    !['accounts','challenges','sessions'].every(k=>Array.isArray(state[k]))||['audit','reviews','intakes','revokedEmails'].some(k=>state[k]!==undefined&&!Array.isArray(state[k])))throw Error('Account schema requires review');
 if((state.revokedEmails||[]).some(email=>typeof email!=='string'||!email))throw Error('Invalid account record');
 for(const k of ['accounts','challenges','sessions','audit','reviews','intakes'])if((state[k]||[]).some(x=>!x||typeof x!=='object'||Array.isArray(x)))throw Error('Invalid account record');
 return state;
}
function checkFiles(files){
 if(!Array.isArray(files)||files.length<1||files.length>10000||new Set(files.map(f=>f.path)).size!==files.length)throw Error('Invalid snapshot manifest');
 const decoded=new Map();let total=0;
 for(const f of files){if(!allowedPath(f.path)||typeof f.content!=='string'||!/^[a-f0-9]{64}$/.test(f.sha256))throw Error('Invalid snapshot member');const bytes=Buffer.from(f.content,'base64');total+=bytes.length;if(total>MAX||hash(bytes)!==f.sha256)throw Error('Snapshot integrity failed');if(f.path.startsWith('documents/')&&hash(bytes)!==path.basename(f.path,'.txt'))throw Error('Archived document hash failed');decoded.set(f.path,bytes);}
 if(!decoded.has('accounts.json'))throw Error('Account file missing');
 const state=stateAt(decoded.get('accounts.json'));
 const digests=[...state.accounts.flatMap(a=>[a.termsDigest,...(a.consentHistory||[]).map(c=>c.termsDigest)]),...(state.challenges||[]).map(c=>c.termsDigest),...(state.reviews||[]).map(c=>c.termsDigest)].filter(Boolean);
 for(const d of digests)if(!/^[a-f0-9]{64}$/.test(d)||!decoded.has('documents/'+d+'.txt'))throw Error('Referenced Terms document missing');
 return {decoded,state};
}
export async function createKeyPair({privateKeyFile,publicKeyFile}){
 privateKeyFile=absolute(privateKeyFile);publicKeyFile=absolute(publicKeyFile);
 if(privateKeyFile===publicKeyFile)throw Error('Separate private and public key destinations required');
 // Refuse predictable partial setup before generating or writing either key.
 // Exclusive writes below still guard races; an I/O failure can leave an
 // incomplete pair. Preserve it for operator review, never silently replace it.
 for(const file of [privateKeyFile,publicKeyFile]){
  try{await fs.lstat(file);}catch(e){if(e.code==='ENOENT')continue;throw e;}
  throw Error('Key destination already exists; preserve it and choose new paths');
 }
 const keys=generateKeyPairSync('rsa',{modulusLength:3072,publicKeyEncoding:{type:'spki',format:'pem'},privateKeyEncoding:{type:'pkcs8',format:'pem'}});
 await fs.writeFile(absolute(privateKeyFile),keys.privateKey,{flag:'wx',mode:0o600});
 await fs.writeFile(absolute(publicKeyFile),keys.publicKey,{flag:'wx',mode:0o644});return {keyPairCreated:true,privateKeyMustStayOffHost:true};
}
export async function snapshotAccounts({directory,publicKeyFile,output,noticeFiles=[],now=Date.now()}){
 directory=absolute(directory);output=absolute(output);
 if(output===directory||output.startsWith(directory+path.sep))throw Error('Snapshot must be outside the account directory');
 if((await fs.lstat(directory)).isSymbolicLink())throw Error('Account directory cannot be a symlink');
 const requireIdle=async()=>{try{await fs.lstat(path.join(directory,'accounts.json.lock'));}catch(e){if(e.code==='ENOENT')return;throw e;}throw Error('Quiesce consumer writes and review the existing writer lock before capture');};
 await requireIdle();
 const files=[],sources=[];
 const add=async name=>{const file=path.join(directory,name),bytes=await regular(file);sources.push({file,sha256:hash(bytes)});files.push({path:name,sha256:hash(bytes),content:bytes.toString('base64')});};
 await add('accounts.json');
 const documentNames=async()=>{try{const d=await fs.lstat(path.join(directory,'documents'));if(!d.isDirectory()||d.isSymbolicLink())throw Error('Invalid document directory');return(await fs.readdir(path.join(directory,'documents'))).sort();}catch(e){if(e.code==='ENOENT')return[];throw e;}};
 const documents=await documentNames();
 for(const name of documents.sort()){if(!/^[a-f0-9]{64}\.txt$/.test(name))throw Error('Unknown document member');await add('documents/'+name);}
 // Separately configured privacy notices are not necessarily in accounts/documents.
 // Include only exact operator-reviewed bytes, never infer notice approval.
 if(!Array.isArray(noticeFiles)||noticeFiles.length>100)throw Error('Bounded reviewed notices required');
 for(const notice of noticeFiles){
  if(!notice||!/^[a-f0-9]{64}$/.test(notice.sha256||''))throw Error('Reviewed notice digest required');
  const bytes=await regular(absolute(notice.file));if(hash(bytes)!==notice.sha256)throw Error('Reviewed notice bytes changed');
  sources.push({file:absolute(notice.file),sha256:notice.sha256});
  const name='documents/'+notice.sha256+'.txt';
  if(!files.some(f=>f.path===name))files.push({path:name,sha256:notice.sha256,content:bytes.toString('base64')});
 }
 checkFiles(files);
 const plain=Buffer.from(JSON.stringify({format:FORMAT,createdAt:now,files}));if(plain.length>MAX*0.7)throw Error('Snapshot too large');
 const key=randomBytes(32),iv=randomBytes(12),cipher=createCipheriv('aes-256-gcm',key,iv);
 const wrappedKey=publicEncrypt({key:await publicAt(publicKeyFile),padding:constants.RSA_PKCS1_OAEP_PADDING,oaepHash:'sha256'},key);cipher.setAAD(Buffer.from(FORMAT));
 const encrypted=Buffer.concat([cipher.update(plain),cipher.final()]);
 const envelope=Buffer.from(JSON.stringify({format:FORMAT,wrappedKey:wrappedKey.toString('base64'),iv:iv.toString('base64'),tag:cipher.getAuthTag().toString('base64'),data:encrypted.toString('base64')}));
 // A real capture still needs an approved maintenance hold. Detect observed
 // changes rather than asserting unchanged sources merely because we read them.
 await requireIdle();
 if(JSON.stringify(await documentNames())!==JSON.stringify(documents))throw Error('Consumer document inventory changed during capture');
 for(const source of sources)if(hash(await regular(source.file))!==source.sha256)throw Error('Consumer source changed during capture');
 await requireIdle();
 await fs.writeFile(output,envelope,{flag:'wx',mode:0o600});
 return {encrypted:true,files:files.length,sha256:hash(envelope),sourceUnchangedAtVerification:true,requires:'Quiesce writers for actual capture; reconcile post-snapshot account and notice changes before release'};
}
async function readSnapshot({input,privateKeyFile},format=FORMAT,validate=checkFiles){
 const envelope=JSON.parse((await regular(absolute(input))).toString('utf8'));
 if(envelope.format!==format||typeof envelope.data!=='string'||envelope.data.length>MAX*1.4)throw Error('Invalid encrypted snapshot');
 const iv=Buffer.from(envelope.iv||'','base64'),tag=Buffer.from(envelope.tag||'','base64');if(iv.length!==12||tag.length!==16)throw Error('Invalid encrypted snapshot');
 const key=privateDecrypt({key:await privateAt(privateKeyFile),padding:constants.RSA_PKCS1_OAEP_PADDING,oaepHash:'sha256'},Buffer.from(envelope.wrappedKey||'','base64'));if(key.length!==32)throw Error('Invalid wrapped backup key');
 const decipher=createDecipheriv('aes-256-gcm',key,iv);decipher.setAAD(Buffer.from(format));decipher.setAuthTag(tag);
 const plain=Buffer.concat([decipher.update(Buffer.from(envelope.data,'base64')),decipher.final()]);if(plain.length>MAX)throw Error('Snapshot too large');
 const payload=JSON.parse(plain.toString('utf8'));if(payload.format!==format)throw Error('Snapshot format mismatch');return validate(payload.files);
}
// Configured notices must remain recoverable before any account store exists.
// This separate format contains documents only: no invented account or consent.
const NOTICE_FORMAT='prime-notice-records-v1';
function checkNoticeFiles(files){
 if(!Array.isArray(files)||!files.length||files.length>100||new Set(files.map(f=>f.path)).size!==files.length)throw Error('Invalid notice manifest');
 const decoded=new Map();let total=0;
 for(const f of files){
  if(!/^documents\/[a-f0-9]{64}\.txt$/.test(f.path)||typeof f.content!=='string')throw Error('Invalid notice member');
  const bytes=Buffer.from(f.content,'base64');total+=bytes.length;
  if(total>MAX||hash(bytes)!==f.sha256||f.sha256!==path.basename(f.path,'.txt'))throw Error('Notice integrity failed');
  decoded.set(f.path,bytes);
 }
 return {decoded};
}
export async function snapshotNotices({noticeFiles,publicKeyFile,output,now=Date.now()}){
 output=absolute(output);
 if(!Array.isArray(noticeFiles)||!noticeFiles.length||noticeFiles.length>100)throw Error('Bounded reviewed notices required');
 const files=[],sources=[];
 for(const notice of noticeFiles){
  if(!notice||!/^[a-f0-9]{64}$/.test(notice.sha256||''))throw Error('Reviewed notice digest required');
  const file=absolute(notice.file),bytes=await regular(file);
  if(hash(bytes)!==notice.sha256)throw Error('Reviewed notice bytes changed');
  sources.push({file,sha256:notice.sha256});
  const name='documents/'+notice.sha256+'.txt';
  if(!files.some(f=>f.path===name))files.push({path:name,sha256:notice.sha256,content:bytes.toString('base64')});
 }
 checkNoticeFiles(files);
 const plain=Buffer.from(JSON.stringify({format:NOTICE_FORMAT,createdAt:now,files}));if(plain.length>MAX*0.7)throw Error('Snapshot too large');
 const key=randomBytes(32),iv=randomBytes(12),cipher=createCipheriv('aes-256-gcm',key,iv);cipher.setAAD(Buffer.from(NOTICE_FORMAT));
 const wrappedKey=publicEncrypt({key:await publicAt(publicKeyFile),padding:constants.RSA_PKCS1_OAEP_PADDING,oaepHash:'sha256'},key);
 const encrypted=Buffer.concat([cipher.update(plain),cipher.final()]);
 const envelope=Buffer.from(JSON.stringify({format:NOTICE_FORMAT,wrappedKey:wrappedKey.toString('base64'),iv:iv.toString('base64'),tag:cipher.getAuthTag().toString('base64'),data:encrypted.toString('base64')}));
 for(const source of sources)if(hash(await regular(source.file))!==source.sha256)throw Error('Notice source changed during capture');
 await fs.writeFile(output,envelope,{flag:'wx',mode:0o600});
 return {encrypted:true,files:files.length,sha256:hash(envelope),sourceUnchangedAtVerification:true,accountsIncluded:false,activationApproved:false};
}
export async function stageNoticeRecovery({input,privateKeyFile,directory,now=Date.now()}){
 directory=absolute(directory);if(!Number.isSafeInteger(now)||now<0)throw Error('Invalid recovery time');
 const {decoded}=await readSnapshot({input,privateKeyFile},NOTICE_FORMAT,checkNoticeFiles);
 await fs.mkdir(directory,{mode:0o700});await fs.mkdir(path.join(directory,'documents'),{mode:0o700});
 for(const [name,bytes] of decoded)await fs.writeFile(path.join(directory,name),bytes,{flag:'wx',mode:0o600});
 const report={format:'prime-notice-recovery-hold-v1',createdAt:now,documents:decoded.size,hashesVerified:true,accountsCreated:0,sessionsCreated:0,activationApproved:false,requires:'Keep access and delivery disabled; document recovery is not notice adoption or client activation'};
 await fs.writeFile(path.join(directory,'recovery-hold.json'),JSON.stringify(report,null,2)+'\n',{flag:'wx',mode:0o600});return report;
}
const MEMBER_FORMAT='prime-member-records-v1';
function checkMemberFiles(files){
 if(!Array.isArray(files)||files.length!==2||new Set(files.map(f=>f.path)).size!==2)throw Error('Invalid Member manifest');
 const decoded=new Map();let total=0;
 for(const f of files){
  if(!['member-accounts.json','member-scope.json'].includes(f.path)||typeof f.content!=='string'||!/^[a-f0-9]{64}$/.test(f.sha256))throw Error('Invalid Member snapshot member');
  const bytes=Buffer.from(f.content,'base64');total+=bytes.length;
  if(total>MAX||hash(bytes)!==f.sha256)throw Error('Member snapshot integrity failed');decoded.set(f.path,bytes);
 }
 const state=JSON.parse(decoded.get('member-accounts.json').toString('utf8'));
 if(state.version!==1||Object.keys(state).some(k=>!['version','accounts','invitations','sessions','audit'].includes(k))||!['accounts','invitations','sessions','audit'].every(k=>Array.isArray(state[k])&&state[k].every(v=>v&&typeof v==='object'&&!Array.isArray(v))))throw Error('Member schema requires review');
 if(state.accounts.some(a=>!a.password||typeof a.password!=='object'||!Number.isFinite(a.password.expiresAt)))throw Error('Member credential schema requires review');
 const scope=JSON.parse(decoded.get('member-scope.json').toString('utf8'));
 if(scope.version!==1||!Array.isArray(scope.principals)||!Array.isArray(scope.serviceCases)||typeof scope.acknowledgement?.text!=='string'||typeof scope.acknowledgement?.version!=='string')throw Error('Member scope requires review');
 return {decoded,state};
}
export async function snapshotMemberAccounts({directory,scopeFile,publicKeyFile,output,now=Date.now()}){
 directory=absolute(directory);scopeFile=absolute(scopeFile);output=absolute(output);
 if(output===directory||output.startsWith(directory+path.sep)||output===scopeFile||(await fs.lstat(directory)).isSymbolicLink())throw Error('Separate Member snapshot destination required');
 const accountFile=path.join(directory,'member-accounts.json');
 const requireIdle=async()=>{try{await fs.lstat(accountFile+'.lock');}catch(e){if(e.code==='ENOENT')return;throw e;}throw Error('Quiesce Member writes and review the existing writer lock before capture');};
 await requireIdle();
 const files=[];
 for(const [name,file] of [['member-accounts.json',accountFile],['member-scope.json',scopeFile]]){const bytes=await regular(file);files.push({path:name,sha256:hash(bytes),content:bytes.toString('base64')});}
 checkMemberFiles(files);
 const plain=Buffer.from(JSON.stringify({format:MEMBER_FORMAT,createdAt:now,files}));if(plain.length>MAX*0.7)throw Error('Member snapshot too large');
 const key=randomBytes(32),iv=randomBytes(12),cipher=createCipheriv('aes-256-gcm',key,iv);cipher.setAAD(Buffer.from(MEMBER_FORMAT));
 const wrappedKey=publicEncrypt({key:await publicAt(publicKeyFile),padding:constants.RSA_PKCS1_OAEP_PADDING,oaepHash:'sha256'},key);
 const encrypted=Buffer.concat([cipher.update(plain),cipher.final()]);
 const envelope=Buffer.from(JSON.stringify({format:MEMBER_FORMAT,wrappedKey:wrappedKey.toString('base64'),iv:iv.toString('base64'),tag:cipher.getAuthTag().toString('base64'),data:encrypted.toString('base64')}));
 // As with inquiry captures, an actual backup still requires an operator
 // maintenance hold. These checks detect moving source bytes; they are not an
 // atomic snapshot or permission to interrupt writers or break their locks.
 await requireIdle();
 for(const f of files){const file=f.path==='member-accounts.json'?accountFile:scopeFile;if(hash(await regular(file))!==f.sha256)throw Error('Member source changed during capture');}
 await requireIdle();
 await fs.writeFile(output,envelope,{flag:'wx',mode:0o600});
 return {encrypted:true,files:2,sha256:hash(envelope),activationApproved:false,sourceUnchangedAtVerification:true,requires:'Quiesce writers for actual capture; reconcile the account and scope against authoritative post-snapshot changes before release'};
}
export async function stageMemberRecovery({input,privateKeyFile,directory,now=Date.now()}){
 directory=absolute(directory);if(!Number.isSafeInteger(now)||now<0)throw Error('Invalid recovery time');
 const {decoded,state}=await readSnapshot({input,privateKeyFile},MEMBER_FORMAT,checkMemberFiles);
 // The current scope contains exact notice bytes, but an older acceptance may
 // refer to a different notice. A version label alone cannot prove those bytes.
 const scope=JSON.parse(decoded.get('member-scope.json').toString('utf8'));
 const noticeVersion=scope.acknowledgement.version+':'+hash(scope.acknowledgement.text);
 const acknowledgementsMatched=state.accounts.filter(a=>a.acknowledgementVersion===noticeVersion&&Number.isFinite(a.memberAcknowledgedAt)&&a.memberAcknowledgedAt>0).length;
 const acknowledgementsUnresolved=state.accounts.length-acknowledgementsMatched;
 const held=structuredClone(state);held.sessions=[];held.invitations=[];
 held.accounts=held.accounts.map(a=>({...a,password:{...a.password,expiresAt:0}}));
 const heldBytes=Buffer.from(JSON.stringify(held)+'\n');
 const report={format:'prime-member-recovery-hold-v1',createdAt:now,activationApproved:false,accountsHeld:held.accounts.length,acknowledgementsMatched,acknowledgementsUnresolved,acknowledgementEvidenceComplete:acknowledgementsUnresolved===0,sessionsWithheld:state.sessions.length,invitationsWithheld:state.invitations.length,scopeWithheld:true,evidenceAccountSha256:hash(decoded.get('member-accounts.json')),evidenceScopeSha256:hash(decoded.get('member-scope.json')),heldAccountSha256:hash(heldBytes),requires:['Reconcile post-snapshot Member revocations, case changes and current permissions','Review exact acknowledgement and scope with authoritative current records','Keep runtime disabled; no old invitation/session or credential reactivation']};
 await fs.mkdir(directory,{mode:0o700});
 for(const name of ['evidence','held'])await fs.mkdir(path.join(directory,name),{mode:0o700});
 for(const [name,bytes] of decoded)await fs.writeFile(path.join(directory,'evidence',name),bytes,{flag:'wx',mode:0o600});
 await fs.writeFile(path.join(directory,'held','member-accounts.json'),heldBytes,{flag:'wx',mode:0o600});
 await fs.writeFile(path.join(directory,'recovery-hold.json'),JSON.stringify(report,null,2)+'\n',{flag:'wx',mode:0o600});
 return report;
}
// Lead receipts must survive disaster recovery without automatically replaying
// stale CRM, task or email actions. Decrypt only to evidence plus an empty queue.
const LEAD_FORMAT='prime-lead-records-v1';
function checkLeadFiles(files){
 if(!Array.isArray(files)||files.length>10000||new Set(files.map(f=>f.path)).size!==files.length)throw Error('Invalid inquiry manifest');
 const decoded=new Map();let total=0,pending=0;
 for(const f of files){
  if(!/^[a-f0-9]{64}\.json$/.test(f.path)||typeof f.content!=='string'||!/^[a-f0-9]{64}$/.test(f.sha256))throw Error('Invalid inquiry snapshot member');
  const bytes=Buffer.from(f.content,'base64');total+=bytes.length;if(total>MAX||hash(bytes)!==f.sha256)throw Error('Inquiry snapshot integrity failed');
  const entry=JSON.parse(bytes.toString('utf8'));
  if(!entry||typeof entry.id!=='string'||!Number.isFinite(entry.createdAt)||typeof entry.delivered!=='boolean'||!['crm','email','followup'].every(k=>typeof entry.channels?.[k]?.done==='boolean')||(!entry.delivered&&!entry.lead))throw Error('Inquiry schema requires review');
  if(!entry.delivered)pending++;decoded.set(f.path,bytes);
 }
 return {decoded,pending};
}
export async function snapshotLeadRecords({directory,publicKeyFile,output,now=Date.now()}){
 directory=absolute(directory);output=absolute(output);
 if(output===directory||output.startsWith(directory+path.sep)||(await fs.lstat(directory)).isSymbolicLink())throw Error('Separate inquiry snapshot destination required');
 const names=(await fs.readdir(directory)).sort();
 if(names.length>10000||names.some(n=>!/^[a-f0-9]{64}\.json$/.test(n)))throw Error('Quiesce inquiry writes and review unknown members before capture');
 const files=[];let total=0;for(const name of names){const bytes=await regular(path.join(directory,name));total+=bytes.length;if(total>MAX)throw Error('Inquiry snapshot too large');files.push({path:name,sha256:hash(bytes),content:bytes.toString('base64')});}
 const {pending}=checkLeadFiles(files);
 const plain=Buffer.from(JSON.stringify({format:LEAD_FORMAT,createdAt:now,files}));if(plain.length>MAX*0.7)throw Error('Inquiry snapshot too large');
 const key=randomBytes(32),iv=randomBytes(12),cipher=createCipheriv('aes-256-gcm',key,iv);cipher.setAAD(Buffer.from(LEAD_FORMAT));
 const wrappedKey=publicEncrypt({key:await publicAt(publicKeyFile),padding:constants.RSA_PKCS1_OAEP_PADDING,oaepHash:'sha256'},key);
 const encrypted=Buffer.concat([cipher.update(plain),cipher.final()]);
 // Refuse a visibly moving queue. An actual capture still requires an operator
 // maintenance hold; this comparison is not a cross-process lock/snapshot.
 if(JSON.stringify((await fs.readdir(directory)).sort())!==JSON.stringify(names))throw Error('Inquiry queue changed during capture');
 for(const f of files)if(hash(await regular(path.join(directory,f.path)))!==f.sha256)throw Error('Inquiry receipt changed during capture');
 const envelope=Buffer.from(JSON.stringify({format:LEAD_FORMAT,wrappedKey:wrappedKey.toString('base64'),iv:iv.toString('base64'),tag:cipher.getAuthTag().toString('base64'),data:encrypted.toString('base64')}));
 await fs.writeFile(output,envelope,{flag:'wx',mode:0o600});
 return {encrypted:true,files:files.length,pendingReceipts:pending,sha256:hash(envelope),activationApproved:false,sourceUnchangedAtVerification:true};
}
export async function stageLeadRecovery({input,privateKeyFile,directory,now=Date.now()}){
 directory=absolute(directory);if(!Number.isSafeInteger(now)||now<0)throw Error('Invalid recovery time');
 const {decoded,pending}=await readSnapshot({input,privateKeyFile},LEAD_FORMAT,checkLeadFiles);
 const report={format:'prime-lead-recovery-hold-v1',createdAt:now,activationApproved:false,evidenceReceipts:decoded.size,pendingReceiptsWithheld:pending,workingQueueEntries:0,requires:['Reconcile every post-snapshot CRM, email and task acknowledgement against authoritative systems','Keep delivery disabled and preserve original evidence; never attach evidence as a live queue','Release only individually reconciled inquiries under existing send/operating approval']};
 await fs.mkdir(directory,{mode:0o700});for(const name of ['evidence','held'])await fs.mkdir(path.join(directory,name),{mode:0o700});
 for(const [name,bytes] of decoded)await fs.writeFile(path.join(directory,'evidence',name),bytes,{flag:'wx',mode:0o600});
 await fs.writeFile(path.join(directory,'recovery-hold.json'),JSON.stringify(report,null,2)+'\n',{flag:'wx',mode:0o600});return report;
}
export async function restoreAccounts({input,privateKeyFile,directory}){
 directory=absolute(directory);const {decoded}=await readSnapshot({input,privateKeyFile});
 // mkdir without recursive refuses an existing target, even an empty directory.
 await fs.mkdir(directory,{mode:0o700});
 for(const [name,bytes] of decoded){const file=path.join(directory,name);if(name.startsWith('documents/'))await fs.mkdir(path.dirname(file),{recursive:true,mode:0o700});await fs.writeFile(file,bytes,{flag:'wx',mode:0o600});}
 return {restored:true,files:decoded.size,hashesVerified:true,existingTargetOverwritten:false};
}
// Recovery staging is distinct from the byte-exact forensic restore above.
// Preserve the complete original inside evidence; the held copy cannot revive
// old access or replay a stale pending intake. Never attach either to production.
export async function stageRecovery({input,privateKeyFile,directory,now=Date.now()}){
 directory=absolute(directory);
 if(!Number.isSafeInteger(now)||now<0)throw Error('Invalid recovery time');
 const {decoded,state}=await readSnapshot({input,privateKeyFile});
 const held=structuredClone(state);
 held.accounts=held.accounts.map(a=>({...a,revoked:true}));
 held.sessions=[];held.challenges=[];held.reviews=[];held.intakes=[];
 const report={format:'prime-portal-recovery-hold-v1',createdAt:now,activationApproved:false,
  evidenceAccountSha256:hash(decoded.get('accounts.json')),heldAccountSha256:hash(Buffer.from(JSON.stringify(held)+'\n')),
  accountsHeld:held.accounts.length,sessionsWithheld:state.sessions.length,challengesWithheld:state.challenges.length,
  termsReceiptsWithheld:(state.reviews||[]).length,intakesWithheld:(state.intakes||[]).length,
  pendingIntakesWithheld:(state.intakes||[]).filter(j=>!j.done).length,
  requires:['Reconcile post-snapshot revocations and account changes against authoritative records',
   'Reconcile delivery receipts before replaying any intake; no automatic sends',
   'Review current permissions, notices, retention and operator release before any activation']};
 await fs.mkdir(directory,{mode:0o700});
 for(const name of ['evidence','held'])await fs.mkdir(path.join(directory,name),{mode:0o700});
 for(const [name,bytes] of decoded){
  for(const target of ['evidence',...(name==='accounts.json'?[]:['held'])]){
   const file=path.join(directory,target,name);await fs.mkdir(path.dirname(file),{recursive:true,mode:0o700});
   await fs.writeFile(file,bytes,{flag:'wx',mode:0o600});
  }
 }
 await fs.writeFile(path.join(directory,'held','accounts.json'),JSON.stringify(held)+'\n',{flag:'wx',mode:0o600});
 await fs.writeFile(path.join(directory,'recovery-hold.json'),JSON.stringify(report,null,2)+'\n',{flag:'wx',mode:0o600});
 return {staged:true,activationApproved:false,sourcePreserved:true,accountsHeld:report.accountsHeld,pendingIntakesWithheld:report.pendingIntakesWithheld,oldAccessWithheld:true};
}
const knownActions=new Set(['account.closed','account.verified','password.renewed','session.started','session.expired','session.ended','session.access','sold.search.requested','login.denied','account.intake.delivered','account.revoked','account.unrevoked','sold.detail.lookup']);
const time=v=>Number.isSafeInteger(v)&&v>=0?v:null;
const version=v=>typeof v==='string'&&/^[A-Za-z0-9._-]{1,100}$/.test(v)?v:null;
const id=v=>typeof v==='string'&&/^[a-f0-9-]{36}$/.test(v)?v:null;
export async function exportAccountAudit({directory,output,now=Date.now()}){
 const state=stateAt(await regular(path.join(absolute(directory),'accounts.json')));
 const accounts=state.accounts.map(a=>{
  if(!id(a.accountId))throw Error('Invalid account identity');
  const credentials=[...(a.passwordHistory||[]),...(a.password?[a.password]:[])];
  const validity=credentials.map(p=>({createdAt:time(p.createdAt),expiresAt:time(p.expiresAt)}));
  const complete=validity.length>0&&validity.every(p=>p.expiresAt!==null);
  return {accountId:a.accountId,role:['client','agent','prime_agent'].includes(a.role)?a.role:'unknown',createdAt:time(a.createdAt),verified:a.verified===true,revoked:a.revoked===true,
   credentialValidity:validity,minimumRetentionThrough:complete?Math.max(...validity.map(p=>p.expiresAt))+180*86400000:null,retentionHold:complete?'minimum only; other obligations may extend':'missing credential-validity history; retain for review',
   consentHistory:(a.consentHistory||[]).map(c=>({termsVersion:version(c.termsVersion),privacyVersion:version(c.privacyVersion),termsDigest:/^[a-f0-9]{64}$/.test(c.termsDigest||'')?c.termsDigest:null,viewedAt:time(c.viewedAt),acceptedAt:time(c.acceptedAt),termsAccepted:c.termsAccepted===true,privacyAcknowledged:c.privacyAcknowledged===true,relationshipAcknowledged:c.relationshipAcknowledged===true,bonaFideInterest:c.bonaFideInterest===true,portalServiceAcknowledged:c.portalServiceAcknowledged===true}))};
 });
 const audit=(state.audit||[]).filter(e=>knownActions.has(e.action)).map(e=>({eventId:id(e.eventId),accountId:id(e.accountId),at:time(e.at),action:e.action,...(['absolute','inactivity'].includes(e.reason)?{reason:e.reason}:{})}));
 const report={format:'prime-portal-audit-v1',createdAt:now,pseudonymous:true,credentialMaterialIncluded:false,identityFieldsIncluded:false,listingFieldsIncluded:false,automaticDeletionPerformed:false,accounts,audit,unrecognizedAuditEventsOmitted:(state.audit||[]).length-audit.length};
 await fs.writeFile(absolute(output),JSON.stringify(report,null,2)+'\n',{flag:'wx',mode:0o600});
 return {exported:true,accounts:accounts.length,auditEvents:audit.length,credentialMaterialIncluded:false,identityFieldsIncluded:false,automaticDeletionPerformed:false};
}
export async function closePortalAccount({directory,accountId,confirmedRequest=false}){
 if(confirmedRequest!==true)throw Error('A verified account-closure request is required');
 directory=absolute(directory);
 const state=stateAt(await regular(path.join(directory,'accounts.json')));
 const account=state.accounts.find(a=>a.accountId===accountId);
 if(!account)throw Error('Exact account reference required');
 const engine=createVowAccounts({directory,termsVersion:account.termsVersion,privacyVersion:account.privacyVersion,termsDigest:account.termsDigest,
  sendVerification:async()=>{throw Error('Operator closure never sends mail');}});
 return engine.closeAccount(accountId);
}
if(process.argv[1]&&await fs.realpath(process.argv[1])===fileURLToPath(import.meta.url)){
 try{
  const [mode,a,b,c,d,e]=process.argv.slice(2);let result;
  if(mode==='snapshot'&&!!d!==!!e)throw Error('Notice path and reviewed digest must be supplied together');
  if(mode==='keygen')result=await createKeyPair({privateKeyFile:a,publicKeyFile:b});
  else if(mode==='snapshot')result=await snapshotAccounts({directory:a,publicKeyFile:b,output:c,noticeFiles:d?[{file:d,sha256:e}]:[]});
  else if(mode==='restore')result=await restoreAccounts({input:a,privateKeyFile:b,directory:c});
  else if(mode==='stage-recovery')result=await stageRecovery({input:a,privateKeyFile:b,directory:c});
  else if(mode==='member-snapshot')result=await snapshotMemberAccounts({directory:a,scopeFile:b,publicKeyFile:c,output:d});
  else if(mode==='member-stage-recovery')result=await stageMemberRecovery({input:a,privateKeyFile:b,directory:c});
  else if(mode==='notice-stage-recovery')result=await stageNoticeRecovery({input:a,privateKeyFile:b,directory:c});
  else if(mode==='lead-snapshot')result=await snapshotLeadRecords({directory:a,publicKeyFile:b,output:c});
  else if(mode==='lead-stage-recovery')result=await stageLeadRecovery({input:a,privateKeyFile:b,directory:c});
  else if(mode==='audit')result=await exportAccountAudit({directory:a,output:b});
  else if(mode==='close')result=await closePortalAccount({directory:a,accountId:b,confirmedRequest:c==='--confirmed-request'});
  else throw Error('Use keygen, snapshot, restore, stage-recovery, member-snapshot, member-stage-recovery, lead-snapshot, lead-stage-recovery, notice-stage-recovery, audit or close with explicit absolute paths');
  console.log(JSON.stringify(result));
 }catch{console.error('Portal record operation failed; source retained. Inspect paths, permissions, key and record integrity privately.');process.exitCode=1;}
}
