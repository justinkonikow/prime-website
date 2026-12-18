// Read-only render/asset audit. No browser effects, feed, email or CRM calls.
import fs from 'node:fs/promises';
import path from 'node:path';
import {createRequire} from 'node:module';
import {build} from 'esbuild';
import {preparePageHtml} from '../lib/page-metadata.mjs';
const root=process.cwd(), output=process.argv[2], hosted=process.argv[3];
if(hosted&&hosted!=='https://prototype.primebrokerage.ca')throw Error('Only the existing website prototype is permitted');
if(!output)throw Error('New output proof path required');
const routes=JSON.parse(await fs.readFile('lib/site-routes.json','utf8'));
const app=await fs.readFile('src/App.jsx','utf8');
const fixed=[...app.matchAll(/^  \w+: "(\/[^\"]*)",$/gm)].map(m=>m[1]);
const paths=[...new Set([...fixed,...Object.values(routes).flat()])];
if(paths.length<50)throw Error('Incomplete route inventory');
const source=(await fs.readFile('src/main.jsx','utf8'))
 .replace("import * as ReactDOM from 'react-dom/client';",'')
 .replace("import './responsive.css';",'')
 .replace(/ReactDOM\.createRoot\(document\.getElementById\("root"\)\)\.render\(<App \/>\);\s*$/,'');
