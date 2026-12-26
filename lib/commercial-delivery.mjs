// Commercial-only transport policy; maintained shared delivery code stays unchanged.
import {acceptLead,retryPending} from './leads.mjs';
import {createMailTransport} from './mail-transport.mjs';
import {withCommercialOperation} from './commercial-operation-lock.mjs';
import {claimCommercialDelivery} from './commercial-delivery-claim.mjs';
const referenceFrom=value=>String(value || '').match(/[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}/i)?.[0];
const uncertain=()=>Object.assign(Error('Delivery acceptance requires reconciliation'),{manual:true});
export function createCommercialDelivery({fetcher=globalThis.fetch,sendMail}={}) {
 const safeFetch=async(url,options={},opts)=>{
  const mutating=!['GET','HEAD'].includes((options.method || 'GET').toUpperCase());
  if(!mutating)return fetcher(url,{...options,redirect:'error'});
  try {
   const endpoint=new URL(url).pathname;
   const body=JSON.parse(options.body);
   const channel=endpoint==='/v1/events'?'crm':endpoint==='/v1/tasks'?'task':null;
   const reference=referenceFrom(channel==='crm'?String(body.message || '').split('\n').at(-1):body.name);
   await claimCommercialDelivery(opts.directory || opts.env?.LEAD_DIRECTORY,channel,reference);
   const response=await fetcher(url,{...options,redirect:'error'});
   // A server-side error may follow acceptance; do not replay automatically.
   if(response.status>=300 && response.status<400 || response.status>=500)throw uncertain();
   return new Proxy(response,{get(target,key){
    if(key==='json')return async()=>{try{const body=await target.json();if([200,201].includes(target.status) && !(Number.isSafeInteger(body?.id) && body.id>0))throw uncertain();return body;}catch{throw uncertain();}};
    const value=Reflect.get(target,key,target);return typeof value==='function'?value.bind(target):value;
   }});
  }catch{throw uncertain();}
 };
 const options=opts=>({...opts,fetcher:(url,request)=>safeFetch(url,request,opts),sendMail:async message=>{
  try{await claimCommercialDelivery(opts.directory || opts.env?.LEAD_DIRECTORY,'email',referenceFrom(message.messageId));const result=await (sendMail || (m=>createMailTransport(opts.env).sendMail(m)))(message);
   if(!result?.accepted?.some(value=>String(value).toLowerCase()==='info@primebrokerage.ca'))throw uncertain();return result;
  }catch{throw uncertain();}
 }});
 return {transportOptions:options,accept:(lead,opts)=>withCommercialOperation(opts.directory || opts.env?.LEAD_DIRECTORY,()=>acceptLead(lead,options(opts))),recover:opts=>{if(opts.env?.COMMERCIAL_RETENTION_APPROVED!=='1')throw Error('Commercial retention review required before recovery');return withCommercialOperation(opts.directory || opts.env?.LEAD_DIRECTORY,()=>retryPending(options(opts)));}};
}
const delivery=createCommercialDelivery();
export const acceptCommercialLead=delivery.accept;
export const recoverCommercialLeads=delivery.recover;
