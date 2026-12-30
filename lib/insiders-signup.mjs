import { createHash } from 'node:crypto';
import { clientAddress } from './client-address.mjs';
import {
  INSIDERS_CATEGORY_ID,
  INSIDERS_DATACENTER,
  INSIDERS_LIST_ID,
  INSIDERS_OPTION_ID,
  INSIDERS_PERMISSION_ID,
  RATE_MESSAGE,
  RETRY_MESSAGE,
  tagsForSignup,
  validateInsidersSignup,
} from './insiders-copy.mjs';

const buckets = new Map();
let interestCache = '';

export function resetInsidersSignupState() {
  buckets.clear();
  interestCache = '';
}

function memberHash(email) {
  return createHash('md5').update(String(email).trim().toLowerCase()).digest('hex');
}

function sha256(value) {
  return createHash('sha256').update(String(value).trim().toLowerCase()).digest('hex');
}

function logStatus(kind, status) {
  console.error('insiders-signup ' + kind + ' ' + String(status));
}

function rateLimited(key, now = Date.now()) {
  const windowMs = 10 * 60 * 1000;
  const limit = 8;
  const current = (buckets.get(key) || []).filter(stamp => now - stamp < windowMs);
  if (current.length >= limit) return true;
  current.push(now);
  buckets.set(key, current);
  return false;
}

function mailchimpAuth(key) {
  return 'Basic ' + Buffer.from('prime:' + key).toString('base64');
}

function mailchimpBase() {
  return 'https://' + INSIDERS_DATACENTER + '.api.mailchimp.com/3.0/lists/' + INSIDERS_LIST_ID;
}

async function readJson(response) {
  try { return await response.json(); }
  catch { return null; }
}

function interestLabel(value) {
  return String(value || '').trim().toLowerCase();
}

function pickInterestId(interests, optionKey) {
  const list = Array.isArray(interests) ? interests : [];
  const byId = list.find(interest => String(interest?.id) === optionKey);
  if (byId?.id) return String(byId.id);
  const named = list.filter(interest => interestLabel(interest?.name) === 'prime insiders');
  if (named.length === 1 && named[0]?.id) return String(named[0].id);
  if (list.length === 1 && list[0]?.id) return String(list[0].id);
  return '';
}

function pickCategory(categories, categoryKey) {
  const list = Array.isArray(categories) ? categories : [];
  const byId = list.find(item => String(item?.id) === categoryKey);
  if (byId?.id) return byId;
  const named = list.filter(item => interestLabel(item?.title) === 'prime insiders');
  if (named.length === 1 && named[0]?.id) return named[0];
  return null;
}

async function interestsForCategory(fetcher, headers, categoryId) {
  const response = await fetcher(mailchimpBase() + '/interest-categories/' + encodeURIComponent(categoryId) + '/interests?count=100', { headers });
  if (!response.ok) {
    logStatus('interest-lookup', response.status);
    return null;
  }
  const body = await readJson(response);
  return body?.interests || [];
}

export async function resolveInsidersInterestId({ env = process.env, fetcher = fetch } = {}) {
  const configured = String(env.MAILCHIMP_INSIDERS_INTEREST_ID || '').trim();
  if (configured) return configured;
  if (interestCache) return interestCache;
  const key = String(env.MAILCHIMP_API_KEY || '').trim();
  if (!key) return '';
  const headers = { Authorization: mailchimpAuth(key), Accept: 'application/json' };
  const categoryKey = String(env.MAILCHIMP_INSIDERS_CATEGORY_ID || INSIDERS_CATEGORY_ID).trim();
  const optionKey = String(env.MAILCHIMP_INSIDERS_OPTION_ID || INSIDERS_OPTION_ID).trim();

  const direct = await interestsForCategory(fetcher, headers, categoryKey);
  const directId = direct ? pickInterestId(direct, optionKey) : '';
  if (directId) {
    interestCache = directId;
    return interestCache;
  }

  const categoriesResponse = await fetcher(mailchimpBase() + '/interest-categories?count=100', { headers });
  if (!categoriesResponse.ok) {
    logStatus('interest-lookup', categoriesResponse.status);
    return '';
  }
  const categories = await readJson(categoriesResponse);
  const category = pickCategory(categories?.categories, categoryKey);
  if (!category?.id) return '';
  const interests = String(category.id) === categoryKey && direct
    ? direct
    : await interestsForCategory(fetcher, headers, category.id);
  const resolved = interests ? pickInterestId(interests, optionKey) : '';
  if (!resolved) return '';
  interestCache = resolved;
  return interestCache;
}

