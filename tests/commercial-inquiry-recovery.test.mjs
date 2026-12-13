import test from 'node:test';
import assert from 'node:assert/strict';
import {startCommercialRecovery} from '../lib/commercial-inquiry-recovery.mjs';
const env={COMMERCIAL_INTAKE_ENABLED:'1',COMMERCIAL_ROUTING_APPROVED:'1',COMMERCIAL_RECOVERY_APPROVED:'1',FUB_API_KEY:'fake',SMTP_HOST:'fake.invalid',SMTP_USER:'fake',SMTP_PASS:'fake',MAIL_FROM:'test@example.invalid',LEAD_DIRECTORY:'/nonexistent/mock-only'};
const options={env,schedule:()=>1,cancel:()=>{},recover:async()=>({processed:2,corrupt:0})};
test('recovery cannot run in test mode, without approvals or without absolute storage',()=>{
 for(const patch of [{PRIME_TEST_MODE:'1'},{COMMERCIAL_RECOVERY_APPROVED:''},{COMMERCIAL_ROUTING_APPROVED:''},{LEAD_DIRECTORY:'relative'},{FUB_API_KEY:''}])assert.throws(()=>startCommercialRecovery({...options,env:{...env,...patch}}));
 assert.throws(()=>startCommercialRecovery({...options,intervalMs:100}));
});
test('no implicit startup scan, explicit run uses same queue and sanitized counters',async()=>{
 let calls=0;const runner=startCommercialRecovery({...options,recover:async args=>{calls++;assert.equal(args.directory,env.LEAD_DIRECTORY);return {processed:2,corrupt:1,private:'omit'}}});assert.equal(calls,0);
 assert.deepEqual(await runner.runOnce(),{ok:true,processed:2,corrupt:1,manual:0});await runner.stop();assert.equal(calls,1);
});
test('overlapping ticks share work and stop drains without future runs',async()=>{
 let calls=0,release,cancelled=false;const runner=startCommercialRecovery({...options,cancel:()=>{cancelled=true},recover:()=>{calls++;return new Promise(resolve=>{release=resolve})}});
 const a=runner.runOnce(),b=runner.runOnce();assert.equal(a,b);await Promise.resolve();const stopping=runner.stop();release({processed:1,corrupt:0});await stopping;assert(cancelled);assert.equal(calls,1);assert.deepEqual(await runner.runOnce(),{stopped:true});
});
test('failed scan permits later recovery without disclosing provider errors',async()=>{
 let count=0;const runner=startCommercialRecovery({...options,recover:async()=>{if(count++===0)throw Error('secret provider detail');return {processed:1,corrupt:0}},onResult:()=>{throw Error('observer')}});
 assert.deepEqual(await runner.runOnce(),{ok:false,error:'Recovery needs operator review'});assert.equal((await runner.runOnce()).ok,true);await runner.stop();
});

test('timer cannot access queue before explicit startup scan',async()=>{
 let tick,calls=0;const runner=startCommercialRecovery({...options,schedule:fn=>{tick=fn;return 1},recover:async()=>{calls++;return {processed:0,corrupt:0}}});tick();await Promise.resolve();assert.equal(calls,0);await runner.runOnce();assert.equal(calls,1);tick();await Promise.resolve();await runner.stop();assert.equal(calls,2);
});

 test('manual review counts survive recovery and observer reporting',async()=>{
 for(const manual of [0,1,2]){const observed=[];const runner=startCommercialRecovery({...options,recover:async()=>({processed:3,manual,corrupt:0}),onResult:r=>observed.push(r)});try{assert.deepEqual(await runner.runOnce(),{ok:true,processed:3,corrupt:0,manual});assert.equal(observed[0].manual,manual);}finally{await runner.stop();}}
 });
