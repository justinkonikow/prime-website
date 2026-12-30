import fs from 'node:fs/promises';
import path from 'node:path';
import { createHash, randomBytes, randomUUID, scrypt, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';
import { PasswordRecordError, attachPasswordRecord, saveSealedPassword } from './vow-password-record.mjs';
import { sanitizeCurrentInquiry, sanitizeFirstDiscovery, validInquiryId } from './attribution.mjs';
import {
  VOW_ATTESTATION_MESSAGE,
  VOW_DAILY_SOLD_MESSAGE,
  VOW_REVOKED_MESSAGE,
  consumerPortalRole,
  dailySoldLimit,
  primeTeamEmail,
  revokedEmailListed,
  roleForEmail,
  vowSignupDecision,
} from './vow-access.mjs';

const locks = new Map();
const digest = token => createHash('sha256').update(token).digest('hex');
const validToken = token => typeof token === 'string' && /^[A-Za-z0-9_-]{43}$/.test(token);
const derive = promisify(scrypt);
const PASSWORD_LIFETIME = 90 * 86400000;
const validPassword = value => typeof value === 'string' && value.length >= 8 && value.length <= 128 && value.trim().length > 0;
export class AccountError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}
// Persistent single-instance account storage, separate from the release and
// lead outbox. The HTTP portal remains disabled by default. Sender receives the verification
// token; the registration caller never does. Verified service intake uses a durable
// queue only when explicitly configured; no listing activity or credentials enter it.
export function createVowAccounts({ directory, sendVerification, termsVersion, privacyVersion, termsDigest,
  deliverVerifiedAccount, consumerAccessApproved = false, allowedEmails, passwordRecordKey = '', requirePasswordRecord = false, env = process.env, now = Date.now, tokenLifetime = 30 * 60000, sessionLifetime = 30 * 86400000, inactivityLifetime = 60 * 60000 }) {
  if (!directory || typeof sendVerification !== 'function' || !termsVersion || !privacyVersion || !/^[a-f0-9]{64}$/.test(termsDigest || ''))
    throw Error('Account storage, verification sender and document versions are required');
  if (![tokenLifetime, sessionLifetime,inactivityLifetime].every(n => Number.isSafeInteger(n) && n > 0) || inactivityLifetime > 60 * 60000) throw Error('Invalid account lifetimes');
  if(allowedEmails!==undefined&&(!Array.isArray(allowedEmails)||!allowedEmails.length||allowedEmails.length>20||allowedEmails.some(e=>typeof e!=='string'||e.length>254||! /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e.trim()))))throw Error('Explicit bounded trial participants required');
  const participants=allowedEmails===undefined?null:new Set(allowedEmails.map(e=>e.trim().toLowerCase()));
  const permittedEmail=email=>!participants||participants.has(email);
  const filename = path.join(path.resolve(directory), 'accounts.json');
  const audit = (state, action, accountId, reason) => {
    state.audit.push({eventId:randomUUID(),at:now(),action,accountId,...(reason ? {reason} : {})});
  };
  const emailRevoked = (state, email) => revokedEmailListed(email, env) || state.revokedEmails.includes(String(email || '').trim().toLowerCase());
  const accountBlocked = (state, account) => Boolean(account?.revoked) || emailRevoked(state, account?.email);
  const acceptanceOpen = account => Number.isFinite(account?.acceptanceExpiresAt) && account.acceptanceExpiresAt > now()
    && Number.isFinite(account.relationshipAcknowledgedAt)
    && Number.isFinite(account.termsAcceptedAt)
    && Number.isFinite(account.privacyAcceptedAt);
  const credentialOpen = account => Boolean(account?.password) && account.password.expiresAt > now();
  const rememberPassword = async (email, accountId, password, createdAt, expiresAt) => {
    try {
      return await saveSealedPassword({ directory, key: passwordRecordKey, required: requirePasswordRecord, email, accountId, password, createdAt, expiresAt });
    } catch (error) {
      if (error instanceof PasswordRecordError) throw new AccountError(error.status, error.message);
      throw error;
    }
  };
  const stampConsent = (account, consent) => {
    const acceptedAt = Number.isFinite(consent?.acceptedAt) ? consent.acceptedAt : NaN;
    if (!Number.isFinite(acceptedAt) || consent.relationshipAcknowledged !== true || consent.termsAccepted !== true || consent.privacyAcknowledged !== true)
      throw new AccountError(401, 'Please review the current portal documents and request a new link.');
    account.termsVersion = termsVersion;
    account.privacyVersion = privacyVersion;
    account.termsDigest = termsDigest;
    account.termsAcceptedAt = acceptedAt;
    account.privacyAcceptedAt = acceptedAt;
    account.relationshipAcknowledgedAt = acceptedAt;
    account.acceptanceExpiresAt = acceptedAt + PASSWORD_LIFETIME;
    account.consentHistory ||= [];
    account.consentHistory.push(consent);
  };
  const startSession = (state, account) => {
    const sessionToken = randomBytes(32).toString('base64url');
    const bounded = Math.min(sessionLifetime, PASSWORD_LIFETIME - 1);
    const passwordEnd = Number.isFinite(account.password?.expiresAt) ? account.password.expiresAt : now() + bounded;
    const acceptanceEnd = Number.isFinite(account.acceptanceExpiresAt) ? account.acceptanceExpiresAt : now();
    const expiresAt = Math.min(now() + bounded, passwordEnd, acceptanceEnd);
    if (!(expiresAt > now())) throw new AccountError(403, 'Confirm your email and accept the current terms again. A confirmation lasts 90 days.');
    state.sessions.push({tokenHash:digest(sessionToken),accountId:account.accountId,createdAt:now(),lastSeenAt:now(),expiresAt,termsVersion,privacyVersion});
    audit(state,'session.started',account.accountId);
    return {sessionToken,expiresAt};
  };
  async function transaction(action) {
    const previous = locks.get(filename) || Promise.resolve();
    const operation = previous.catch(() => {}).then(async () => {
      await fs.mkdir(path.dirname(filename), {recursive:true, mode:0o700});
      // Coordinate the website and separate trusted operator commands. An
      // atomic rename alone cannot prevent a stale writer undoing a closure.
      const lockDirectory=filename+'.lock',deadline=Date.now()+2000;
      for(;;){
        try{await fs.mkdir(lockDirectory,{mode:0o700});break;}
        catch(error){
          if(error.code!=='EEXIST')throw new AccountError(503,'Portal account storage needs review.');
          if(Date.now()>=deadline)throw new AccountError(503,'Portal account storage is busy or needs review. Please retry.');
          await new Promise(resolve=>setTimeout(resolve,20));
        }
      }
      // Preserve a crashed writer's hold for review; never break an existing
      // lock by age or remove another process's lock automatically.
      try {
      let state;
      try { state = JSON.parse(await fs.readFile(filename, 'utf8')); }
      catch (error) {
        if (error.code === 'ENOENT') state = {version:1, accounts:[], challenges:[], sessions:[], audit:[]};
        else throw new AccountError(503, 'Portal account storage needs review.');
      }
      // Additive migration preserves all old accounts and audit history. No
      // automatic deletion/retention policy is introduced here.
      if (state.audit === undefined) state.audit = [];
      if (state.reviews === undefined) state.reviews = [];
      if (state.intakes === undefined) state.intakes = [];
      if (state.revokedEmails === undefined) state.revokedEmails = [];
      if (state.version !== 1 || ![state.accounts,state.challenges,state.sessions,state.audit,state.reviews,state.intakes,state.revokedEmails].every(Array.isArray) ||
          [...state.accounts,...state.challenges,...state.sessions,...state.audit,...state.reviews,...state.intakes].some(item => !item || typeof item !== 'object' || Array.isArray(item)) ||
          state.revokedEmails.some(item => typeof item !== 'string'))
        throw new AccountError(503, 'Portal account storage needs review.');
      const result = await action(state);
      const temporary = filename + '.' + randomUUID() + '.tmp';
      try {
        await fs.writeFile(temporary, JSON.stringify(state) + '\n', {flag:'wx',mode:0o600});
        await fs.rename(temporary, filename);
      } finally { await fs.rm(temporary, {force:true}); }
      return result;
      } finally { await fs.rmdir(lockDirectory); }
    });
    locks.set(filename, operation);
    try { return await operation; }
    finally { if (locks.get(filename) === operation) locks.delete(filename); }
  }
  const prune = state => {
    state.reviews = state.reviews.filter(review => review.expiresAt > now());
    state.challenges = state.challenges.filter(challenge => challenge.expiresAt > now());
    state.sessions = state.sessions.filter(session => {
      if (session.expiresAt > now()) return true;
      audit(state,'session.expired',session.accountId,'absolute');
      return false;
    });
  };
  async function deliverVerifiedIntakes() {
    if (typeof deliverVerifiedAccount !== 'function') return {processed:0};
    const key=filename+':intake';
    const previous=locks.get(key)||Promise.resolve();
    const operation=previous.catch(()=>{}).then(async()=>{
      const due=await transaction(state=>state.intakes.filter(job=>!job.done && !job.heldAt && permittedEmail(job.email) && !primeTeamEmail(job.email) && state.accounts.some(a=>a.accountId===job.accountId && a.verified===true && !accountBlocked(state, a) && a.role !== 'prime_agent') && (job.nextAttemptAt||0)<=now()).slice(0,20));
      let processed=0;
      for(const job of due){
        // Recheck after enumeration so a closure stops queued work before a send.
        const canDeliver=()=>transaction(state=>state.accounts.some(a=>a.accountId===job.accountId&&a.verified===true&&!accountBlocked(state, a)&&a.role!=='prime_agent')&&!state.intakes.find(j=>j.accountId===job.accountId)?.heldAt);
        const active=await canDeliver();
        if(!active)continue;
        let receipt;
        try {receipt=await deliverVerifiedAccount({accountId:job.accountId,name:job.name,email:job.email,phone:job.phone||'',city:job.city||'',asset:job.asset||'',sourcePage:job.sourcePage||'/account',marketingConsent:job.marketingConsent===true,verifiedAt:job.verifiedAt,acknowledgedAt:job.acknowledgedAt,inquiryId:job.inquiryId,firstDiscovery:job.firstDiscovery,currentInquiry:job.currentInquiry},{canDeliver});}catch{}
        await transaction(state=>{
          const saved=state.intakes.find(item=>item.accountId===job.accountId);
          if(!saved || saved.done)return;
          saved.attempts=(saved.attempts||0)+1;
          if(receipt?.delivered===true && typeof receipt.reference==='string'){
            saved.done=true;saved.reference=receipt.reference;saved.completedAt=now();
            delete saved.name;delete saved.email;delete saved.phone;
            audit(state,'account.intake.delivered',job.accountId);
          }else saved.nextAttemptAt=now()+Math.min(3600000,30000*2**Math.min(saved.attempts-1,7));
        });
        processed++;
      }
      return {processed};
    });
    locks.set(key,operation);
    try{return await operation;}finally{if(locks.get(key)===operation)locks.delete(key);}
  }
  return {
    deliverVerifiedIntakes,
    // Operator only, never a public route. Identity/request authority must be
    // checked before calling. Retain consent, credential history and receipts.
    async closeAccount(accountId) {
      if(typeof accountId!=='string'||!accountId.trim())throw new AccountError(400,'An exact account reference is required.');
      return transaction(state=>{
        const account=state.accounts.find(a=>a.accountId===accountId);
        if(!account)throw new AccountError(404,'Account not found.');
        if(account.revoked)return {closed:true,alreadyClosed:true};
        account.revoked=true;account.closedAt=now();
        for(const challenge of state.challenges.filter(c=>c.email===account.email))challenge.cancelledAt=now();
        for(const job of state.intakes.filter(j=>j.accountId===accountId&&!j.done)){job.heldAt=now();job.holdReason='account.closed';}
        audit(state,'account.closed',accountId);
        return {closed:true,alreadyClosed:false};
      });
    },
    async recordTermsView(documentText) {
      if (typeof documentText !== 'string' || !documentText.trim() || documentText.length > 64000 || digest(documentText) !== termsDigest)
        throw new AccountError(503,'Portal terms do not match the current document version.');
      const receipt = randomBytes(32).toString('base64url');
      await transaction(async state => {
        prune(state);
        const archive = path.join(path.dirname(filename),'documents');
        const documentFile = path.join(archive,termsDigest+'.txt');
        await fs.mkdir(archive,{recursive:true,mode:0o700});
        try {await fs.writeFile(documentFile,documentText,{flag:'wx',mode:0o600});}
        catch(error) {if(error.code !== 'EEXIST') throw error;}
        if (digest(await fs.readFile(documentFile,'utf8')) !== termsDigest)
          throw new AccountError(503,'Archived portal terms need review.');
        state.reviews.push({tokenHash:digest(receipt),termsVersion,privacyVersion,termsDigest,viewedAt:now(),expiresAt:now()+30*60000});
      });
      return {receipt,termsVersion};
    },
    async requestVerification(input) {
      const email = typeof input?.email === 'string' ? input.email.trim().toLowerCase() : '';
      const name = typeof input?.name === 'string' ? input.name.trim() : '';
      if (name.length < 2 || name.length > 160 || email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
        throw new AccountError(400, 'Enter your name and valid email address.');
      if(!permittedEmail(email))throw new AccountError(403,'This preview is limited to approved participants.');
      const signup = vowSignupDecision(email, env);
      if (!signup.allowed) throw new AccountError(signup.status, signup.error);
      if (input.termsAccepted !== true || input.privacyAccepted !== true || input.bonaFideInterest !== true || input.relationshipAcknowledged !== true)
        throw new AccountError(400, 'Confirm the portal terms, privacy notice and property interest.');
      if (input.consumerAttestation !== true) throw new AccountError(400, VOW_ATTESTATION_MESSAGE);
      if (typeof deliverVerifiedAccount === 'function' && input.portalServiceAcknowledged !== true)
        throw new AccountError(400,'Acknowledge account-service processing through PRIME and Follow Up Boss.');
      const phone = typeof input.phone === 'string' ? input.phone.trim() : '';
      if (phone && !/^[0-9+(). -]{7,20}$/.test(phone)) throw new AccountError(400, 'Enter a valid phone number or leave it blank.');
      const marketingConsent = input.marketingConsent === true;
      const city = typeof input.city === 'string' ? input.city.trim().slice(0, 80) : '';
      const asset = typeof input.asset === 'string' ? input.asset.trim().slice(0, 40) : '';
      const sourcePage = typeof input.sourcePage === 'string' ? input.sourcePage.trim().slice(0, 200) : '';
      const inquiryId = validInquiryId(input.inquiry_id || input.inquiryId);
      const firstDiscovery = sanitizeFirstDiscovery(input.first_discovery || input.firstDiscovery);
      const currentInquiry = sanitizeCurrentInquiry(input.current_inquiry || input.currentInquiry || {}, { kind: 'portal', sourcePage, city, asset, inquiry_path: 'registration' });
      if (!validPassword(input.password)) throw new AccountError(400, 'Choose a password with 8 to 128 characters.');
      const salt = randomBytes(16).toString('hex');
      const storedPassword = { salt, hash: (await derive(input.password, salt, 64)).toString('hex'), createdAt: now(), expiresAt: now() + PASSWORD_LIFETIME };
      const token = randomBytes(32).toString('base64url');
      const tokenHash = digest(token);
      const expiresAt = now() + tokenLifetime;
      const queued = await transaction(state => {
        prune(state);
        if(state.accounts.some(a=>a.email===email&&accountBlocked(state, a)) || emailRevoked(state, email))throw new AccountError(403,VOW_REVOKED_MESSAGE);
        const reviewIndex = validToken(input.termsReceipt) ? state.reviews.findIndex(review => review.tokenHash === digest(input.termsReceipt) && review.termsVersion === termsVersion && review.privacyVersion === privacyVersion && review.termsDigest === termsDigest) : -1;
        if (reviewIndex < 0) throw new AccountError(400,'Open and review the current portal terms before accepting them.');
        if (state.challenges.some(challenge => challenge.email === email && challenge.createdAt + 60000 > now())) return false;
        const review = state.reviews.splice(reviewIndex,1)[0];
        state.challenges = state.challenges.filter(challenge => challenge.email !== email);
        const acceptedAt = now();
        state.challenges.push({tokenHash,email,name,phone,marketingConsent,city,asset,sourcePage,inquiryId,firstDiscovery,currentInquiry,password:storedPassword,termsVersion,privacyVersion,termsDigest,consent:{termsVersion,privacyVersion,termsDigest,viewedAt:review.viewedAt,acceptedAt,termsAcceptedAt:acceptedAt,privacyAcceptedAt:acceptedAt,relationshipAcknowledgedAt:acceptedAt,termsAccepted:true,privacyAcknowledged:true,relationshipAcknowledged:true,bonaFideInterest:true,consumerAttestation:true,marketingConsent,portalServiceAcknowledged:input.portalServiceAcknowledged===true},createdAt:acceptedAt,expiresAt});
        return true;
      });
      if (!queued) return {accepted:true};
      let passwordRecordId = null;
      try { passwordRecordId = await rememberPassword(email, '', input.password, storedPassword.createdAt, storedPassword.expiresAt); }
      catch (error) {
        await transaction(state => { state.challenges = state.challenges.filter(challenge => challenge.tokenHash !== tokenHash); });
        throw error;
      }
      if (passwordRecordId) {
        await transaction(state => {
          const challenge = state.challenges.find(item => item.tokenHash === tokenHash);
          if (challenge) challenge.passwordRecordId = passwordRecordId;
        });
      }
      try { await sendVerification({email,token,expiresAt,termsVersion,privacyVersion}); }
      catch {
        await transaction(state => { state.challenges = state.challenges.filter(challenge => challenge.tokenHash !== tokenHash); });
        throw new AccountError(503, 'The verification email could not be sent. Please retry.');
      }
      return {accepted:true};
    },
    async verify(token, password) {
      if (!validToken(token)) throw new AccountError(401, 'This verification link is invalid or expired.');
      return transaction(async state => {
        prune(state);
        const index = state.challenges.findIndex(challenge => challenge.tokenHash === digest(token));
        if (index < 0) throw new AccountError(401, 'This verification link is invalid or expired.');
        const challenge = state.challenges[index];
        if(challenge.cancelledAt || challenge.purpose === 'magic')throw new AccountError(401,'This verification link is invalid or expired.');
        if(!permittedEmail(challenge.email))throw new AccountError(403,'This preview is limited to approved participants.');
        if (challenge.termsVersion !== termsVersion || challenge.privacyVersion !== privacyVersion || challenge.termsDigest !== termsDigest || !challenge.consent)
          throw new AccountError(401, 'Please review the current portal documents and request a new link.');
        if (!validPassword(password)) throw new AccountError(400,'Choose a password with 8 to 128 characters.');
        let account = state.accounts.find(account => account.email === challenge.email);
        if (accountBlocked(state, account) || emailRevoked(state, challenge.email)) throw new AccountError(403, VOW_REVOKED_MESSAGE);
        if (!account) {
          account = {accountId:randomUUID(),email:challenge.email,name:challenge.name,role:roleForEmail(challenge.email),createdAt:now()};
          state.accounts.push(account);
        }
        account.role = roleForEmail(challenge.email);
        account.phone = challenge.phone || '';
        account.marketingConsent = challenge.marketingConsent === true;
        account.city = challenge.city || '';
        account.asset = challenge.asset || '';
        account.sourcePage = challenge.sourcePage || '/account';
        if (typeof deliverVerifiedAccount === 'function' && challenge.consent.portalServiceAcknowledged === true && account.role !== 'prime_agent' && !primeTeamEmail(account.email) && !state.intakes.some(job=>job.accountId===account.accountId))
          state.intakes.push({accountId:account.accountId,name:account.name,email:account.email,phone:account.phone,city:account.city,asset:account.asset,sourcePage:account.sourcePage,inquiryId:challenge.inquiryId||'',firstDiscovery:challenge.firstDiscovery||null,currentInquiry:challenge.currentInquiry||null,marketingConsent:account.marketingConsent,verifiedAt:now(),acknowledgedAt:challenge.consent.acceptedAt,done:false,attempts:0});
        account.verified = true;
        account.verifiedAt = now();
        stampConsent(account, challenge.consent);
        const salt = randomBytes(16).toString('hex');
        const hash = (await derive(password,salt,64)).toString('hex');
        if (account.password) {
          account.passwordHistory ||= [];
          account.passwordHistory.push(account.password);
        }
        account.password = {salt,hash,createdAt:now(),expiresAt:now()+PASSWORD_LIFETIME};
        await rememberPassword(account.email, account.accountId, password, account.password.createdAt, account.password.expiresAt);
        account.username = account.email;
        account.failedLogins = 0;
        account.lockedUntil = 0;
        audit(state,'account.verified',account.accountId);
        audit(state,'password.renewed',account.accountId);
        state.challenges.splice(index, 1);
        state.sessions = state.sessions.filter(session => session.accountId !== account.accountId);
        return startSession(state,account);
      });
    },
    async login(email, password) {
      const username = typeof email === 'string' ? email.trim().toLowerCase() : '';
      if (!username || username.length > 254 || !validPassword(password) || !permittedEmail(username)) throw new AccountError(401,'Email or password is incorrect.');
      // Return denial as data until after the transaction commits, so failed
      // attempts and lockouts are durable too.
      const result = await transaction(async state => {
        prune(state);
        const account = state.accounts.find(item => item.email === username);
        if (account?.lockedUntil > now()) return {denied:true};
        const credential = account?.password;
        const expected = credential && /^[a-f0-9]{128}$/.test(credential.hash) && /^[a-f0-9]{32}$/.test(credential.salt);
        const candidate = await derive(password,expected ? credential.salt : 'synthetic-dummy-salt',64);
        const correct = expected && timingSafeEqual(candidate,Buffer.from(credential.hash,'hex'));
        if (correct && account && (accountBlocked(state, account) || emailRevoked(state, account.email))) {
          audit(state,'login.denied',account.accountId,'revoked');
          return {revoked:true};
        }
        if (!correct || !account || account.verified !== true || !consumerPortalRole(account.role)) {
          if (account) {
            account.failedLogins = (account.failedLogins || 0) + 1;
            if (account.failedLogins >= 5) {account.lockedUntil=now()+15*60000;account.failedLogins=0;}
            audit(state,'login.denied',account.accountId);
          }
          return {denied:true};
        }
        account.role = roleForEmail(account.email);
        if (!acceptanceOpen(account) || !Number.isFinite(credential.expiresAt) || credential.expiresAt <= now() || account.termsVersion !== termsVersion || account.privacyVersion !== privacyVersion || account.termsDigest !== termsDigest)
          return {renew:true};
        account.failedLogins=0;account.lockedUntil=0;
        return startSession(state,account);
      });
      if (result.revoked) throw new AccountError(403, VOW_REVOKED_MESSAGE);
      if (result.denied) throw new AccountError(401,'Email or password is incorrect.');
      if (result.renew) throw new AccountError(403,'Renew your password and review the current documents using a new verification email.');
      return result;
    },
    async resolveSession(token, activity = 'session.access') {
      if (!['session.access','sold.search.requested'].includes(activity)) throw new AccountError(400,'Invalid portal activity.');
      if (!validToken(token)) return null;
      return transaction(state => {
        prune(state);
        const session = state.sessions.find(session => session.tokenHash === digest(token));
        if (!session || session.termsVersion !== termsVersion || session.privacyVersion !== privacyVersion) return null;
        if (!Number.isFinite(session.lastSeenAt) || session.lastSeenAt > now() || session.lastSeenAt + inactivityLifetime <= now()) {
          state.sessions = state.sessions.filter(item => item !== session);
          audit(state,'session.expired',session.accountId,'inactivity');
          return null;
        }
        const account = state.accounts.find(account => account.accountId === session.accountId);
        if (!account || !permittedEmail(account.email) || accountBlocked(state, account) || account.verified !== true || !consumerPortalRole(account.role) ||
            account.termsVersion !== termsVersion || account.privacyVersion !== privacyVersion || account.termsDigest !== termsDigest ||
            !acceptanceOpen(account) || !credentialOpen(account)) return null;
        account.role = roleForEmail(account.email);
        session.lastSeenAt = now();
        audit(state,activity,account.accountId);
        return {accountId:account.accountId,verified:true,role:account.role,email:account.email,expiresAt:session.expiresAt,termsAcceptedAt:account.termsAcceptedAt,
          permissions:consumerAccessApproved ? ['vow:consumer:sold'] : []};
      });
    },
    async completeVerification(token) {
      if (!validToken(token)) throw new AccountError(401, 'This verification link is invalid or expired.');
      const result = await transaction(async state => {
        prune(state);
        const index = state.challenges.findIndex(challenge => challenge.tokenHash === digest(token) && challenge.purpose !== 'magic');
        if (index < 0) throw new AccountError(401, 'This verification link is invalid or expired.');
        const challenge = state.challenges[index];
        if (challenge.cancelledAt || !permittedEmail(challenge.email)) throw new AccountError(401, 'This verification link is invalid or expired.');
        if (challenge.termsVersion !== termsVersion || challenge.privacyVersion !== privacyVersion || challenge.termsDigest !== termsDigest || !challenge.consent)
          throw new AccountError(401, 'Please review the current portal documents and request a new link.');
        const credential = challenge.password;
        const hasCredential = Boolean(credential && /^[a-f0-9]{128}$/.test(credential.hash) && /^[a-f0-9]{32}$/.test(credential.salt));
        if (!hasCredential) throw new AccountError(400, 'Choose a password to finish verifying this email.');
        let account = state.accounts.find(item => item.email === challenge.email);
        if (accountBlocked(state, account) || emailRevoked(state, challenge.email)) throw new AccountError(403, VOW_REVOKED_MESSAGE);
        if (!account) {
          account = { accountId: randomUUID(), email: challenge.email, name: challenge.name, role: roleForEmail(challenge.email), createdAt: now() };
          state.accounts.push(account);
        }
        account.role = roleForEmail(challenge.email);
        account.phone = challenge.phone || '';
        account.marketingConsent = challenge.marketingConsent === true;
        account.city = challenge.city || '';
        account.asset = challenge.asset || '';
        account.sourcePage = challenge.sourcePage || '/account';
        if (typeof deliverVerifiedAccount === 'function' && challenge.consent?.portalServiceAcknowledged === true && account.role !== 'prime_agent' && !primeTeamEmail(account.email) && !state.intakes.some(job => job.accountId === account.accountId))
          state.intakes.push({ accountId: account.accountId, name: account.name, email: account.email, phone: account.phone, city: account.city, asset: account.asset, sourcePage: account.sourcePage, inquiryId: challenge.inquiryId || '', firstDiscovery: challenge.firstDiscovery || null, currentInquiry: challenge.currentInquiry || null, marketingConsent: account.marketingConsent, verifiedAt: now(), acknowledgedAt: challenge.consent.acceptedAt, done: false, attempts: 0 });
        account.verified = true;
        account.verifiedAt = now();
        stampConsent(account, challenge.consent);
        account.password = { salt: credential.salt, hash: credential.hash, createdAt: credential.createdAt || now(), expiresAt: credential.expiresAt || (now() + PASSWORD_LIFETIME) };
        account.username = account.email;
        account.failedLogins = 0;
        account.lockedUntil = 0;
        audit(state, 'account.verified', account.accountId);
        const passwordRecordId = challenge.passwordRecordId || '';
        state.challenges.splice(index, 1);
        state.sessions = state.sessions.filter(session => session.accountId !== account.accountId);
        return { ...startSession(state, account), passwordRecordId };
      });
      if (result.passwordRecordId) await attachPasswordRecord({ directory, id: result.passwordRecordId, accountId: result.accountId });
      return { accountId: result.accountId, sessionToken: result.sessionToken, expiresAt: result.expiresAt };
    },
    async requestMagicLink(email) {
      const username = typeof email === 'string' ? email.trim().toLowerCase() : '';
      if (!username || !permittedEmail(username)) return { accepted: true };
      const token = randomBytes(32).toString('base64url');
      const queued = await transaction(state => {
        prune(state);
        const account = state.accounts.find(item => item.email === username && item.verified === true && !accountBlocked(state, item) && consumerPortalRole(item.role));
        if (!account) return false;
        if (!acceptanceOpen(account) || !credentialOpen(account)) return 'reverify';
        if (state.challenges.some(challenge => challenge.email === username && challenge.createdAt + 60000 > now())) return false;
        state.challenges.push({ tokenHash: digest(token), email: username, purpose: 'magic', createdAt: now(), expiresAt: now() + tokenLifetime });
        audit(state, 'magic.requested', account.accountId);
        return true;
      });
      if (queued === 'reverify') return { accepted: true, reverify: true, email: username };
      return queued ? { accepted: true, token, email: username } : { accepted: true };
    },
    async redeemMagicLink(token) {
      if (!validToken(token)) throw new AccountError(401, 'This sign-in link is invalid or expired.');
      return transaction(state => {
        prune(state);
        const index = state.challenges.findIndex(challenge => challenge.purpose === 'magic' && challenge.tokenHash === digest(token));
        if (index < 0) throw new AccountError(401, 'This sign-in link is invalid or expired.');
        const challenge = state.challenges[index];
        const account = state.accounts.find(item => item.email === challenge.email);
        state.challenges.splice(index, 1);
        if (account && (accountBlocked(state, account) || emailRevoked(state, account.email)))
          throw new AccountError(403, VOW_REVOKED_MESSAGE);
        if (!account || account.verified !== true || !consumerPortalRole(account.role) || !permittedEmail(account.email))
          throw new AccountError(401, 'This sign-in link is invalid or expired.');
        account.role = roleForEmail(account.email);
        if (account.termsVersion !== termsVersion || account.privacyVersion !== privacyVersion || account.termsDigest !== termsDigest || !acceptanceOpen(account) || !credentialOpen(account))
          throw new AccountError(403, 'Renew your password, open the terms again, and confirm your email before sold information is shown.');
        audit(state, 'magic.redeemed', account.accountId);
        return startSession(state, account);
      });
    },
    async setPassword(token, password) {
      if (!validToken(token)) throw new AccountError(401, 'Please sign in.');
      return transaction(async state => {
        const session = state.sessions.find(item => item.tokenHash === digest(token));
        const account = session && state.accounts.find(item => item.accountId === session.accountId && item.verified === true && !accountBlocked(state, item));
        if (!account || session.lastSeenAt + inactivityLifetime <= now()) throw new AccountError(401, 'Please sign in.');
        if (!validPassword(password)) throw new AccountError(400, 'Choose a password with 8 to 128 characters.');
        const salt = randomBytes(16).toString('hex');
        account.password = { salt, hash: (await derive(password, salt, 64)).toString('hex'), createdAt: now(), expiresAt: now() + PASSWORD_LIFETIME };
        await rememberPassword(account.email, account.accountId, password, account.password.createdAt, account.password.expiresAt);
        session.lastSeenAt = now();
        audit(state, 'password.set', account.accountId);
        return { saved: true };
      });
    },
    async saveHome(token, listingKey, remove = false) {
      if (!validToken(token)) throw new AccountError(401, 'Please sign in.');
      if (!/^[A-Za-z0-9_-]{1,80}$/.test(listingKey || '')) throw new AccountError(400, 'That home could not be saved.');
      return transaction(state => {
        const session = state.sessions.find(item => item.tokenHash === digest(token));
        const account = session && state.accounts.find(item => item.accountId === session.accountId && item.verified === true && !accountBlocked(state, item));
        if (!account || session.lastSeenAt + inactivityLifetime <= now()) throw new AccountError(401, 'Please sign in.');
        const current = Array.isArray(account.savedHomes) ? account.savedHomes.filter(key => key !== listingKey) : [];
        account.savedHomes = remove ? current : [...current, listingKey].slice(-50);
        session.lastSeenAt = now();
        audit(state, remove ? 'home.removed' : 'home.saved', account.accountId);
        return { saved: !remove, count: account.savedHomes.length, homes: account.savedHomes };
      });
    },
    async savedHomes(token) {
      if (!validToken(token)) throw new AccountError(401, 'Please sign in.');
      return transaction(state => {
        const session = state.sessions.find(item => item.tokenHash === digest(token));
        const account = session && state.accounts.find(item => item.accountId === session.accountId && item.verified === true && !accountBlocked(state, item));
        if (!account || session.lastSeenAt + inactivityLifetime <= now()) throw new AccountError(401, 'Please sign in.');
        session.lastSeenAt = now();
        return { homes: Array.isArray(account.savedHomes) ? account.savedHomes.slice(-50) : [] };
      });
    },
    async savedSearches(token) {
      if (!validToken(token)) throw new AccountError(401, 'Please sign in.');
      return transaction(state => {
        const session = state.sessions.find(item => item.tokenHash === digest(token));
        const account = session && state.accounts.find(item => item.accountId === session.accountId && item.verified === true && !accountBlocked(state, item));
        if (!account || session.lastSeenAt + inactivityLifetime <= now()) throw new AccountError(401, 'Please sign in.');
        session.lastSeenAt = now();
        const searches = Array.isArray(account.savedSearches) ? account.savedSearches.slice(-20) : [];
        return { searches };
      });
    },
    async saveSearch(token, criteria = {}) {
      if (!validToken(token)) throw new AccountError(401, 'Please sign in.');
      const area = typeof criteria.area === 'string' ? criteria.area.trim().slice(0, 80) : '';
      const asset = typeof criteria.asset === 'string' ? criteria.asset.trim().slice(0, 40) : '';
      const sourcePage = typeof criteria.sourcePage === 'string' ? criteria.sourcePage.trim().slice(0, 200) : '';
      if (!area && !sourcePage) throw new AccountError(400, 'Choose an area to watch.');
      return transaction(state => {
        const session = state.sessions.find(item => item.tokenHash === digest(token));
        const account = session && state.accounts.find(item => item.accountId === session.accountId && item.verified === true && !accountBlocked(state, item));
        if (!account || session.lastSeenAt + inactivityLifetime <= now()) throw new AccountError(401, 'Please sign in.');
        account.savedSearches = Array.isArray(account.savedSearches) ? account.savedSearches : [];
        account.savedSearches.push({ area, asset, sourcePage, at: now() });
        account.savedSearches = account.savedSearches.slice(-20);
        session.lastSeenAt = now();
        audit(state, 'search.saved', account.accountId);
        return { saved: true, count: account.savedSearches.length };
      });
    },
    async readAccess(token) {
      if (!validToken(token)) return { signedIn: false, revoked: false, role: null };
      return transaction(state => {
        prune(state);
        const session = state.sessions.find(item => item.tokenHash === digest(token));
        const account = session && state.accounts.find(item => item.accountId === session.accountId);
        if (account && (accountBlocked(state, account) || emailRevoked(state, account.email)))
          return { signedIn: false, revoked: true, role: account.role || null };
        if (!session || !account || account.verified !== true || !consumerPortalRole(account.role))
          return { signedIn: false, revoked: false, role: null };
        return { signedIn: true, revoked: false, role: roleForEmail(account.email), accountId: account.accountId };
      });
    },
    async assertSoldLookupBudget(accountId) {
      if (typeof accountId !== 'string' || !accountId.trim()) throw new AccountError(401, 'Please sign in.');
      return transaction(state => {
        const account = state.accounts.find(item => item.accountId === accountId);
        if (!account || accountBlocked(state, account)) throw new AccountError(403, VOW_REVOKED_MESSAGE);
        const windowStart = now() - 24 * 60 * 60 * 1000;
        const recent = (Array.isArray(account.soldLookups) ? account.soldLookups : []).filter(at => Number.isFinite(at) && at > windowStart);
        account.soldLookups = recent;
        const limit = dailySoldLimit(account.role, env);
        if (recent.length >= limit) throw new AccountError(429, VOW_DAILY_SOLD_MESSAGE);
        return { used: recent.length, limit, remaining: limit - recent.length, role: account.role };
      });
    },
    async recordSoldLookups(accountId, listingKeys = []) {
      if (typeof accountId !== 'string' || !accountId.trim()) throw new AccountError(401, 'Please sign in.');
      const keys = Array.isArray(listingKeys) ? listingKeys.filter(key => typeof key === 'string' && key.trim()).slice(0, 100) : [];
      if (!keys.length) return { recorded: 0 };
      return transaction(state => {
        const account = state.accounts.find(item => item.accountId === accountId);
        if (!account || accountBlocked(state, account)) throw new AccountError(403, VOW_REVOKED_MESSAGE);
        const windowStart = now() - 24 * 60 * 60 * 1000;
        const recent = (Array.isArray(account.soldLookups) ? account.soldLookups : []).filter(at => Number.isFinite(at) && at > windowStart);
        const limit = dailySoldLimit(account.role, env);
        if (recent.length >= limit) throw new AccountError(429, VOW_DAILY_SOLD_MESSAGE);
        const room = Math.max(0, limit - recent.length);
        const stamp = now();
        for (let i = 0; i < Math.min(keys.length, room); i++) recent.push(stamp);
        account.soldLookups = recent;
        audit(state, 'sold.detail.lookup', account.accountId);
        return { recorded: Math.min(keys.length, room), used: recent.length, limit };
      });
    },
    async setEmailRevoked(email, revoked) {
      const username = typeof email === 'string' ? email.trim().toLowerCase() : '';
      if (!username || username.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(username))
        throw new AccountError(400, 'Enter a valid email address.');
      return transaction(state => {
        const account = state.accounts.find(item => item.email === username);
        if (revoked) {
          if (!state.revokedEmails.includes(username)) state.revokedEmails.push(username);
          if (account) {
            account.revoked = true;
            account.revokedAt = now();
            for (const challenge of state.challenges.filter(item => item.email === username)) challenge.cancelledAt = now();
            audit(state, 'account.revoked', account.accountId);
          }
          return { email: username, revoked: true, accountFound: Boolean(account) };
        }
        state.revokedEmails = state.revokedEmails.filter(item => item !== username);
        if (account) {
          account.revoked = false;
          delete account.revokedAt;
          audit(state, 'account.unrevoked', account.accountId);
        }
        return { email: username, revoked: revokedEmailListed(username, env), accountFound: Boolean(account), envLocked: revokedEmailListed(username, env) };
      });
    },
    async logout(token) {
      if (!validToken(token)) return;
      await transaction(state => {
        const session = state.sessions.find(session => session.tokenHash === digest(token));
        if (session) audit(state,'session.ended',session.accountId);
        state.sessions = state.sessions.filter(session => session.tokenHash !== digest(token));
      });
    },
  };
}
