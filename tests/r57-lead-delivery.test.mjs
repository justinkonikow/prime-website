import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { acceptLead, notification, resolveCrmMatch, updateCallTime, INBOX } from '../lib/leads.mjs';
import { titleCaseAddress } from '../lib/address-case.mjs';
import { visitorMessage } from '../lib/visitor-mail.mjs';

const env = { FUB_API_KEY: 'synthetic', SMTP_HOST: 'test.invalid', SMTP_USER: 'synthetic', SMTP_PASS: 'synthetic', MAIL_FROM: 'website@primebrokerage.ca' };
const lead = {
  name: 'Synthetic Seller',
  email: 'seller@example.invalid',
  phone: '5195550199',
  consent: true,
  kind: 'walkthrough',
  intent: 'sell',
  timeline: '3-12',
  propertyAddress: '1216 thamnesridge',
  city: 'London',
  message: 'Local QA only',
  inquiry_id: '11111111-1111-4111-8111-111111111111',
};

async function scenario(fn) {
  const directory = await fs.mkdtemp(path.join(os.tmpdir(), 'prime-r57-'));
  const sent = [];
  const notes = [];
  const mail = [];
  const opts = {
    env,
    directory,
    now: 1_000_000,
    pause: async () => {},
    fetcher: async (url, options) => {
      if (String(url).includes('/people?') && String(url).includes('email=')) {
        return Response.json({ people: [{ id: 55, assignedTo: 'Existing Owner', assignedUserId: 9 }] });
      }
      if (String(url).includes('/people?') && String(url).includes('phone=')) {
        return Response.json({ people: [{ id: 71 }, { id: 72 }] });
      }
      if (String(url).includes('/tasks?')) return Response.json({ tasks: [] });
      if (String(url).endsWith('/tasks')) return Response.json({ id: 707 });
      if (String(url).endsWith('/notes')) {
        notes.push(JSON.parse(options.body));
        return Response.json({ id: 909 }, { status: 201 });
      }
      sent.push(JSON.parse(options.body));
      return Response.json({ id: 55, assignedTo: 'Existing Owner', assignedUserId: 9 }, { status: 201 });
    },
    sendMail: async message => {
      mail.push(message);
      const to = String(message.to || '').toLowerCase();
      return { accepted: [to === INBOX ? INBOX : message.to], messageId: message.messageId };
    },
  };
  try {
    await fn({ opts, sent, notes, mail, read: async () => JSON.parse(await fs.readFile(path.join(directory, (await fs.readdir(directory)).find(name => name.endsWith('.json'))), 'utf8')) });
  } finally {
    await fs.rm(directory, { recursive: true });
  }
}

test('unique email match wins over two phone matches and keeps the existing owner', async () => scenario(async ({ opts, sent, read }) => {
  const result = await acceptLead(lead, opts);
  assert.equal(result.status, 200);
  assert.equal(sent.length, 1);
  assert.equal(sent[0].person.id, 55);
  assert.equal(sent[0].person.assignedUserId, undefined);
  assert.equal(sent[0].person.assignedTo, undefined);
  assert.equal((await read()).preservedOwner.assignedTo, 'Existing Owner');
  assert.equal((await read()).preservedOwner.assignedUserId, 9);
  assert.equal((await read()).channels.crm.assignedTo, 'Existing Owner');
}));

test('ambiguous multi-match still delivers a routing-review event instead of dropping the lead', async () => scenario(async ({ opts, sent, mail }) => {
  const result = await acceptLead(lead, {
    ...opts,
    fetcher: async (url, options) => {
      if (String(url).includes('/people?')) return Response.json({ people: [{ id: 4 }, { id: 5 }] });
      return opts.fetcher(url, options);
    },
  });
  assert.equal(result.body.crm_status, 'delivered');
  assert.equal(sent.length, 1);
  assert.equal(sent[0].person.id, undefined);
  assert.ok(sent[0].person.tags.includes('PRIME-Web:Routing-Review'));
  assert.match(sent[0].message, /matched Follow Up Boss contacts 4, 5/);
  assert.equal(mail.some(message => message.to === INBOX), true);
}));

