// Read-only operator diagnostic. Run in the runtime checkout with its existing
// environment, including via: node --input-type=module < this-file.mjs
// Never imports application initializers, opens account/outbox files, sends,
// changes configuration, or proves that an approval flag has valid authority.
import path from 'node:path';
import {readFileSync, statSync} from 'node:fs';
import {createHash} from 'node:crypto';

export function consumerReadiness(env = process.env, checkout = process.cwd()) {
  const yes = name => env[name] === '1';
  const safe = operation => { try { return Boolean(operation()); } catch { return false; } };
  const resolve = value => path.resolve(checkout, value || '');
  const outside = directory => directory !== checkout && !directory.startsWith(checkout + path.sep);
  const accounts = resolve(env.PORTAL_DIRECTORY);
  const outbox = resolve(env.PORTAL_LEAD_DIRECTORY);
  const general = resolve(env.LEAD_DIRECTORY || 'data/leads');
  const privateTrial = !yes('PRIME_PUBLIC');
  let origin;
  try { origin = new URL(env.PORTAL_BASE_URL).origin; } catch { /* boolean below */ }
  const sameOriginDocument = value => safe(() => {
    const url = new URL(value, origin);
    return Boolean(value) && url.origin === origin && !url.hash && !url.username && !url.password;
  });
  // Read only the configured notice files, never directory contents or accounts.
  // Bound bytes before reading so a misconfigured large file cannot be dumped.
  const documentMatches = (file, expected) => safe(() => {
    if (!path.isAbsolute(file || '') || !/^[a-f0-9]{64}$/.test(expected || '')) return false;
    const stat = statSync(file);
    if (!stat.isFile() || stat.size > 256000) return false;
    const text = readFileSync(file, 'utf8');
    return Boolean(text.trim()) && text.length <= 64000 && createHash('sha256').update(text).digest('hex') === expected;
  });
  const participants = String(env.PORTAL_TRIAL_EMAILS || '').split(',').map(s => s.trim()).filter(Boolean);
  const allowedParticipants = participants.length > 0 && participants.length <= 20 && participants.every(e => e.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e));
  const port = Number(env.SMTP_PORT || 587);
  const checks = {
    privateTrial,
    portalEnabledFlag: yes('PRIME_PORTAL_ENABLED'),
    baseUrlParses: Boolean(origin),
    privatePrototypeOriginMatches: origin === 'https://prototype.primebrokerage.ca',
    privateTrialApprovalFlag: yes('PORTAL_PRIVATE_TRIAL_APPROVED'),
    publicRegistrationApprovalFlag: yes('PORTAL_PUBLIC_REGISTRATION_APPROVED'),
    publicOriginApprovalFlag: yes('PORTAL_PUBLIC_ORIGIN_APPROVED'),
    exactProductionOriginAllowed: safe(() => /^https:\/\/(?:www\.)?primebrokerage\.ca\/?$/.test(env.PORTAL_BASE_URL || '') && new URL(env.PORTAL_BASE_URL).origin === origin),
    generalInquiryTestMode: yes('PRIME_TEST_MODE'),
    accountServiceLiveApprovalFlag: yes('PORTAL_ACCOUNT_SERVICE_LIVE_APPROVED'),
    accountServiceNoticeApprovalFlag: yes('PORTAL_ACCOUNT_SERVICE_NOTICE_APPROVED'),
    consumerDisplayApprovalFlag: yes('VOW_CONSUMER_DISPLAY_APPROVED'),
    soldSourceConfigurationPresentAndAllowed: safe(() => {
      const u = new URL(env.TREB_VOW_BASE_URL || 'https://query.ampre.ca/odata');
      return u.protocol === 'https:' && u.hostname === 'query.ampre.ca' && u.pathname.replace(/\/$/, '') === '/odata' && !u.username && !u.password && !u.search && !u.hash && Boolean(env.TREB_VOW_TOKEN);
    }),
    privateParticipantAllowlistValid: allowedParticipants,
    accountDirectoryConfiguredOutsideCheckout: Boolean(env.PORTAL_DIRECTORY) && outside(accounts),
    privateOutboxAbsoluteOutsideCheckout: path.isAbsolute(env.PORTAL_LEAD_DIRECTORY || '') && outside(outbox),
    privateOutboxSeparateFromAccountsAndGeneral: outbox !== accounts && outbox !== general,
    smtpConfigurationPresent: Boolean(env.SMTP_HOST && env.SMTP_USER && env.SMTP_PASS),
    smtpPortValid: Number.isInteger(port) && port > 0 && port <= 65535,
    mailFromValid: /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(env.MAIL_FROM || '') && (env.MAIL_FROM || '').length <= 254,
    crmConfigurationPresent: Boolean(env.FUB_API_KEY),
    documentVersionsPresent: Boolean(env.PORTAL_TERMS_VERSION && env.PORTAL_PRIVACY_VERSION),
    termsUrlSameOrigin: sameOriginDocument(env.PORTAL_TERMS_URL),
    privacyUrlSameOrigin: sameOriginDocument(env.PORTAL_PRIVACY_URL),
    privacyServedPathExact: safe(() => { const u = new URL(env.PORTAL_PRIVACY_URL, origin); return u.pathname === '/api/portal/privacy' && !u.search; }),
    termsFileHashMatches: documentMatches(env.PORTAL_TERMS_FILE, env.PORTAL_TERMS_SHA256),
    privacyFileHashMatches: documentMatches(env.PORTAL_PRIVACY_FILE, env.PORTAL_PRIVACY_SHA256),
  };
  const shared = ['portalEnabledFlag','baseUrlParses','accountServiceNoticeApprovalFlag','accountDirectoryConfiguredOutsideCheckout','smtpConfigurationPresent','smtpPortValid','mailFromValid','crmConfigurationPresent','documentVersionsPresent','termsUrlSameOrigin','privacyUrlSameOrigin','privacyServedPathExact','termsFileHashMatches','privacyFileHashMatches'];
  const phase = privateTrial ? ['privateTrialApprovalFlag','generalInquiryTestMode','accountServiceLiveApprovalFlag','privateParticipantAllowlistValid','privateOutboxAbsoluteOutsideCheckout','privateOutboxSeparateFromAccountsAndGeneral'] : ['publicRegistrationApprovalFlag','publicOriginApprovalFlag','exactProductionOriginAllowed'];
  checks.configurationPrerequisitesPass = [...shared, ...phase].every(key => checks[key]) && (privateTrial || !checks.generalInquiryTestMode);
  checks.soldDisplayConfigurationPrerequisitesPass = checks.configurationPrerequisitesPass && checks.consumerDisplayApprovalFlag && checks.soldSourceConfigurationPresentAndAllowed;
  // Explicit limits prevent a boolean configuration result being mistaken for
  // permissions, delivery, persistent-store health, or a genuine client journey.
  checks.approvalAuthorityVerified = false;
  checks.liveDeliveryVerifiedByThisDiagnostic = false;
  checks.accountRecordsRead = false;
  checks.networkRequestsMade = false;
  checks.configurationChanged = false;
  return checks;
}

console.log(JSON.stringify(consumerReadiness()));
