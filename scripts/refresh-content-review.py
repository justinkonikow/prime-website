"""Read-only refresh of owner-site migration candidates; preserve original captures.

This never publishes or changes approval fields. Only exact URLs already in the
existing review manifest are fetched; no feed, CRM, mail or third-party forms.
"""
import concurrent.futures
import datetime
import hashlib
import importlib.util
import json
import pathlib
import sys
import urllib.parse

ROOT = pathlib.Path(__file__).resolve().parents[1]
OUTPUT = ROOT.parents[1] / 'outputs'
target = pathlib.Path(sys.argv[1]).resolve() if len(sys.argv) > 1 else None
if not target or target.parent != OUTPUT or target.exists():
    raise SystemExit('A new file in the existing project outputs is required')
manifest_path = OUTPUT / 'prime-content-decisions.json'
manifest_bytes = manifest_path.read_bytes()
records = json.loads(manifest_bytes)['records']
selected = [r for r in records if r['category'] in ('property', 'business')]
if len(selected) != 16 or len({r['sourceUrl'] for r in selected}) != 16:
    raise SystemExit('Review candidate inventory changed; inspect before fetching')
for record in selected:
    url = urllib.parse.urlsplit(record['sourceUrl'])
    if url.scheme != 'https' or url.netloc != 'www.primebrokerage.ca' or url.query or url.fragment:
        raise SystemExit('Unexpected source URL; inspect privately')
spec = importlib.util.spec_from_file_location('legacy_capture', ROOT / 'scripts/capture-legacy-content.py')
capture_module = importlib.util.module_from_spec(spec)
spec.loader.exec_module(capture_module)
with concurrent.futures.ThreadPoolExecutor(max_workers=2) as pool:
    refreshed = list(pool.map(capture_module.capture, [r['sourceUrl'] for r in selected]))
checks = []
for previous, current in zip(selected, refreshed):
    digest = hashlib.sha256(current.get('sourceText', '').encode()).hexdigest() if 'sourceText' in current else None
    checks.append({
        'slug': previous['slug'], 'category': previous['category'],
        'originalSourceTextSha256': previous['sourceTextSha256'],
        'freshSourceTextSha256': digest,
        'sourceTextUnchanged': digest == previous['sourceTextSha256'] if digest else None,
        'freshCapture': current,
        'currentAvailabilityVerified': False,
        'displayPermissionVerified': False,
        'limitation': 'Owner-site content alone is not independent availability, price or display-rights verification.',
    })
if manifest_path.read_bytes() != manifest_bytes:
    raise SystemExit('Review changed during refresh; preserve it and retry after inspection')
proof = {
    'checkedAt': datetime.datetime.now(datetime.timezone.utc).isoformat(),
    'scope': '16 existing owner-site property/project and business candidates',
    'readOnly': True, 'originalManifestUnchanged': True,
    'originalManifestSha256': hashlib.sha256(manifest_bytes).hexdigest(),
    'requested': len(checks),
    'http200': sum(c['freshCapture'].get('httpStatus') == 200 for c in checks),
    'unchangedSourceText': sum(c['sourceTextUnchanged'] is True for c in checks),
    'changedSourceText': sum(c['sourceTextUnchanged'] is False for c in checks),
    'providerCalls': 0, 'submissions': 0, 'publicationApprovalsAdded': 0,
    'records': checks,
}
with target.open('x') as out:
    json.dump(proof, out, ensure_ascii=False, indent=2)
    out.write('\n')
print(json.dumps({k: v for k, v in proof.items() if k != 'records'}))
