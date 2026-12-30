import {createMemberVowClient} from './vow-member-policy.mjs';
const COOKIE='prime_member_session';
export function memberCookie(req){const values=String(req.headers.cookie||'').split(';').map(s=>s.trim()).filter(s=>s.startsWith(COOKIE+'='));return values.length===1?values[0].slice(COOKIE.length+1):null;}
async function input(req){let value='';for await(const chunk of req){value+=chunk;if(Buffer.byteLength(value)>8000)throw Object.assign(Error('Member request too large.'),{status:413});}try{const data=JSON.parse(value);if(!data||typeof data!=='object'||Array.isArray(data))throw Error();return data;}catch{throw Object.assign(Error('Invalid Member request.'),{status:400});}}
// The configured runtime mounts this handler disabled unless exact approved
// private roster/case/acknowledgement dependencies are complete.
export function createMemberHandler({enabled=false,accounts,origin,acknowledgement,env={},fetchImpl,now=Date.now}={}){
 if(enabled&&(!accounts||!origin?.startsWith('https://')||!acknowledgement?.version||!acknowledgement?.text))throw Error('Approved Member dependencies required');
 const sold=accounts&&createMemberVowClient({enabled,env,fetchImpl,now,resolveSession:req=>accounts.resolveSession(memberCookie(req)),resolveCase:(req,id)=>accounts.resolveCase(id,new URL(req.url,origin).searchParams.get('caseId'))});
 return async(req,res,url)=>{
  if(!url.pathname.startsWith('/api/member/'))return false;
  const send=(status,body)=>{res.writeHead(status,{'Content-Type':'application/json','Cache-Control':'no-store','X-Robots-Tag':'noindex, nofollow'});res.end(JSON.stringify(body));return true;};
  try{
   const methods={status:'GET',cases:'GET',sold:'GET',redeem:'POST',login:'POST',logout:'POST'},route=url.pathname.slice('/api/member/'.length);
   if(!methods[route])return send(404,{error:'Member route not found.'});
   if(req.method!==methods[route])return send(405,{error:'Method not allowed.'});
   if(route==='status'&&(!enabled||!accounts))return send(200,{enabled:false,signedIn:false});
   if(!enabled||!accounts)return send(503,{error:'The Member workspace is not available yet.'});
   if(req.method==='POST'&&req.headers.origin!==origin)return send(403,{error:'Open the configured PRIME workspace.'});
   const cookie=(value,age)=>res.setHeader('Set-Cookie',COOKIE+'='+value+'; Path=/api/member/; HttpOnly; Secure; SameSite=Strict; Max-Age='+age);
   if(route==='status'){const session=await accounts.resolveSession(memberCookie(req));return send(200,{enabled:true,signedIn:!!session,acknowledgement});}
   if(route==='redeem'||route==='login'){
    const data=await input(req),result=route==='redeem'?await accounts.redeem(data.token,data.password,data.acknowledgementVersion):await accounts.login(data.email,data.password);
    cookie(result.sessionToken,Math.max(0,Math.floor((result.expiresAt-now())/1000)));return send(200,{signedIn:true});
   }
   if(route==='logout'){await accounts.logout(memberCookie(req));cookie('',0);return send(200,{signedOut:true});}
   if(route==='sold')return send(200,await sold.searchSold(req,{city:url.searchParams.get('city'),page:url.searchParams.get('page')||1,limit:url.searchParams.get('limit')||24,soldFrom:url.searchParams.get('soldFrom'),soldTo:url.searchParams.get('soldTo'),propertyType:url.searchParams.get('propertyType'),...Object.fromEntries(['minSoldPrice','maxSoldPrice','minBeds','maxBeds'].map(key=>[key,url.searchParams.get(key)]))}));
   const session=await accounts.resolveSession(memberCookie(req));if(!session)return send(401,{error:'Please sign in to the Member workspace.'});
   return send(200,{cases:await accounts.listCases(session.accountId)});
  }catch(e){return send(Number.isInteger(e.status)?e.status:503,{error:e.status?e.message:'Member workspace is temporarily unavailable.'});}
 };
}
