// Local synthetic UI only. No live credentials, feed, email or CRM calls.
import http from 'node:http';import fs from 'node:fs/promises';import path from 'node:path';
let signedIn=false;
const docs={termsUrl:'/synthetic-terms',privacyUrl:'/synthetic-privacy',serviceIntakeRequired:false};
const server=http.createServer(async(req,res)=>{
 const u=new URL(req.url,'http://127.0.0.1:5299');const send=(data,status=200)=>{res.writeHead(status,{'Content-Type':'application/json','Cache-Control':'no-store'});res.end(JSON.stringify(data));};
 if(u.pathname==='/mobile-review'){res.setHeader('Content-Type','text/html');return res.end('<!doctype html><title>390px synthetic phone review</title><style>body{margin:0;background:#ddd}iframe{width:390px;height:844px;border:0;display:block}</style><iframe title="Phone preview" src="http://127.0.0.1:5298/review"></iframe>');}
 if(u.pathname==='/api/portal/status')return send({enabled:true,signedIn,role:signedIn?'client':null,soldAccess:signedIn,documents:docs});
 if(u.pathname==='/api/portal/terms')return send({text:'SYNTHETIC REVIEW ONLY. No real agreement or account.',receipt:'x'.repeat(43),termsVersion:'synthetic'});
 if(u.pathname==='/api/portal/register')return send({accepted:true});
 if(u.pathname==='/api/portal/login'){let b='';for await(const c of req)b+=c;const p=JSON.parse(b);if(p.password!=='synthetic-eight')return send({error:'Email or password was not recognized. Please try again.'},401);signedIn=true;return send({signedIn:true});}
 if(u.pathname==='/api/portal/logout'){signedIn=false;return send({ok:true});}
 if(u.pathname==='/api/portal/verify'){let b='';for await(const c of req)b+=c;if(JSON.parse(b).token==='z'.repeat(43))return send({error:'This link has expired. Request a new verification link.'},400);signedIn=true;return send({verified:true});}
 if(u.pathname==='/api/portal/sold')return send({listings:[],page:1,hasNext:false});
 if(u.pathname.startsWith('/api/'))return send({error:'Synthetic preview: endpoint unavailable'},404);
 if(u.pathname.startsWith('/assets/')){const f=path.basename(u.pathname);res.setHeader('Content-Type',f.endsWith('.js')?'text/javascript':f.endsWith('.css')?'text/css':'application/octet-stream');try{return res.end(await fs.readFile('../prime-website-review/release-r67/dist/assets/'+f));}catch{res.statusCode=404;return res.end();}}
 if(u.pathname==='/main.js'||u.pathname==='/main.css'){res.setHeader('Content-Type',u.pathname.endsWith('js')?'text/javascript':'text/css');return res.end(await fs.readFile('../prime-website-review/ux-r67-build'+u.pathname));}
 if(u.pathname==='/synthetic-privacy')return res.end('SYNTHETIC NONBINDING PRIVACY REVIEW');
 res.setHeader('Content-Type','text/html');res.end(await fs.readFile('../prime-website-review/release-r67/dist/index.html'));
});server.listen(5299,'127.0.0.1',()=>console.log('Synthetic account preview http://127.0.0.1:5299/account'));
