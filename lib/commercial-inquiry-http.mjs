// Isolated Node adapter. Importing this file never starts a listener.
import http from 'node:http';
import {Readable} from 'node:stream';
import {createCommercialInquiryHandler} from './commercial-inquiry-handler.mjs';
export function createAbuseGuard({now=Date.now,windowMs=60000,perPeer=5,total=30,maxPeers=1024}={}) {
  const peers=new Map();let globalStart=now(),globalCount=0;
  return peer=>{
    const time=now();
    if(time-globalStart>=windowMs || time<globalStart){peers.clear();globalStart=time;globalCount=0;}
    if(!peer || globalCount>=total)return false;
    let item=peers.get(peer);
    if(!item){if(peers.size>=maxPeers)return false;item={count:0};peers.set(peer,item);}
    if(item.count>=perPeer)return false;
    item.count++;globalCount++;return true;
  };
}
export function createCommercialInquiryServer({env=process.env,accept,guard=createAbuseGuard()}={}) {
  const server=http.createServer(async(req,res)=>{
    res.setHeader('Cache-Control','no-store');
    const error=(status,message)=>{res.writeHead(status,{'Content-Type':'application/json'});res.end(JSON.stringify({ok:false,error:message}));};
    if(req.url!=='/api/commercial-inquiries'){error(404,'Not found');return;}
    if(Number(req.headers['content-length'])>12000){error(413,'Inquiry too long');return;}
    try {
      // Only socket peer is trusted. Never accept browser-supplied forwarding headers.
      // A reverse proxy therefore shares a conservative bucket until its verified trust model is configured.
      const handler=createCommercialInquiryHandler({env,accept,allowRequest:()=>guard(req.socket.remoteAddress)});
      const request=new Request('https://commercial.primebrokerage.ca/api/commercial-inquiries',{
        method:req.method,headers:req.headers,
        ...(!['GET','HEAD'].includes(req.method)?{body:Readable.toWeb(req),duplex:'half'}:{}),
      });
      const response=await handler(request);
      res.writeHead(response.status,Object.fromEntries(response.headers));res.end(await response.text());
    } catch {if(!res.headersSent)error(503,'Online inquiries temporarily unavailable.');else res.destroy();}
  });
  server.requestTimeout=20000;server.headersTimeout=10000;server.keepAliveTimeout=5000;
  server.on('connection',socket=>socket.setTimeout(20000,()=>socket.destroy()));
  return server;
}
