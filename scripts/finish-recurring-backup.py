"""Verify encrypted capture, exercise held restore, package; accept only verified cloud download."""
import argparse,pathlib,json,base64,hashlib,subprocess,tempfile,zipfile,datetime,os,re
p=argparse.ArgumentParser();p.add_argument('directory');p.add_argument('--cloud-download');p.add_argument('--cloud-url');a=p.parse_args()
r=pathlib.Path(a.directory).resolve();workspace=pathlib.Path(__file__).resolve().parents[3];cp=workspace/'outputs/prime-recovery-monitor-config.json';c=json.loads(cp.read_text());run=json.loads((r/'run.json').read_text());proof=json.loads(pathlib.Path(c['installedProof']).read_text())
assert run['commit']==proof['commit'],'Installed release changed'
h=lambda b:hashlib.sha256(b).hexdigest()
if a.cloud_download:
 receipt=json.loads((r/'verified-package.json').read_text());archive=pathlib.Path(receipt['archive'])
 assert a.cloud_url and a.cloud_url.startswith('https://drive.google.com/file/d/')
 assert h(archive.read_bytes())==receipt['archiveSha256']==h(pathlib.Path(a.cloud_download).read_bytes()),'Cloud copy mismatch'
 receipt.update(cloudVerified=True,cloudVerifiedAt=datetime.datetime.now(datetime.timezone.utc).isoformat(),cloudUrl=a.cloud_url)
 c.update({k:receipt[k] for k in ['archive','archiveSha256','recordCapturedAt','cloudVerifiedAt']});c['backedUpCommit']=run['commit']
 tmp=cp.with_suffix('.tmp');tmp.write_text(json.dumps(c,indent=2)+'\n');os.replace(tmp,cp)
 (r/'cloud-verified.json').write_text(json.dumps(receipt,indent=2));print(json.dumps(receipt));raise SystemExit()
if not (r/'export.json').exists():
 # Prefer the terminal list: some browsers also emit a duplicate generic view.
 # Combining both views can append shell-prompt characters to the base64 payload.
 views={kind:[] for kind in ('listitem','generic')}
 for line in (r/'shell-receipt.txt').read_text().splitlines():
  m=re.match(r'\s*- (generic|listitem): (.*)',line)
  if m:
   value=m[2]
   if value.startswith('"'):
    try:value=json.loads(value)
    except ValueError:pass
   views[m[1]].append(value)
 text=''.join(views['listitem'])
 if 'ENCRYPTED_EXPORT ' not in text:text=''.join(views['generic'])
 match=re.search(r'ENCRYPTED_EXPORT ([A-Za-z0-9+/=]+)',text)
 assert match,'Capture export absent; inspect shell outcome before retrying'
 encoded=match[1]
 # A terminal prompt may begin with base64-valid letters. Accept only a complete
 # canonical base64 JSON envelope, never a partial JSON value or arbitrary text.
 decoded=None
 for trim in range(min(128,len(encoded))):
  candidate=encoded[:len(encoded)-trim] if trim else encoded
  if len(candidate)%4:continue
  try:
   raw=base64.b64decode(candidate,validate=True)
   envelope=json.loads(raw)
   if base64.b64encode(raw).decode()!=candidate:continue
   if not isinstance(envelope,dict) or set(envelope)!={'report','files'}:continue
   if not isinstance(envelope['report'],dict) or not isinstance(envelope['files'],dict):continue
   decoded=raw;break
  except (ValueError,UnicodeDecodeError):continue
 assert decoded is not None,'Invalid encrypted capture receipt; preserve source and inspect without recapture'
 (r/'export.json').write_bytes(decoded)
d=json.loads((r/'export.json').read_text());report=d['report'];files=d['files'];assert report['sourcesVerifiedBeforeResume'] and report['pausedMs']<10000
assert set(files)=={k+'.backup' for k in report['results']};assert files,'Empty capture'
restore={}
with tempfile.TemporaryDirectory(prefix='prime-held-restore-') as td:
 for name,encoded in files.items():
  assert name in ['member.backup','consumer.backup','public-leads.backup','portal-leads.backup','notices.backup']
  b=base64.b64decode(encoded,validate=True);assert h(b)==report['results'][name[:-7]]['sha256'];f=r/name
  with f.open('xb') as out:out.write(b)
  f.chmod(0o600)
  mode='notice-stage-recovery' if name=='notices.backup' else 'member-stage-recovery' if name=='member.backup' else 'stage-recovery' if name=='consumer.backup' else 'lead-stage-recovery'
  result=subprocess.run(['node',str(workspace/'work/prime-website/scripts/portal-records.mjs'),mode,str(f),c['primaryKey'],str(pathlib.Path(td)/name)],capture_output=True,text=True,check=True)
  restore[name]=json.loads(result.stdout)
old=pathlib.Path(c['archive']);assert h(old.read_bytes())==c['archiveSha256'],'Previous package changed'
archive=r/('PRIME-Website-Backup-'+r.name+'.zip')
with zipfile.ZipFile(old) as src,zipfile.ZipFile(archive,'x',zipfile.ZIP_DEFLATED) as z:
 changed=json.loads(src.read('installed-release-proof.json'))['commit']!=run['commit']
 if changed:
  runtime=pathlib.Path(proof['runtimeDirectory']).resolve()
  release='release-'+proof['release'].lower()+'.tgz'
  assert h((runtime/release).read_bytes())==proof['archiveSHA256'],'New runtime archive mismatch'
 for n in src.namelist():
  if n=='operator/scripts/portal-records.mjs':continue
  if changed and (n.startswith('runtime/') or n=='installed-release-proof.json'):continue
  if n.startswith(('runtime/','operator/')) or n in ['public.pem','installed-release-proof.json']:z.writestr(n,src.read(n))
 if changed:
  for n in ['README.md','prepare.mjs',release]:z.write(runtime/n,'runtime/'+n)
  z.writestr('installed-release-proof.json',json.dumps(proof))
 z.write(workspace/'work/prime-website/scripts/portal-records.mjs','operator/scripts/portal-records.mjs')
 for n in files:z.write(r/n,n)
 z.writestr('report.json',json.dumps(report));z.writestr('verified-restore.json',json.dumps(restore))
 z.writestr('README.txt','Fresh encrypted private-test website backup. Captured '+report['capturedAt']+'; runtime commit '+run['commit']+'. Private key stored separately in existing owner custody and 1Password. Restore only into held isolated stores with sends and access disabled. Reconcile subsequent changes before any authorized live restoration. No private key, plaintext account data, feed data or environment secrets included.')
archive.chmod(0o600)
receipt={'archive':str(archive),'archiveSha256':h(archive.read_bytes()),'recordCapturedAt':report['capturedAt'],'commit':run['commit'],'heldRestoreVerified':True,'restores':restore,'cloudVerified':False}
(r/'verified-package.json').write_text(json.dumps(receipt,indent=2));print(json.dumps(receipt))
