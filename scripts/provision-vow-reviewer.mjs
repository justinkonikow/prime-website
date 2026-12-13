import { appendVowAudit, auditDirectory } from '../lib/vow-audit.mjs';
import { reviewerCredentials } from '../lib/vow-policy.mjs';

const directory = auditDirectory();
if (!directory) {
  console.error('Set VOW_AUDIT_DIRECTORY to a directory outside the repo.');
  process.exit(1);
}
let reviewer;
try { reviewer = reviewerCredentials(process.env); }
catch (error) {
  console.error(error.message);
  process.exit(1);
}
if (!reviewer) {
  console.error('Set PROPTX_REVIEWER_EMAIL and PROPTX_REVIEWER_PASSWORD in the environment. Do not put them in the repo.');
  process.exit(1);
}
await appendVowAudit({
  directory,
  action: 'vow.reviewer.provisioned',
  actor: reviewer.email,
  role: 'reviewer',
});
console.log('PropTx reviewer access is configured for ' + reviewer.email + '. The password was not printed.');
