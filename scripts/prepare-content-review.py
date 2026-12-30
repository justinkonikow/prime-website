"""Build a local-only editorial review from captured public content.

No network requests; no publication approval inferred; no files in public/dist.
"""
import datetime, hashlib, html, json, pathlib, re

ROOT = pathlib.Path(__file__).resolve().parents[1]
OUTPUT = ROOT.parents[1] / 'outputs'
escape = html.escape
verification_file = ROOT / 'content' / 'legacy-verifications.json'
verifications = json.loads(verification_file.read_text()) if verification_file.exists() else {}
plan_file = ROOT / 'content' / 'legacy-migration-plan.json'
plans = json.loads(plan_file.read_text())['records'] if plan_file.exists() else {}
existing_manifest = OUTPUT / 'prime-content-decisions.json'
if existing_manifest.exists():
    previous = json.loads(existing_manifest.read_text())
    if any(r.get('decision', 'pending') != 'pending' or r.get('approvedForPublication') is not False
           for r in previous['records']):
        raise SystemExit('Existing review decisions must be preserved; do not regenerate over them.')
records = []
for filename in ['legacy-properties-review.json', 'legacy-business-pages-review.json']:
    source = ROOT / 'content' / filename
    for raw in json.loads(source.read_text())['records']:
        lines = raw['sourceText'].replace('\\n', '\n').splitlines()
        # Keep the captured source unchanged; derive a separate content excerpt
        # after the breadcrumb and before global inquiry/footer boilerplate.
        main = lines.index('Main Content') + 1 if 'Main Content' in lines else 0
        headings = [h for h in raw['sourceHeadings'] if len(h) <= 150 and 'Main Content' not in h]
        title = headings[0] if headings else raw['title'].split(' - Prime')[0]
        matches = [i for i, line in enumerate(lines) if i >= main and line == title]
        start = matches[-1] + 1 if matches else main
        stops = [i for i in range(start, len(lines)) if lines[i] in ('Request Info', 'Get In Touch', 'Mortgage Calculator', 'Skip to content')]
        body = lines[start:min(stops) if stops else len(lines)]
        facts = {}
        for label in ['Beds', 'Bath', 'Price Range']:
            if label in body:
                i = body.index(label)
                if i:
                    value = body[i - 1]
                    if label == 'Price Range' and '$' in value:
                        facts[label] = value
                    elif label != 'Price Range' and re.fullmatch(r'\d+(?:\.\d+)?(?:\s*[-–]\s*\d+(?:\.\d+)?)?', value):
                        facts[label] = value
        flags = []
        description_beds = re.search(r'\b(\d+)\s*[-–]\s*bedroom', '\n'.join(body), re.I)
        if description_beds and facts.get('Beds') and description_beds.group(1) != facts['Beds']:
            flags.append(f"Bedroom conflict: summary says {facts['Beds']}; description says {description_beds.group(1)}. Resolve against current property records.")
        is_template = raw['classification'] == 'legacy sample/template'
        is_sold = 'Sold' in raw['observedStatusLabels']
        category = 'template' if is_template else 'archive' if is_sold else 'business' if filename.startswith('legacy-business') else 'property'
        proposal = 'Retire sample route (410), pending owner decision' if is_template else 'Dated archive, pending rights/content approval' if is_sold else 'Current property/project page only after availability and rights verification'
        if category == 'business': proposal = 'Review business content and display rights before migration'
        if raw['slug'] == 'exclusive-listing':
            proposal = 'Redirect to /contact-us for exclusive-property inquiries, pending decision'
            flags.append('No exclusive-property inventory was captured from this overview; do not invent inventory.')
        if raw['slug'] in ('landings-port-stanley', 'landings-port-stanley-2'):
            flags.append('Two Landings Port Stanley pages exist. Choose the current canonical page and redirect its duplicate after comparing content.')
        if raw['slug'] == 'halcyon-homes-heathwoods-lambeth':
            flags.append('Preserve Justin’s September 1 instruction: remove Justin Konikow and Kyle Henry from this project’s agent attribution. Provider confirmed removal September 8. Current project representative still needs confirmation.')
        if raw['slug'] == 'testimonials':
            flags.append('Captured reviews include truncated cards and repeated expanded copies. Select the full text once and verify attribution/display permission; do not silently edit quotations.')
            flags.append('Repeated source attribution is not proof of authorship. Hold possible business replies separately; an agent endorsement must not be described as a buyer experience.')
        if not is_sold and not is_template and category == 'property': flags.append('No definitive current availability label captured. Do not treat the historical price as a current offer.')
        source_hash = hashlib.sha256(raw['sourceText'].encode()).hexdigest()
        plan = plans.get(raw['slug'])
        if plan and (plan['sourceTextSha256'] != source_hash or plan.get('publicationApproved') is not False):
            raise SystemExit('Migration plan/source mismatch or approval: inspect before regeneration.')
        records.append({
            'slug': raw['slug'], 'title': title, 'sourceUrl': raw['sourceUrl'], 'capturedAt': raw['capturedAt'],
            'sourceFile': str(source.relative_to(ROOT)), 'sourceTextSha256': source_hash,
            'category': category, 'observedStatusLabels': raw['observedStatusLabels'], 'historicalFacts': facts,
            'contentExcerpt': body, 'flags': flags, 'proposedDisposition': proposal,
            'approvedForPublication': False, 'decision': 'pending',
            'requiredConfirmations': raw['reviewRequired'],
            'verification': verifications.get(raw['slug']),
            'migrationPlan': plan,
        })

