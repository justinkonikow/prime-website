import test from 'node:test';
import assert from 'node:assert/strict';
import {createCommercialInquiryHandler} from '../lib/commercial-inquiry-handler.mjs';
const env={COMMERCIAL_INTAKE_ENABLED:'1',COMMERCIAL_ROUTING_APPROVED:'1',FUB_API_KEY:'fake',SMTP_HOST:'fake.invalid',SMTP_USER:'fake',SMTP_PASS:'fake',MAIL_FROM:'test@example.invalid'};
const data={name:'Offline only',email:'test@example.invalid',consent:true,intent:'buy',sourcePage:'https://commercial.primebrokerage.ca/land/?secret=omit',agentEmail:'unapproved@example.invalid',asset:'farm',kind:'portal'};
const receipt={status:200,body:{ok:true,testOnly:false,queued:false,reference:'12345678-1234-1234-1234-123456789abc'}};
const request=(body=data,headers={},method='POST')=>new Request('https://example.invalid/api/commercial-inquiries',{method,headers:{origin:'https://commercial.primebrokerage.ca','content-type':'application/json',...headers},...(method==='POST'?{body:JSON.stringify(body)}:{})});
const handler=(overrides={})=>createCommercialInquiryHandler({env,allowRequest:async()=>true,accept:async()=>receipt,...overrides});
test('disabled, test, missing routing, missing provider and absent abuse guard fail closed without delivery',async()=>{
 for(const options of [{env:{}},{env:{...env,PRIME_TEST_MODE:'1'}},{env:{...env,COMMERCIAL_ROUTING_APPROVED:''}},{env:{...env,FUB_API_KEY:''}},{allowRequest:undefined}]){
 let calls=0;const response=await handler({...options,accept:async()=>{calls++;return receipt}})(request());assert.equal(response.status,503);assert.equal(calls,0); }
});
test('accepted and queued receipts preserve truthful status',async()=>{
 for(const status of [200,202]){const response=await handler({accept:async()=>({status,body:{...receipt.body,queued:status===202}})})(request());assert.equal(response.status,status);assert.equal((await response.json()).queued,status===202);}
});
test('owner and category injection removed; attribution retained without private URL query',async()=>{
 let captured;const response=await handler({accept:async lead=>{captured=lead;return receipt}})(request());assert.equal(response.status,200);assert.equal(captured.asset,'commercial');assert.equal(captured.kind,'contact');assert.equal(captured.agentEmail,'');assert.equal(captured.sourcePage,'https://commercial.primebrokerage.ca/land/');
});
test('validation, origin, method, content type, size and abuse guard reject',async()=>{
 assert.equal((await handler()(request({...data,consent:false}))).status,400);
 assert.equal((await handler()(request(data,{origin:'https://evil.invalid'}))).status,403);
 assert.equal((await handler()(request(data,{},'GET'))).status,405);
 assert.equal((await handler()(request(data,{'content-type':'text/plain'}))).status,415);
 assert.equal((await handler()(request({...data,message:'x'.repeat(13000)}))).status,413);
 assert.equal((await handler({allowRequest:async()=>false})(request())).status,429);
});
test('test receipts, malformed acceptance and transport errors cannot claim delivery',async()=>{
 for(const accept of [async()=>({...receipt,body:{...receipt.body,testOnly:true}}),async()=>({status:200,body:{ok:true}}),async()=>{throw Error('private provider failure')}]) {const response=await handler({accept})(request());assert.equal(response.status,503);assert(!JSON.stringify(await response.json()).includes('private provider'));}
});

test('structured fields, contact controls and non-boolean consent never reach delivery',async()=>{
 let calls=0;const handle=handler({accept:async()=>{calls++;return receipt}});
 for(const patch of [{name:['Offline Test']},{email:['test@example.invalid']},{phone:123},{name:'Test\r\nInjected'}, {phone:'123\u0000'}, {consent:'true'},{message:{}},{campaign:[]},{campaign:{utm_source:{secret:'no'}}}]) {
  assert.equal((await handle(request({...data,...patch}))).status,400);
 }
 assert.equal(calls,0);
});
test('fake 36-character receipt is rejected and response omits internal delivery fields',async()=>{
 const response=await handler({accept:async()=>({...receipt,body:{...receipt.body,reference:'-'.repeat(36)}})})(request());
 assert.equal(response.status,503);
 const valid=await handler({accept:async()=>({...receipt,body:{...receipt.body,private:'never expose'}})})(request());
 assert.equal((await valid.json()).private,undefined);
});