if(source.includes('ReactDOM.createRoot'))throw Error('Mount removal failed');
const compiled=await build({stdin:{contents:source+'\nexport function paint(){return renderToStaticMarkup(<App/>);}',resolveDir:path.join(root,'src'),loader:'jsx'},bundle:true,write:false,platform:'node',format:'cjs',packages:'external',banner:{js:"global.window={};global.location=new URL('https://prototype.primebrokerage.ca/');const {renderToStaticMarkup}=require('react-dom/server');"}});
const temporary=await fs.mkdtemp(path.join(root,'.prime-integrity-'));
const issues=[],resources=new Map(),links=[],external=new Set(),externalLinks=new Set(),contactLinks=new Map(),documents=new Map();
try{
 const modulePath=path.join(temporary,'paint.cjs');await fs.writeFile(modulePath,compiled.outputFiles[0].contents);
 const {paint}=createRequire(import.meta.url)(modulePath);
 const posts=JSON.parse(await fs.readFile('public/blog.json','utf8'));
 for(const route of paths){
  global.location=new URL(route,'https://prototype.primebrokerage.ca');
  let html;
  try{html=paint()+preparePageHtml('<html><head></head><body><div id="root"></div></body></html>',route,200,posts);}catch(e){issues.push({route,kind:'render',detail:e.message});continue;}
  documents.set(route,{ids:new Set([...html.matchAll(/\bid="([^"]+)"/g)].map(m=>m[1])),html});
  for(const match of html.matchAll(/\b(href|src)="([^"]+)"/g)){
   const value=match[2].replaceAll('&amp;','&');
   if(/^(mailto:|tel:)/.test(value)){
    contactLinks.set(value,(contactLinks.get(value)||0)+1);
    if(value.startsWith('mailto:')&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(decodeURIComponent(value.slice(7).split('?')[0])))issues.push({route,kind:'invalid-contact-email',value});
    if(value.startsWith('tel:')&&!/^\+?[0-9 ().-]+$/.test(value.slice(4)))issues.push({route,kind:'invalid-contact-phone',value});
    if(value.startsWith('tel:')&&(value.replace(/\D/g,'').length<10||value.replace(/\D/g,'').length>15))issues.push({route,kind:'invalid-contact-phone-length',value});
    continue;
   }
   if(value.startsWith('data:'))continue;
   let url;try{url=new URL(value,global.location);}catch{issues.push({route,kind:'invalid-url',value});continue;}
   if(!['https://prototype.primebrokerage.ca','https://www.primebrokerage.ca','https://primebrokerage.ca'].includes(url.origin)){external.add(url.origin);if(match[1]==='href')externalLinks.add(url.href);continue;}
   if(match[1]==='src'||path.posix.extname(url.pathname))resources.set(url.pathname,route);
   else links.push({route,target:url.pathname.replace(/\/$/,'')||'/',hash:url.hash});
  }
 }
 // Include the actual production entry point and stylesheet resources, which
 // React's initial markup does not emit itself.
 const shell=await fs.readFile('dist/index.html','utf8');
 for(const match of shell.matchAll(/\b(?:href|src)="([^"]+)"/g)){
  const url=new URL(match[1].replaceAll('&amp;','&'),'https://prototype.primebrokerage.ca');
  if(url.origin==='https://prototype.primebrokerage.ca')resources.set(url.pathname,'production-entry');
  else external.add(url.origin);
 }
 for(const [asset]of [...resources]){
  if(!asset.endsWith('.css'))continue;
  const css=await fs.readFile(path.join(root,'dist',decodeURIComponent(asset)),'utf8');
  for(const match of css.matchAll(/url\(['"]?([^)'"\s]+)['"]?\)/g)){
   const url=new URL(match[1],new URL(asset,'https://prototype.primebrokerage.ca'));
   if(url.origin==='https://prototype.primebrokerage.ca')resources.set(url.pathname,asset);
   else if(url.protocol!=='data:')external.add(url.origin);
  }
 }
 for(const [resource,route]of resources){
  if(!resource.startsWith('/')||resource.includes('..')){issues.push({route,kind:'unsafe-resource',target:resource});continue;}
  const target=path.join(root,'dist',decodeURIComponent(resource));
  if(!await fs.stat(target).then(s=>s.isFile(),()=>false))issues.push({route,kind:'missing-local-resource',target:resource});
 }
 for(const {route,target,hash}of links){
  const document=documents.get(target);
  if(!document){issues.push({route,kind:'missing-local-page',target});continue;}
  if(hash&&!document.ids.has(decodeURIComponent(hash.slice(1))))issues.push({route,kind:'missing-anchor',target:target+hash});
 }
 const unique=[...new Map(issues.map(i=>[JSON.stringify(i),i])).values()];
 const hostedChecks=[];
 if(hosted){
  const targets=[...paths,...resources.keys()];
  for(let offset=0;offset<targets.length;offset+=6){
   await Promise.all(targets.slice(offset,offset+6).map(async target=>{
    try{const response=await fetch(hosted+target,{redirect:'manual',signal:AbortSignal.timeout(20000)});
     const noindex=response.headers.get('x-robots-tag')?.includes('noindex')===true;
     const type=response.headers.get('content-type')||'';await response.body?.cancel();
     hostedChecks.push({path:target,status:response.status,noindex,type});
     if(response.status!==200||!noindex||(paths.includes(target)&&!type.includes('text/html')))unique.push({route:target,kind:'hosted-response',status:response.status,noindex,type});
    }catch(e){unique.push({route:target,kind:'hosted-request',detail:e.name});}
   }));
  }
 }
 const proof={checkedAt:new Date().toISOString(),scope:'Initial React render plus server content; packaged local assets and navigation targets. No effect-driven/browser interaction or external URL availability acceptance.',routes:paths.length,rendered:documents.size,uniqueLocalResources:resources.size,localLinks:links.length,uniqueLocalLinkDestinations:new Set(links.map(l=>l.target+l.hash)).size,hosted:hosted||null,hostedChecks:hostedChecks.sort((a,b)=>a.path.localeCompare(b.path)),externalOriginsNotRequested:[...external].sort(),externalLinkDestinations:[...externalLinks].sort(),contactActions:[...contactLinks].map(([url,occurrences])=>({url,occurrences})),prototypeRequests:hostedChecks.length,providerCalls:0,submissions:0,issues:unique,pass:unique.length===0};
 await fs.writeFile(output,JSON.stringify(proof,null,2)+'\n',{flag:'wx'});
 console.log(JSON.stringify(proof));if(unique.length)process.exitCode=1;
}finally{await fs.rm(temporary,{recursive:true,force:true});}
