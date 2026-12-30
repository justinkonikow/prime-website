"""Read-only backup monitoring. Emits conditions, never key or account contents."""
import argparse,datetime,hashlib,json,pathlib,stat,sys
p=argparse.ArgumentParser();p.add_argument('--config',required=True);p.add_argument('--now');a=p.parse_args()
c=json.loads(pathlib.Path(a.config).read_text());now=datetime.datetime.fromisoformat(a.now or datetime.datetime.now(datetime.timezone.utc).isoformat());alerts=[]
def check(name,ok):
 if not ok: alerts.append(name)
def age(value):return (now-datetime.datetime.fromisoformat(value.replace("Z","+00:00"))).total_seconds()/3600
try:
 archive=pathlib.Path(c['archive']);check('backup_missing_or_changed',archive.is_file() and hashlib.sha256(archive.read_bytes()).hexdigest()==c['archiveSha256'])
 check('record_snapshot_over_24_hours',0<=age(c['recordCapturedAt'])<=24)
 check('cloud_verification_over_24_hours',0<=age(c['cloudVerifiedAt'])<=24)
 release=json.loads(pathlib.Path(c['installedProof']).read_text());check('installed_release_not_backed_up',release['commit']==c['backedUpCommit'])
 primary=pathlib.Path(c['primaryKey']);check('primary_key_missing_or_permissions',primary.is_file() and stat.S_IMODE(primary.stat().st_mode)==0o600)
 check('vault_copy_verification_over_7_days',c.get('vaultDownloadDecryptVerified') is True and 0<=age(c['vaultVerifiedAt'])<=168)
except (OSError,KeyError,ValueError):alerts.append('monitor_input_unavailable_or_invalid')
print(json.dumps({'checkedAt':now.isoformat(),'healthy':not alerts,'alerts':alerts,'readOnly':True,'newBackupCreated':False,'cloudAvailabilityCheckedLive':False,'note':'Cloud durability uses last verified download receipt; this is monitoring, not automatic backup capture.'}))
sys.exit(0 if not alerts else 2)
