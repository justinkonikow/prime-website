import path from 'node:path';
import { createMemberAccounts } from './member-accounts.mjs';
import { agentByEmail, AGENTS } from './roster.mjs';
import { VowError } from './vow-client.mjs';
import { passwordMeetsVowPolicy } from './vow-policy.mjs';

export const ROSTER_MEMBER_ACK = 'vow-phase1-member';
const YEAR = 366 * 24 * 60 * 60 * 1000;

export function rosterAccountId(agent) {
  return 'roster:' + agent.id;
}

export function assertMemberDirectory(directory) {
  if (!path.isAbsolute(directory || ''))
    throw new VowError(503, 'Member sign-in is not configured on this server.');
  const resolved = path.resolve(directory);
  const root = path.resolve(process.cwd());
  if (resolved === root || resolved.startsWith(root + path.sep))
    throw new VowError(503, 'Member sign-in is not configured on this server.');
  return resolved;
}

function principal(id, now) {
  const agent = AGENTS.find(item => rosterAccountId(item) === id);
  if (!agent) return null;
  const clock = now();
  return {
    accountId: rosterAccountId(agent),
    email: agent.email,
    activeMember: true,
    brokerageAuthorized: true,
    entitlementReference: 'prime-roster',
    reviewedAt: 1,
    expiresAt: clock + YEAR,
  };
}

export function createRosterMemberAccounts(env = process.env, { sendInvitation, now = () => Date.now() } = {}) {
  const directory = assertMemberDirectory(env.MEMBER_DIRECTORY);
  return createMemberAccounts({
    directory,
    now,
    acknowledgementVersion: ROSTER_MEMBER_ACK,
    sendInvitation: sendInvitation || (async () => {
      throw Object.assign(Error('Member invitations are operator-only.'), { status: 403 });
    }),
    resolvePrincipal: async id => principal(id, now),
    listServiceCases: async id => [{
      accountId: id,
      caseId: 'residential',
      purpose: 'residential-consumer-service',
      lawfulConsumerRelationship: true,
      cities: ['London'],
      expiresAt: now() + YEAR,
    }],
  });
}

export function openRosterMemberAccounts(env = process.env, now = () => Date.now()) {
  if (!env.MEMBER_DIRECTORY) return null;
  return createRosterMemberAccounts(env, { now });
}

export async function provisionRosterMember({ email, password, env = process.env, now = () => Date.now() } = {}) {
  const agent = agentByEmail(email);
  if (!agent) throw new VowError(400, 'That email is not on the PRIME roster.');
  if (typeof password !== 'string' || !passwordMeetsVowPolicy(password, agent.email))
    throw new VowError(400, 'The member password does not meet the VOW password policy.');
  let invitation = '';
  const accounts = createRosterMemberAccounts(env, {
    now,
    sendInvitation: async message => { invitation = message.token; },
  });
  await accounts.invite(rosterAccountId(agent));
  if (!invitation) throw new VowError(503, 'Member account could not be provisioned.');
  await accounts.redeem(invitation, password, ROSTER_MEMBER_ACK);
  return { email: agent.email, provisioned: true };
}
