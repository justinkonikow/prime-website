import { createPortalIntake } from './portal-intake.mjs';
import { deliveryConfiguration } from './leads.mjs';
import { createMailTransport } from './mail-transport.mjs';
import path from 'node:path';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { createVowAccounts } from './vow-accounts.mjs';
import { createVowClient } from './vow-client.mjs';
import { productionPortalOrigin } from './portal-release.mjs';

const COOKIE = 'prime_portal_session';
export function portalCookie(req) {
  const values = String(req.headers.cookie || '').split(';').map(p => p.trim()).filter(p => p.startsWith(COOKIE + '='));
  return values.length === 1 ? values[0].slice(COOKIE.length + 1) : null;
}
async function readJson(req) {
  let body = '';
  for await (const chunk of req) {
    body += chunk;
    if (Buffer.byteLength(body) > 8000) throw Object.assign(Error('Portal request is too large.'), {status:413});
  }
  try {
    const value = JSON.parse(body);
    if (!value || typeof value !== 'object' || Array.isArray(value)) throw Error();
    return value;
  } catch { throw Object.assign(Error('Invalid portal request.'), {status:400}); }
}
export function createPortalHandler({ enabled = false, accounts, soldClient, origin, documents, termsText, privacyText, now = Date.now }) {
  const secure = origin?.startsWith('https:') === true;
  const cookie = (token, age) => COOKIE + '=' + token + '; Path=/; HttpOnly; SameSite=Lax; Max-Age=' + age + (secure ? '; Secure' : '');
  const handler = async (req, res, url) => {
    if (!url.pathname.startsWith('/api/portal/')) return false;
    const send = (status, body) => {
      res.writeHead(status, {'Content-Type':'application/json','Cache-Control':'no-store','X-Robots-Tag':'noindex, nofollow'});
      res.end(JSON.stringify(body));
      return true;
    };
    try {
      const supported = ['/api/portal/status','/api/portal/privacy','/api/portal/terms','/api/portal/register','/api/portal/verify','/api/portal/login','/api/portal/logout','/api/portal/sold'];
      if (!supported.includes(url.pathname)) return send(404,{error:'Portal route not found.'});
      const method = ['/api/portal/status','/api/portal/privacy','/api/portal/sold'].includes(url.pathname) ? 'GET' : 'POST';
      if (req.method !== method) return send(405,{error:'Method not allowed.'});
      if (url.pathname === '/api/portal/status') {
        const session = enabled && accounts ? await accounts.resolveSession(portalCookie(req)) : null;
        return send(200,{enabled:!!(enabled && accounts),signedIn:!!session,role:session?.role || null,soldAccess:session?.permissions?.includes('vow:consumer:sold') === true,...(enabled && documents ? {documents} : {})});
      }
      if (!enabled || !accounts) return send(503,{error:'The new portal is not available yet. Contact PRIME for help.'});
      if (url.pathname === '/api/portal/privacy') {
        if (typeof privacyText !== 'string' || !privacyText.trim() || privacyText.length > 64000) return send(503,{error:'Portal privacy notice is unavailable.'});
        res.writeHead(200,{'Content-Type':'text/plain; charset=utf-8','Cache-Control':'no-store','X-Robots-Tag':'noindex, nofollow','X-Content-Type-Options':'nosniff'});
        res.end(privacyText);return true;
      }
      // The origin is fixed by server configuration, never inferred from Host
      // or forwarded headers. Verification is POST so mail previews cannot redeem.
      if (method === 'POST' && req.headers.origin !== origin) return send(403,{error:'Open the portal on its configured website and retry.'});
      if (url.pathname === '/api/portal/terms') {
        if (typeof termsText !== 'string' || !termsText.trim() || termsText.length > 64000) return send(503,{error:'Portal terms are unavailable.'});
        return send(200,{text:termsText,...await accounts.recordTermsView(termsText)});
      }
      if (url.pathname === '/api/portal/register') return send(202,await accounts.requestVerification(await readJson(req)));
      if (url.pathname === '/api/portal/verify') {
        const input = await readJson(req);
        const result = await accounts.verify(input.token,input.password);
        void accounts.deliverVerifiedIntakes?.().catch(()=>{});
        res.setHeader('Set-Cookie',cookie(result.sessionToken,Math.max(0,Math.floor((result.expiresAt-now())/1000))));
        return send(200,{verified:true});
      }
      if (url.pathname === '/api/portal/login') {
        const input = await readJson(req);
        const result = await accounts.login(input.email,input.password);
        res.setHeader('Set-Cookie',cookie(result.sessionToken,Math.max(0,Math.floor((result.expiresAt-now())/1000))));
        return send(200,{signedIn:true});
      }
      if (url.pathname === '/api/portal/logout') {
        await accounts.logout(portalCookie(req));
        res.setHeader('Set-Cookie',cookie('',0));
        return send(200,{signedOut:true});
      }
      if (!soldClient) return send(503,{error:'Sold search is awaiting portal approval.'});
      const session = accounts && typeof accounts.resolveSession === 'function' ? await accounts.resolveSession(portalCookie(req),'sold.search.requested') : null;
      if (session && typeof accounts.assertSoldLookupBudget === 'function') await accounts.assertSoldLookupBudget(session.accountId);
      const sold = await soldClient.searchSold(req,{city:url.searchParams.get('city'),page:url.searchParams.get('page') ?? undefined,limit:url.searchParams.get('limit') ?? undefined,soldFrom:url.searchParams.get('soldFrom'),soldTo:url.searchParams.get('soldTo'),propertyType:url.searchParams.get('propertyType'),...Object.fromEntries(['minSoldPrice','maxSoldPrice','minBeds','maxBeds'].map(key=>[key,url.searchParams.get(key)]))});
      if (session && typeof accounts.recordSoldLookups === 'function') {
        const keys = (Array.isArray(sold.listings) ? sold.listings : []).filter(Boolean).map(row => row.id).filter(Boolean);
        await accounts.recordSoldLookups(session.accountId, keys);
      }
      return send(200,sold);
    } catch (error) {
      const status = [400,401,403,413,429].includes(error.status) ? error.status : [502,503].includes(error.status) ? error.status : 503;
      return send(status,{error:status === 503 ? 'Portal service is unavailable. Please retry or contact PRIME.' : error.status ? error.message : 'Portal request failed.'});
    }
  };
  handler.recoverVerifiedIntakes = () => enabled && accounts?.deliverVerifiedIntakes ? accounts.deliverVerifiedIntakes() : Promise.resolve();
  return handler;
}

