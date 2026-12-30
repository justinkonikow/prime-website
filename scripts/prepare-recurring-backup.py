"""Prepare public-key-only operator for the existing private Render web shell."""
import pathlib,json,base64,datetime,shlex,zlib,hashlib
def transfer_commands(command, host):
    # Transfer bounded chunks; never execute an incomplete/altered command.
    packed=base64.b64encode(zlib.compress(command.encode())).decode()
    target=host+'-transfer.b64'
    commands=['umask 077; set -C; : > '+shlex.quote(target)]
    commands += ["printf '%s' "+shlex.quote(packed[i:i+1200])+' >> '+shlex.quote(target) for i in range(0,len(packed),1200)]
    verify='const fs=require("fs"),z=require("zlib"),c=require("crypto");const b=z.inflateSync(Buffer.from(fs.readFileSync('+json.dumps(target)+',"utf8"),"base64"));if(c.createHash("sha256").update(b).digest("hex")!=='+json.dumps(hashlib.sha256(command.encode()).hexdigest())+')throw Error("Incomplete command transfer; do not capture");require("child_process").execFileSync("/bin/sh",["-c",b.toString()],{stdio:"inherit"});'
    commands.append('node -e '+shlex.quote(verify))
    return commands

workspace=pathlib.Path(__file__).resolve().parents[3]
c=json.loads((workspace/'outputs/prime-recovery-monitor-config.json').read_text())
proof=json.loads(pathlib.Path(c['installedProof']).read_text())
stamp=datetime.datetime.now(datetime.timezone.utc).strftime('%Y%m%dT%H%M%SZ')
local=pathlib.Path.home()/'Library/Application Support/PRIME Website Recovery'/stamp
local.mkdir(mode=0o700)
repo=workspace/'work/prime-website'
key=pathlib.Path.home()/'Library/Application Support/PRIME Website Recovery/2026-11-21/public.pem'
files={'capture.mjs':(repo/'scripts/recovery-capture.mjs').read_text(),'scripts/portal-records.mjs':(repo/'scripts/portal-records.mjs').read_text(),'public.pem':key.read_text(),'expected.json':json.dumps({'commit':proof['commit']})}
assert 'PRIVATE KEY' not in files['public.pem']
host='/tmp/prime-backup-'+stamp
js='const fs=require("fs"),path=require("path");const root='+json.dumps(host)+';fs.mkdirSync(root,{mode:448});for(const [n,t] of Object.entries(JSON.parse(Buffer.from('+json.dumps(base64.b64encode(json.dumps(files).encode()).decode())+',"base64")))){const p=path.join(root,n);fs.mkdirSync(path.dirname(p),{recursive:true,mode:448});fs.writeFileSync(p,t,{flag:"wx",mode:384});}fs.symlinkSync(path.join(process.cwd(),"lib"),path.join(root,"lib"));'
command='node -e '+shlex.quote(js)+' && node '+shlex.quote(host+'/capture.mjs')
(local/'host-command.txt').write_text(command)
(local/'host-transfer-commands.json').write_text(json.dumps(transfer_commands(command,host),indent=2))
(local/'run.json').write_text(json.dumps({'host':host,'local':str(local),'commit':proof['commit'],'priorArchive':c['archive'],'installedProof':c['installedProof']},indent=2))
print(json.dumps({'directory':str(local),'commandFile':str(local/'host-command.txt')}))
