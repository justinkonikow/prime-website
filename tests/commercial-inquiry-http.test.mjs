import test from 'node:test';
import assert from 'node:assert/strict';
import {createAbuseGuard,createCommercialInquiryServer} from '../lib/commercial-inquiry-http.mjs';
const env={COMMERCIAL_INTAKE_ENABLED:'1',COMMERCIAL_ROUTING_APPROVED:'1',FUB_API_KEY:'fake',SMTP_HOST:'fake.invalid',SMTP_USER:'fake',SMTP_PASS:'fake',MAIL_FROM:'test@example.invalid'};
const data={name:'Offline Test',email:'test@example.invalid',consent:true,sourcePage:'https://commercial.primebrokerage.ca/'};
const receipt={status:200,body:{ok:true,testOnly:false,queued:false,reference:'12345678-1234-1234-1234-123456789abc'}};
test('bounded rate guard: peer/global/capacity/reset; no unbounded peer growth',()=>{
 let time=0;const guard=createAbuseGuard({now:()=>time,perPeer:2,total:3,maxPeers:2});
 assert(guard('a'));assert(guard('a'));assert(!guard('a'));assert(guard('b'));assert(!guard('c'));
 time=60001;assert(guard('c'));assert(guard('d'));assert(!guard('e'));assert(!guard(''));
});
async function serverCase(options,run){const server=createCommercialInquiryServer(options);await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));try{await run(`http://127.0.0.1:${server.address().port}`);}finally{server.closeAllConnections();await new Promise(resolve=>server.close(resolve));}}
const post=(base,body=data,extra={})=>fetch(base+'/api/commercial-inquiries',{method:'POST',headers:{origin:'https://commercial.primebrokerage.ca','content-type':'application/json',...extra},body:JSON.stringify(body)});
test('actual loopback HTTP request reaches fake provider once and returns receipt',async()=>{
 let calls=0;await serverCase({env,accept:async lead=>{calls++;assert.equal(lead.asset,'commercial');return receipt}},async base=>{
 const res=await post(base);assert.equal(res.status,200);assert.equal((await res.json()).reference,receipt.body.reference);assert.equal(calls,1);
 assert.equal((await fetch(base+'/elsewhere')).status,404);
 assert.equal((await fetch(base+'/api/commercial-inquiries')).status,405);
 });
});
test('HTTP invalid/oversized/cross-origin payloads never call fake delivery',async()=>{
 let calls=0;await serverCase({env,accept:async()=>{calls++;return receipt}},async base=>{
 assert.equal((await post(base,{...data,consent:false})).status,400);
 assert.equal((await post(base,data,{origin:'https://evil.invalid'})).status,403);
 assert.equal((await post(base,{...data,message:'x'.repeat(13000)})).status,413);
 assert.equal((await post(base,data,{'content-type':'application/jsonp'})).status,415);assert.equal(calls,0);
 });
});
test('proxy header spoof cannot evade socket-peer rate limit',async()=>{
 let calls=0;await serverCase({env,guard:createAbuseGuard({perPeer:1}),accept:async()=>{calls++;return receipt}},async base=>{
 assert.equal((await post(base,data,{'x-forwarded-for':'1.2.3.4'})).status,200);
 assert.equal((await post(base,data,{'x-forwarded-for':'9.8.7.6'})).status,429);assert.equal(calls,1);
 });
});
test('actual HTTP stays fail-closed in staging test mode',async()=>{
 let calls=0;await serverCase({env:{...env,PRIME_TEST_MODE:'1'},accept:async()=>{calls++;return receipt}},async base=>{
 assert.equal((await post(base)).status,503);assert.equal(calls,0);
 });
});