export function createVerificationSender({ env = process.env, origin, transport }) {
  const url = new URL(origin);
  if (url.protocol !== 'https:' || url.username || url.password || url.pathname !== '/' || url.search || url.hash)
    throw Error('An HTTPS portal origin is required for email delivery');
  const sender = env.MAIL_FROM || '';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(sender)) throw Error('A valid portal sender is required');
  const mailer = transport || createMailTransport(env);
  return async ({email,token,termsVersion,privacyVersion}) => {
    const link = new URL('/account',url);
    link.hash = 'verify=' + encodeURIComponent(token);
    await mailer.sendMail({from:sender,to:email,subject:'Verify your PRIME property portal access',
      text:'You requested PRIME portal access and accepted the portal terms'+(termsVersion ? ' (version '+termsVersion+')' : '')+' and acknowledged the privacy notice'+(privacyVersion ? ' (version '+privacyVersion+')' : '')+'. Your portal relationship does not create a representation agreement.\n\nOpen your requested PRIME portal verification link:\n\n'+link.href+'\n\nThe link expires in 30 minutes. Open it to review and confirm verification. If you did not request it, ignore this email. This message does not subscribe you to marketing.\n\nPRIME Real Estate\ninfo@primebrokerage.ca | 519-473-9992'});
  };
}

