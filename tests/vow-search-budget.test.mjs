import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import {createVowClient} from '../lib/vow-client.mjs';
import {createPortalHandler} from '../lib/vow-http.mjs';
import {createMemberHandler} from '../lib/member-http.mjs';
for (const role of ['consumer','member']) test(`${role} rolling budget follows account, isolates users and expires`,async()=>{
 let time=100000,calls=0;
 const client=createVowClient({enabled:true,accessMode:role,now:()=>time,env:{TREB_VOW_TOKEN:'synthetic-only'},resolveSession:async req=>req.denied?null:({accountId:req.id,verified:true,expiresAt:99999999,termsAcceptedAt:1,memberAcknowledgedAt:1,role:role==='member'?'agent':'client',permissions:[role==='member'?'vow:member:residential-service':'vow:consumer:sold']}),authorizeMemberContext:async()=>true,fetchImpl:async()=>{calls++;return Response.json({value:[]});}});
 const search=(id='one')=>client.searchSold({id},{city:'Synthetic City'});
 for(let i=0;i<30;i++)await search();
 await assert.rejects(search(),{status:429});assert.equal(calls,30);
 await search('two');assert.equal(calls,31);
 time+=59999;await assert.rejects(search(),{status:429});
 time+=1;await search();assert.equal(calls,32);
 await assert.rejects(client.searchSold({denied:true},{city:'Synthetic City'}),{status:401});assert.equal(calls,32);
});
test('both HTTP portals preserve safe 429 and no-store',async t=>{
 const sold={searchSold:async()=>{throw Object.assign(Error('Too many searches. Please wait a minute, then search again.'),{status:429});}};
 const handlers=[createPortalHandler({enabled:true,origin:'http://localhost',accounts:{},soldClient:sold}),createMemberHandler({enabled:true,origin:'https://synthetic.invalid',accounts:{resolveSession:sold.searchSold},acknowledgement:{version:'synthetic',text:'Synthetic nonbinding notice'}})];
 const server=http.createServer(async(req,res)=>{for(const h of handlers)if(await h(req,res,new URL(req.url,'http://localhost')))return;res.writeHead(404);res.end();});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));t.after(()=>{server.closeAllConnections();server.close();});
 for(const route of ['portal','member']){const r=await fetch(`http://127.0.0.1:${server.address().port}/api/${route}/sold?city=Synthetic`);assert.equal(r.status,429);assert.equal(r.headers.get('cache-control'),'no-store');assert.match((await r.json()).error,/wait a minute/);}
});