manifest = {'generatedAt': datetime.datetime.now(datetime.timezone.utc).isoformat(), 'publicationState': 'unpublished editorial review', 'records': records}
OUTPUT.mkdir(exist_ok=True)
(OUTPUT / 'prime-content-decisions.json').write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + '\n')

cards = []
for r in records:
    notice = f"Source captured {r['capturedAt'][:10]}. Prices, status and agent information below are historical source material awaiting verification."
    facts = ''.join(f'<div><dt>{escape(k)}</dt><dd>{escape(v)}</dd></div>' for k, v in r['historicalFacts'].items())
    flags = ''.join(f'<li>{escape(flag)}</li>' for flag in r['flags'])
    body = ''.join(f'<p>{escape(line)}</p>' for line in r['contentExcerpt']) or '<p>No substantive content captured.</p>'
    verification = r.get('verification')
    checked = ('<div class="decision"><strong>Verification follow-up</strong><p>' + escape(verification['note']) + '</p>' + ''.join(f'<p><a href="{escape(url, quote=True)}" target="_blank" rel="noopener noreferrer">Listing evidence ↗</a></p>' for url in verification['sources']) + '</div>') if verification else ''
    plan = r.get('migrationPlan')
    planned = ''
    if plan:
        planned = '<section class="decision"><h3>Migration recommendation · October 26</h3><p>' + escape(plan['recommendation']) + '</p>'
        if plan.get('draftIntro'):
            planned += '<h4>Original draft copy · unpublished</h4><p>' + escape(plan['draftIntro']) + '</p>'
        for section in plan.get('draftSections', []):
            planned += '<h4>' + escape(section['heading']) + '</h4><p>' + escape(section['body']) + '</p>'
        if plan.get('proposedTarget') or plan.get('proposedCanonicalPath'):
            planned += '<p>Proposed target: <code>' + escape(plan.get('proposedTarget', plan.get('proposedCanonicalPath', ''))) + '</code>. Not activated.</p>'
        planned += '<ul>' + ''.join('<li>' + escape(note) + '</li>' for note in plan.get('corrections', [])) + '</ul>'
        planned += ''.join('<p><a href="' + escape(url, quote=True) + '" target="_blank" rel="noopener noreferrer">Primary project source ↗</a></p>' for url in plan.get('sources', []))
        planned += '<p class="muted">Project identity is separate from current availability, PRIME representation and display rights. Publication approval remains pending.</p>'
        if plan.get('exactFullQuotes'):
            planned += '<details><summary>Review ' + str(len(plan['exactFullQuotes'])) + ' exact source quotation candidates · attribution and display approval pending</summary>'
            for quote in plan['exactFullQuotes']:
                planned += '<blockquote><p>' + escape(quote['quote']) + '</p><cite>' + escape(quote['attribution']) + '</cite></blockquote>'
            planned += '</details>'
        for held in plan.get('heldAmbiguousSourceEntries', []):
            planned += '<details><summary>Excluded from testimonial candidates: speaker unresolved</summary><p>' + escape(held['reviewReason']) + '</p><p>Captured label: ' + escape(held['attribution']) + '</p><blockquote><p>' + escape(held['quote']) + '</p></blockquote><p class="muted">Exact source retained. Do not attribute or publish without original speaker evidence and display permission.</p></details>'
        planned += '</section>'
    cards.append(f'''<article id="{escape(r['slug'])}" data-category="{r['category']}">
      <div class="card-top"><span class="label">{r['category']} · decision pending</span><a href="{escape(r['sourceUrl'], quote=True)}" target="_blank" rel="noopener noreferrer">Original page ↗</a></div>
      <h2>{escape(r['title'])}</h2><p class="notice">{escape(notice)}</p>
      <div class="decision"><strong>Proposed treatment</strong><p>{escape(r['proposedDisposition'])}</p></div>
      <dl>{facts}</dl>{'<ul class="flags">'+flags+'</ul>' if flags else ''}
      {checked}
      {planned}
      <details><summary>Read captured content</summary><div class="source-copy">{body}</div></details>
      <p class="muted">Required: {escape('; '.join(r['requiredConfirmations']))}. Publication approval: pending.</p>
    </article>''')