// Normal candidate startup keeps the new portal disabled. No credentials are
// imported from another project and no new live-account access is granted.
export function configuredPortal(env = process.env) {
  if (env.PRIME_PORTAL_ENABLED !== '1') return createPortalHandler({});
  try {
    const origin = new URL(env.PORTAL_BASE_URL).origin;
    const privateTrial=env.PRIME_PUBLIC!=='1';
    if(!privateTrial&&(env.PORTAL_PUBLIC_REGISTRATION_APPROVED!=='1'||env.PORTAL_PUBLIC_ORIGIN_APPROVED!=='1'||
        productionPortalOrigin(env.PORTAL_BASE_URL)!==origin))throw Error('Separate public registration and destination approval required');
    if(privateTrial&&env.PORTAL_PRIVATE_TRIAL_APPROVED!=='1')throw Error('Private trial approval required');
    const allowedEmails=privateTrial?String(env.PORTAL_TRIAL_EMAILS||'').split(',').map(s=>s.trim()).filter(Boolean):undefined;
    // A limited portal trial must not turn on ordinary public inquiry sends.
    // Only the approved portal intake receives a live, separate outbox config.
    let portalEnv=env;
    if(privateTrial){
      const leadDirectory=path.resolve(env.PORTAL_LEAD_DIRECTORY||'');
      if(env.PRIME_TEST_MODE!=='1'||env.PORTAL_ACCOUNT_SERVICE_LIVE_APPROVED!=='1'||
          !path.isAbsolute(env.PORTAL_LEAD_DIRECTORY||'')||leadDirectory===process.cwd()||leadDirectory.startsWith(process.cwd()+path.sep)||
          leadDirectory===path.resolve(env.PORTAL_DIRECTORY||'')||leadDirectory===path.resolve(env.LEAD_DIRECTORY||'data/leads'))
        throw Error('Private account-service delivery requires isolated approved scope');
      portalEnv={...env,PRIME_TEST_MODE:'0',LEAD_DIRECTORY:leadDirectory};
    }
    const directory = path.resolve(env.PORTAL_DIRECTORY || '');
    const checkout = process.cwd();
    if (!env.PORTAL_DIRECTORY || directory === checkout || directory.startsWith(checkout + path.sep) ||
        !env.SMTP_HOST || !env.SMTP_USER || !env.SMTP_PASS || !env.PORTAL_TERMS_VERSION || !env.PORTAL_PRIVACY_VERSION)
      throw Error('Portal configuration incomplete');
    const delivery=deliveryConfiguration(portalEnv);
    if(env.PORTAL_ACCOUNT_SERVICE_NOTICE_APPROVED!=='1' || !delivery.ready || delivery.testMode)throw Error('Portal service notice and delivery require approval');
    const documents = {termsUrl:env.PORTAL_TERMS_URL,privacyUrl:env.PORTAL_PRIVACY_URL,serviceIntakeRequired:true};
    if (!path.isAbsolute(env.PORTAL_TERMS_FILE || '')) throw Error('Versioned portal terms file required');
    const termsText = readFileSync(env.PORTAL_TERMS_FILE,'utf8');
    const termsDigest = createHash('sha256').update(termsText).digest('hex');
    if (!termsText.trim() || termsText.length > 64000 || termsDigest !== env.PORTAL_TERMS_SHA256) throw Error('Portal terms do not match approved version');
    for (const value of [documents.termsUrl,documents.privacyUrl]) {
      const document = new URL(value, origin);
      if (!value || document.origin !== origin || document.hash || document.username || document.password) throw Error('Portal document URLs incomplete');
    }
    // Serve the exact reviewed portal notice instead of linking to an unrelated
    // or older public policy that merely shares this origin.
    if (!path.isAbsolute(env.PORTAL_PRIVACY_FILE || '')) throw Error('Versioned portal privacy file required');
    const privacyText = readFileSync(env.PORTAL_PRIVACY_FILE,'utf8');
    const privacyDigest = createHash('sha256').update(privacyText).digest('hex');
    const privacyUrl = new URL(documents.privacyUrl,origin);
    if (!privacyText.trim() || privacyText.length > 64000 || privacyDigest !== env.PORTAL_PRIVACY_SHA256 || privacyUrl.pathname !== '/api/portal/privacy' || privacyUrl.search)
      throw Error('Portal privacy notice does not match reviewed bytes and served path');
    documents.privacySha256=privacyDigest;documents.privacyVersion=env.PORTAL_PRIVACY_VERSION;
    const accounts = createVowAccounts({directory,termsVersion:env.PORTAL_TERMS_VERSION,privacyVersion:env.PORTAL_PRIVACY_VERSION,termsDigest,allowedEmails,
      deliverVerifiedAccount:createPortalIntake({env:portalEnv}),consumerAccessApproved:env.VOW_CONSUMER_DISPLAY_APPROVED === '1',sendVerification:createVerificationSender({env:portalEnv,origin})});
    const soldClient = createVowClient({env,enabled:env.VOW_CONSUMER_DISPLAY_APPROVED === '1',resolveSession:req => accounts.resolveSession(portalCookie(req),'sold.search.requested')});
    return createPortalHandler({enabled:true,origin,accounts,soldClient,documents,termsText,privacyText});
  } catch { return createPortalHandler({}); }
}
