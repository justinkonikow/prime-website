import test from 'node:test';
import assert from 'node:assert/strict';
import {EventEmitter} from 'node:events';
import {startCommercialRuntime} from '../lib/commercial-inquiry-runtime.mjs';
function setup(patch={}){
 const events=[];const server=new EventEmitter();server.listening=false;server.listen=(port,host,done)=>{events.push('listen');server.listening=true;done()};server.close=done=>{events.push('server-stop');server.listening=false;done()};server.address=()=>({port:0});
 return {events,options:{env:{COMMERCIAL_RUNTIME_APPROVED:'1',LEAD_DIRECTORY:'/mock-only'},storageGuardFactory:async()=>async()=>{},probe:async()=>{events.push('probe');return {writable:true}},summary:async()=>({pending:2,needsReview:1,corrupt:0}),serverFactory:()=>server,recoveryFactory:()=>({runOnce:async()=>{events.push('startup-recovery');return {ok:true,corrupt:0}},stop:async()=>{events.push('worker-stop')}}),...patch}};
}
test('runtime requires explicit approval before any side effect',async()=>{
 const {events,options}=setup({env:{}});await assert.rejects(startCommercialRuntime(options));assert.deepEqual(events,[]);
});
test('startup probes storage and recovers before listen; health exposes only counters; stop drains once',async()=>{
 const {events,options}=setup();const runtime=await startCommercialRuntime(options);assert.deepEqual(events,['probe','startup-recovery','listen']);assert.deepEqual(await runtime.inspect(),{state:'needs-review',pending:2,needsReview:1,corrupt:0});await runtime.stop();await runtime.stop();assert.deepEqual(events.slice(-2),['server-stop','worker-stop']);assert.deepEqual(await runtime.inspect(),{state:'stopped'});
});
test('storage or startup scan failure stops worker and never listens',async()=>{
 for(const kind of ['storage','recovery']){const {events,options}=setup();if(kind==='storage')options.probe=async()=>({writable:false});else options.recoveryFactory=()=>({runOnce:async()=>({ok:false}),stop:async()=>events.push('worker-stop')});await assert.rejects(startCommercialRuntime(options));assert(!events.includes('listen'));assert(events.includes('worker-stop'));}
});
test('queue read failure is a degraded status, not an empty/healthy queue',async()=>{
 const {options}=setup({summary:async()=>{throw Error('private path')}});const runtime=await startCommercialRuntime(options);assert.deepEqual(await runtime.inspect(),{state:'needs-review'});await runtime.stop();
});
test('runtime storage failure blocks intake, recovery and summaries; no receipt or fake healthy queue',async()=>{
 let lost=false,acceptCalls=0,recoverCalls=0,summaryCalls=0,acceptAdapter,recoverAdapter;
 const base=setup();const factory=base.options.serverFactory;
 const {options}=setup({storageGuardFactory:async()=>async()=>{if(lost)throw Error('private path');},
 accept:async()=>{acceptCalls++;return {ok:true}},recover:async()=>{recoverCalls++;return {processed:0,corrupt:0}},summary:async()=>{summaryCalls++;return {pending:0,needsReview:0,corrupt:0}},
 serverFactory:args=>{acceptAdapter=args.accept;return factory(args)},
 recoveryFactory:args=>{recoverAdapter=args.recover;return {runOnce:async()=>{await args.recover({});return {ok:true,corrupt:0}},stop:async()=>{}}}});
 const runtime=await startCommercialRuntime(options);assert.equal(recoverCalls,1);lost=true;
 await assert.rejects(acceptAdapter({},{}));await assert.rejects(recoverAdapter({}));assert.deepEqual(await runtime.inspect(),{state:'needs-review'});
 assert.equal(acceptCalls,0);assert.equal(recoverCalls,1);assert.equal(summaryCalls,0);assert.equal(runtime.state().state,'needs-review');await runtime.stop();
});
test('known storage errors latch processing with allowlisted diagnostics, no contact/path details',async()=>{
 for(const [code,reason] of [['ENOSPC','storage-full'],['EDQUOT','storage-quota'],['EROFS','storage-read-only'],['EACCES','storage-permission'],['EIO','storage-io']]){
  let adapter,calls=0;const states=[];const base=setup();const factory=base.options.serverFactory;
  const {options}=setup({onState:s=>states.push(s),accept:async()=>{calls++;throw Object.assign(Error('secret@example.invalid /private/key'),{code})},serverFactory:args=>{adapter=args.accept;return factory(args)}});
  const runtime=await startCommercialRuntime(options);await assert.rejects(adapter({},{}));assert.deepEqual(runtime.state(),{state:'needs-review',reason});
  await assert.rejects(adapter({},{}));assert.equal(calls,1);assert(!JSON.stringify(states).includes('secret'));assert(!JSON.stringify(states).includes('/private'));await runtime.stop();
 }
});
test('per-record recovery errors latch review and prevent blind replay or new acceptance',async()=>{
 let recoveryOptions,acceptAdapter,scans=0,deliveries=0;const base=setup();const factory=base.options.serverFactory;
 const {options}=setup({recover:async()=>({processed:1,corrupt:++scans===1?0:1}),accept:async()=>{deliveries++;},
 serverFactory:args=>{acceptAdapter=args.accept;return factory(args)},
 recoveryFactory:args=>{recoveryOptions=args;return {runOnce:async()=>{try{const r=await args.recover({});return {ok:true,...r}}catch{return {ok:false}}},stop:async()=>{}}}});
 const runtime=await startCommercialRuntime(options);
 await assert.rejects(recoveryOptions.recover({}));assert.deepEqual(runtime.state(),{state:'needs-review',reason:'queue-review'});
 await assert.rejects(recoveryOptions.recover({}));await assert.rejects(acceptAdapter({}));assert.equal(scans,2);assert.equal(deliveries,0);
 recoveryOptions.onResult({ok:true,corrupt:0});assert.equal(runtime.state().reason,'queue-review');await runtime.stop();
});
test('corrupt startup recovery never opens listener',async()=>{
 const {events,options}=setup({recover:async()=>({processed:1,corrupt:1}),recoveryFactory:args=>({runOnce:async()=>{try{return {ok:true,...await args.recover({})}}catch{return {ok:false}}},stop:async()=>{}})});
 await assert.rejects(startCommercialRuntime(options));assert(!events.includes('listen'));
});

 test('manual holds degrade startup and later scan state without clearing holds',async()=>{
 for(const initial of [0,1]){let report;const {options}=setup({recoveryFactory:args=>{report=args.onResult;return {runOnce:async()=>({ok:true,processed:2,corrupt:0,manual:initial}),stop:async()=>{}}}});const runtime=await startCommercialRuntime(options);try{assert.equal(runtime.state().state,initial?'needs-review':'running');assert.equal(runtime.state().manual,initial);report({ok:true,processed:3,corrupt:0,manual:2});assert.equal(runtime.state().state,'needs-review');assert.equal(runtime.state().manual,2);report({ok:true,processed:3,corrupt:0,manual:0});assert.equal(runtime.state().state,'running');}finally{await runtime.stop();}}
 });