links = ''.join(f'<a href="#{escape(r["slug"])}" data-category="{r["category"]}">{escape(r["title"])}</a>' for r in records)
counts = {name: sum(r['category'] == name for r in records) for name in ['archive', 'property', 'business', 'template']}
document = '''<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow"><title>PRIME content migration review</title><style>
*{box-sizing:border-box}html{scroll-behavior:smooth}body{margin:0;background:#f4f6fa;color:#10173f;font-family:Arial,sans-serif;line-height:1.55}header{background:#10173f;color:white;padding:40px 5vw}header p{max-width:850px;color:#d1d9ea}h1{font-size:clamp(28px,4vw,44px);line-height:1.12;margin:12px 0}h2{font-size:25px;line-height:1.25;margin:14px 0}.label{font-size:11px;font-weight:bold;text-transform:uppercase;letter-spacing:.12em;color:#0878b2}.hero-label{color:#69c6fa}.stats{display:flex;gap:18px;flex-wrap:wrap}.stats span{background:#20294f;padding:8px 14px;border-radius:6px}.layout{display:grid;grid-template-columns:270px minmax(0,1fr);gap:28px;max-width:1400px;margin:auto;padding:32px 5vw}aside{align-self:start;position:sticky;top:20px;max-height:90vh;overflow:auto}aside a{display:block;padding:8px 0;text-decoration:none;color:#10173f;font-size:13px;border-bottom:1px solid #dbe2ed}article{background:white;padding:28px;margin-bottom:22px;border:1px solid #dbe2ed;border-radius:10px;scroll-margin-top:20px}.card-top{display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap}a{color:#0878b2}.notice{font-size:13px;background:#f1f5fc;padding:12px;border-left:3px solid #39b2f8}.decision{padding:14px;background:#eef8ff;border-radius:6px;overflow-wrap:anywhere}.decision code{white-space:normal}.decision p{margin:4px 0 0}dl{display:flex;gap:28px;flex-wrap:wrap}dt{font-size:12px;color:#64728a}dd{margin:0;font-size:20px;font-weight:bold}.flags{background:#fff5e7;border-radius:6px;padding:16px 16px 16px 34px;font-size:13px}.flags li+li{margin-top:8px}summary{cursor:pointer;font-weight:bold;padding:14px 0;color:#0878b2}.source-copy{border-top:1px solid #dbe2ed;padding-top:12px;overflow-wrap:anywhere}.source-copy p{margin:0 0 14px}.muted{font-size:12px;color:#64728a}button{padding:9px 12px;border:1px solid #bcc9dc;border-radius:5px;background:white;color:#10173f;cursor:pointer;margin:0 5px 7px 0}button[aria-pressed="true"]{background:#10173f;color:white}a:focus-visible,button:focus-visible,summary:focus-visible{outline:3px solid #39b2f8;outline-offset:3px}[hidden]{display:none!important}@media(max-width:760px){.layout{grid-template-columns:1fr;padding:20px}aside{position:static;max-height:190px;border-bottom:1px solid #bcc9dc}article{padding:20px}header{padding:28px 20px}}
</style></head><body><header><div class="label hero-label">PRIME · local editorial review</div><h1>Finish the content migration.</h1><p>31 captured pages, organized for decisions. This package is excluded from the website build. Opening a page or choosing a filter does not publish content or approve a listing.</p><div class="stats">'''
document += ''.join(f'<span>{counts[c]} {c} candidates</span>' for c in counts)
document += '</div></header><div class="layout"><aside><h2>Pages</h2>' + links + '</aside><main><div aria-label="Content filters">'
document += ''.join(f'<button data-filter="{c}" aria-pressed="{str(c=="all").lower()}">{c.title()}</button>' for c in ['all', 'archive', 'property', 'business', 'template'])
document += '<p id="filter-status" role="status">31 pages shown</p></div>' + ''.join(cards) + '''</main></div><script>
document.querySelectorAll('[data-filter]').forEach(button=>button.addEventListener('click',()=>{
 const selected=button.dataset.filter;
 document.querySelectorAll('[data-filter]').forEach(b=>b.setAttribute('aria-pressed',String(b===button)));
 document.querySelectorAll('[data-category]').forEach(e=>{e.hidden=selected!=='all'&&e.dataset.category!==selected});
 document.querySelector('#filter-status').textContent=document.querySelectorAll('article:not([hidden])').length+' pages shown';
}));
</script></body></html>'''
(OUTPUT / 'PRIME-Content-Migration-Review.html').write_text(document)
print(json.dumps({'pages': len(records), 'categories': counts, 'flags': sum(len(r['flags']) for r in records), 'publicationApprovals': 0}))