async function mailchimpRequest(fetcher, key, path, options = {}) {
  const response = await fetcher(mailchimpBase() + path, {
    ...options,
    headers: {
      Authorization: mailchimpAuth(key),
      Accept: 'application/json',
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
  });
  return response;
}

async function syncMailchimp({ env, fetcher, signup }) {
  const key = String(env.MAILCHIMP_API_KEY || '').trim();
  if (!key) {
    logStatus('mailchimp', 'unset');
    return { ok: false };
  }
  const interestId = await resolveInsidersInterestId({ env, fetcher });
  if (!interestId) {
    logStatus('mailchimp', 'interest');
    return { ok: false };
  }
  const hash = memberHash(signup.email);
  const existingResponse = await mailchimpRequest(fetcher, key, '/members/' + hash, { method: 'GET' });
  let existing = null;
  if (existingResponse.status === 404) existing = null;
  else if (!existingResponse.ok) {
    logStatus('mailchimp', existingResponse.status);
    return { ok: false };
  } else existing = await readJson(existingResponse);

  const status = String(existing?.status || '');
  if (status === 'unsubscribed' || status === 'cleaned') {
    return { ok: true, skipped: true };
  }

  const body = {
    email_address: signup.email,
    status_if_new: 'subscribed',
    interests: { [interestId]: true },
    marketing_permissions: [{ marketing_permission_id: INSIDERS_PERMISSION_ID, enabled: true }],
  };
  const currentName = String(existing?.merge_fields?.FNAME || '').trim();
  if (!currentName) body.merge_fields = { FNAME: signup.firstName };

  const put = await mailchimpRequest(fetcher, key, '/members/' + hash, {
    method: 'PUT',
    body: JSON.stringify(body),
  });
  if (!put.ok) {
    logStatus('mailchimp', put.status);
    return { ok: false };
  }

  const tags = tagsForSignup(signup);
  if (tags.length) {
    const tagged = await mailchimpRequest(fetcher, key, '/members/' + hash + '/tags', {
      method: 'POST',
      body: JSON.stringify({ tags: tags.map(name => ({ name, status: 'active' })) }),
    });
    if (!tagged.ok) {
      logStatus('mailchimp', tagged.status);
      return { ok: false };
    }
  }
  return { ok: true };
}

async function sendLeadEvent({ env, fetcher, signup, request, eventId }) {
  const token = String(env.META_CAPI_ACCESS_TOKEN || '').trim();
  if (!token || !eventId || signup.source === 'footer') return;
  const pixelId = String(env.NEXT_PUBLIC_META_PIXEL_ID || env.META_PIXEL_ID || '733174257081095').trim();
  const cookie = String(request?.headers?.get?.('cookie') || '');
  const fbp = (cookie.match(/(?:^|;\s*)_fbp=([^;]+)/) || [])[1] || '';
  const fbc = (cookie.match(/(?:^|;\s*)_fbc=([^;]+)/) || [])[1] || '';
  const payload = {
    data: [{
      event_name: 'Lead',
      event_time: Math.floor(Date.now() / 1000),
      event_id: eventId,
      event_source_url: String(signup.eventSourceUrl || ''),
      action_source: 'website',
      user_data: {
        em: [sha256(signup.email)],
        fn: [sha256(signup.firstName)],
        client_ip_address: clientAddress(request, env),
        client_user_agent: String(request?.headers?.get?.('user-agent') || ''),
        ...(fbp ? { fbp } : {}),
        ...(fbc ? { fbc } : {}),
      },
    }],
  };
  try {
    const response = await fetcher('https://graph.facebook.com/v21.0/' + encodeURIComponent(pixelId) + '/events?access_token=' + encodeURIComponent(token), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (!response.ok) logStatus('capi', response.status);
  } catch {
    logStatus('capi', 'error');
  }
}

export async function handleInsidersSignup(request, { env = process.env, fetcher = fetch } = {}) {
  let raw;
  try { raw = await request.json(); }
  catch { return { status: 400, body: { ok: false, error: 'Please check the form and try again.' } }; }

  if (raw && typeof raw === 'object' && !String(raw.source || '').trim() && raw.utm_content) {
    raw = { ...raw, source: String(raw.utm_content) };
  }

  const checked = validateInsidersSignup(raw);
  if (!checked.ok) return { status: 400, body: { ok: false, error: 'Please check the form and try again.', errors: checked.errors } };

  const ip = clientAddress(request, env);
  if (rateLimited(ip)) return { status: 429, body: { ok: false, error: RATE_MESSAGE } };

  const eventId = checked.value.source === 'footer' ? '' : (checked.value.eventId || '');
  const next = checked.value.source === 'footer'
    ? ''
    : '/market-report/thanks/' + (eventId ? '?event_id=' + encodeURIComponent(eventId) : '');

  if (checked.honeypot) return { status: 200, body: { ok: true, next } };

  if (env.PRIME_TEST_MODE === '1') {
    return { status: 200, body: { ok: true, next, testOnly: true } };
  }

  try {
    const synced = await syncMailchimp({
      env,
      fetcher,
      signup: { ...checked.value, eventSourceUrl: String(raw?.eventSourceUrl || '') },
    });
    if (!synced.ok) return { status: 503, body: { ok: false, error: RETRY_MESSAGE } };
    await sendLeadEvent({
      env,
      fetcher,
      signup: { ...checked.value, eventSourceUrl: String(raw?.eventSourceUrl || '') },
      request,
      eventId,
    });
    return { status: 200, body: { ok: true, next } };
  } catch {
    logStatus('mailchimp', 'error');
    return { status: 503, body: { ok: false, error: RETRY_MESSAGE } };
  }
}
