// Prepared adapter only: not registered in server.mjs or deployed.
// Reuses existing durable delivery; never override the service test-mode gate.
import { acceptLead, validateLead, deliveryConfiguration } from './leads.mjs';
const ORIGIN = 'https://commercial.primebrokerage.ca';
const reply = (status, body) => Response.json(body,{status,headers:{'Cache-Control':'no-store'}});
export function createCommercialInquiryHandler({env = process.env, accept = acceptLead, allowRequest} = {}) {
  return async function handle(request) {
    if (request.method !== 'POST') return reply(405,{ok:false,error:'Method not allowed'});
    if (request.headers.get('origin') !== ORIGIN) return reply(403,{ok:false,error:'Origin not allowed'});
    // Explicit infrastructure/routing approval and an injected production abuse guard are mandatory.
    if (env.COMMERCIAL_INTAKE_ENABLED !== '1' || env.COMMERCIAL_ROUTING_APPROVED !== '1' ||
        !deliveryConfiguration(env).ready || env.PRIME_TEST_MODE === '1' || typeof allowRequest !== 'function') {
      return reply(503,{ok:false,error:'Online inquiries unavailable. Use email or phone.'});
    }
    if ((request.headers.get('content-type') || '').toLowerCase().split(';')[0].trim() !== 'application/json') return reply(415,{ok:false,error:'JSON required'});
    try { if (!await allowRequest(request)) return reply(429,{ok:false,error:'Please try later or use email or phone.'}); }
    catch { return reply(503,{ok:false,error:'Online inquiries temporarily unavailable.'}); }
    let raw;
    try {
      const reader=request.body?.getReader(); if (!reader) return reply(400,{ok:false,error:'Inquiry required'});
      let size=0; const chunks=[];
      while (true) { const {done,value}=await reader.read(); if (done) break; size+=value.byteLength;
        if (size>12000) { await reader.cancel(); return reply(413,{ok:false,error:'Inquiry too long'}); } chunks.push(value); }
      const bytes=new Uint8Array(size);let offset=0;for(const chunk of chunks){bytes.set(chunk,offset);offset+=chunk.byteLength;}
      raw=JSON.parse(new TextDecoder().decode(bytes));
    } catch { return reply(400,{ok:false,error:'Invalid inquiry'}); }
    let lead;
    try {
      if (!raw || typeof raw!=='object' || Array.isArray(raw)) throw Error('Invalid inquiry');
      // Reject structured/coerced contact values and header/control characters at this public boundary.
      for (const key of ['name','email','sourcePage']) if (typeof raw[key] !== 'string') throw Error('Invalid field');
      for (const key of ['phone','message']) if (raw[key] !== undefined && typeof raw[key] !== 'string') throw Error('Invalid field');
      for (const key of ['name','email','phone']) if (/[\x00-\x1f\x7f]/.test(raw[key] || '')) throw Error('Invalid contact');
      if (raw.campaign !== undefined && (!raw.campaign || typeof raw.campaign !== 'object' || Array.isArray(raw.campaign))) throw Error('Invalid campaign');
      for (const key of ['utm_source','utm_medium','utm_campaign','utm_term','utm_content'])
        if (raw.campaign?.[key] !== undefined && typeof raw.campaign[key] !== 'string') throw Error('Invalid attribution');
      const source = new URL(raw.sourcePage);
      if (source.origin !== ORIGIN) throw Error('Invalid source page');
      // Browser clients cannot choose an owner or inject listing/portal identities.
      lead=validateLead({name:raw.name,email:raw.email,phone:raw.phone,consent:raw.consent,
        kind:'contact',asset:'commercial',intent:['buy','sell','rent','invest','general'].includes(raw.intent)?raw.intent:'general',
        message:raw.message,subject:'PRIME Commercial inquiry',sourcePage:source.origin+source.pathname,campaign:raw.campaign});
    } catch { return reply(400,{ok:false,error:'Check your name, email and contact consent.'}); }
    try {
      const result=await accept(lead,{env});const body=result.body;
      if (![200,202].includes(result.status) || body?.ok!==true || body.testOnly!==false ||
          typeof body.queued!=='boolean' || !/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(body.reference || '') ||
          (result.status===200 && body.queued) || (result.status===202 && !body.queued)) {
        return reply(503,{ok:false,error:'Receipt could not be confirmed. Use email or phone and mention your earlier attempt.'});
      }
      return reply(result.status,{ok:true,testOnly:false,queued:body.queued,reference:body.reference});
    } catch { return reply(503,{ok:false,error:'Receipt could not be confirmed. Use email or phone and mention your earlier attempt.'}); }
  };
}