test('call-time update stays on the original inquiry and does not send a second seller email', async () => scenario(async ({ opts, sent, notes, mail, read }) => {
  const first = await acceptLead(lead, opts);
  assert.equal(first.body.inquiry_id, lead.inquiry_id);
  const visitorBefore = mail.filter(message => message.to === lead.email).length;
  assert.equal(visitorBefore, 1);
  const updated = await updateCallTime({
    action: 'update_call_time',
    inquiry_id: lead.inquiry_id,
    preferredTime: 'Monday, March 2, Morning',
    email: lead.email,
    name: lead.name,
    consent: true,
  }, opts);
  assert.equal(updated.status, 200);
  assert.equal(updated.body.updated, true);
  assert.equal(updated.body.visitorEmail, false);
  assert.equal(sent.length, 1);
  assert.equal(notes.length, 1);
  assert.equal(notes[0].personId, 55);
  assert.match(notes[0].body, /Monday, March 2, Morning/);
  assert.equal(mail.filter(message => message.to === lead.email).length, 1);
  assert.equal(mail.filter(message => message.to === INBOX).length, 2);
  assert.match(mail.at(-1).subject, /Call time update/);
  assert.doesNotMatch(mail.at(-1).subject, /Your value range is on its way/);
  assert.equal((await read()).lead.preferredTime, 'Monday, March 2, Morning');
  const form = await fs.readFile('components/ValuationForm.tsx', 'utf8');
  assert.match(form, /action: 'update_call_time'/);
  assert.match(form, /saveCallTime/);
  assert.doesNotMatch(form, /valuation-call:/);
  assert.match(form, /await saveCallTime\(value\)/);
}));

test('transient CRM failures retry during the request and a final failure alerts the team', async () => scenario(async ({ opts, mail }) => {
  let lookups = 0;
  const recovered = await acceptLead({ ...lead, inquiry_id: '22222222-2222-4222-8222-222222222222', email: 'retry@example.invalid' }, {
    ...opts,
    fetcher: async (url, options) => {
      if (String(url).includes('/people?')) {
        lookups += 1;
        if (lookups === 1) return new Response('', { status: 503 });
      }
      return opts.fetcher(url, options);
    },
  });
  assert.equal(recovered.status, 200);
  assert.equal(lookups, 3);

  const failed = await acceptLead({ ...lead, inquiry_id: '33333333-3333-4333-8333-333333333333', email: 'failed@example.invalid' }, {
    ...opts,
    fetcher: async () => new Response('', { status: 503 }),
  });
  assert.equal(failed.status, 202);
  const alert = mail.find(message => message.to === INBOX && String(message.subject).startsWith('[ACTION REQUIRED - CRM SYNC FAILED]'));
  assert.ok(alert);
}));

test('address title case preserves postal codes and abbreviations', () => {
  assert.equal(titleCaseAddress('1216 thamnesridge'), '1216 Thamnesridge');
  assert.equal(titleCaseAddress('1216 thamnesridge, london, on n5x 0a6'), '1216 Thamnesridge, London, ON N5X 0A6');
  assert.equal(titleCaseAddress('10 king st sw'), '10 King St SW');
  const message = visitorMessage({ ...lead, propertyAddress: '1216 thamnesridge' }, { SITE_ORIGIN: 'https://prototype.primebrokerage.ca' });
  assert.match(message.text, /1216 Thamnesridge/);
  assert.match(message.text, /The PRIME Team\nPRIME Real Estate Brokerage/);
  assert.doesNotMatch(message.text, /The PRIME platform/);
});

test('resolveCrmMatch prefers one email hit and flags unresolved duplicates', () => {
  assert.deepEqual(resolveCrmMatch([{ id: 55 }], [{ id: 71 }, { id: 72 }]), { existing: { id: 55 }, needsReview: false, reviewIds: [] });
  assert.equal(resolveCrmMatch([{ id: 4 }, { id: 5 }], []).needsReview, true);
  assert.deepEqual(resolveCrmMatch([], [{ id: 8 }]).existing, { id: 8 });
});

test('failed CRM notification subject starts with the action-required prefix', () => {
  const message = notification({
    id: 'abcd1234-rest',
    inquiryId: 'abcd1234-rest',
    testOnly: false,
    lead: { ...lead, name: 'Synthetic Seller' },
    channels: { crm: { done: false, error: 'CRM delivery needs retry or review' }, email: { done: false }, followup: { done: false } },
  }, env);
  assert.equal(message.subject.startsWith('[ACTION REQUIRED - CRM SYNC FAILED]'), true);
});
