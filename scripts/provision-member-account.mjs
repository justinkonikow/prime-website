import { provisionRosterMember } from '../lib/roster-members.mjs';

const email = process.env.MEMBER_ACCOUNT_EMAIL || '';
const password = process.env.MEMBER_ACCOUNT_PASSWORD || '';
if (!process.env.MEMBER_DIRECTORY || !email || !password) {
  console.error('Set MEMBER_DIRECTORY, MEMBER_ACCOUNT_EMAIL and MEMBER_ACCOUNT_PASSWORD in the environment. Do not put the password in the repository or on the command line.');
  process.exit(1);
}
try {
  const result = await provisionRosterMember({ email, password, env: process.env });
  console.log('Provisioned member account for ' + result.email + '. The password was not printed.');
} catch (error) {
  console.error(error.message || 'Member account could not be provisioned.');
  process.exit(1);
}
