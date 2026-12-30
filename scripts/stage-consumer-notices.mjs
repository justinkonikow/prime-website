// Install inert reviewed notices only. Never enables access, changes environment,
// opens accounts, sends mail, or accepts terms on anyone's behalf.
import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
export function stageConsumerNotices({env,plan,documents,write=false}) {
 if(env.PRIME_PUBLIC!=='0'||env.PRIME_TEST_MODE!=='1'||env.PRIME_PORTAL_ENABLED==='1')throw Error('Disabled private client portal required');
 const accounts=env.PORTAL_DIRECTORY;
 if(!accounts||!path.isAbsolute(accounts)||accounts===process.cwd()||accounts.startsWith(process.cwd()+path.sep))throw Error('Existing persistent account directory required');
 const root=path.join(path.dirname(accounts),'consumer-notice-review');
 const staged={};
 for(const name of ['terms','privacy']) {
  const spec=plan.documents[name],text=documents[name];
  if(typeof text!=='string'||!text.trim()||text.length>64000||createHash('sha256').update(text).digest('hex')!==spec.sha256)throw Error('Reviewed document mismatch');
  const file=path.join(root,`${name}-${spec.sha256}.txt`);
  if(fs.existsSync(file)) {if(fs.lstatSync(file).isSymbolicLink()||fs.readFileSync(file,'utf8')!==text)throw Error('Existing notice differs');}
  else if(write){fs.mkdirSync(root,{recursive:true,mode:0o700});if(fs.lstatSync(root).isSymbolicLink())throw Error('Notice directory must not be a symlink');fs.writeFileSync(file,text,{flag:'wx',mode:0o600});}
  staged[name]={file,sha256:spec.sha256,version:spec.version};
 }
 const configuration={PORTAL_BASE_URL:'https://prototype.primebrokerage.ca',PORTAL_DIRECTORY:accounts,PORTAL_LEAD_DIRECTORY:path.join(path.dirname(accounts),'consumer-account-outbox'),PORTAL_TERMS_URL:'/api/portal/terms',PORTAL_PRIVACY_URL:'/api/portal/privacy'};
 if(configuration.PORTAL_LEAD_DIRECTORY===accounts||configuration.PORTAL_LEAD_DIRECTORY===env.LEAD_DIRECTORY)throw Error('Separate outbox required');
 for(const [name,spec] of Object.entries(staged))for(const [suffix,key] of [['FILE','file'],['SHA256','sha256'],['VERSION','version']])configuration[`PORTAL_${name.toUpperCase()}_${suffix}`]=spec[key];
 return {documentsStaged:write,configuration,accessChanged:false,environmentChanged:false,accountsRead:false,mailSent:false,noticesAccepted:false};
}
