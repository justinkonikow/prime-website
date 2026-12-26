# PRIME replacement website

This is an isolated replacement candidate recovered from the Claude Design preview. The production domain has not been activated or changed. The local preview is http://127.0.0.1:5184.

## Run

Requires Node.js 22 or newer. Run `npm ci`, `npm run build`, then `npm start`. Build regenerates src/main.jsx from the selected source modules. Tests: `npm test`. Prototype checks: `npm run smoke` (set `SMOKE_BASE_URL` to point it at another origin; `SMOKE_BASE` is still accepted).

## Valuation preview flags

These query flags render the home valuation form without sending a lead. A real submit ignores them and still posts only when the visitor completes the form with no preview flag.

- `?preview=contact` shows step 2.
- `?preview=session` shows step 2 with the 3 to 12 month timeline selected.
- `?preview=soon`, `?preview=plan`, and `?preview=curious` show that thank-you.
- `?preview=thanks` shows the just curious thank-you.
- `?preview=thanks&timeline=soon`, `?preview=thanks&timeline=plan`, and `?preview=thanks&timeline=curious` are aliases for `?preview=soon`, `?preview=plan`, and `?preview=curious`.

Supply server settings through the hosting environment or Node’s `--env-file` option. Never put credentials in public files or frontend build variables. The server does not load .env automatically.

Required settings: FUB_API_KEY, SMTP_HOST, SMTP_PORT (587 or 465), SMTP_USER, SMTP_PASS, MAIL_FROM. Notification recipient is fixed to info@primebrokerage.ca. LEAD_DIRECTORY must point to a persistent writable directory. HOST defaults to loopback, PORT to 5184. NODE_ENV=production serves dist. PRIME_TEST_MODE=1 disables external sends and labels confirmations. PRIME_PUBLIC=1 allows indexing only after production approval.

## Verified connections and lead behavior

On October 9, 2026, existing FUB and SMTP credentials authenticated. Controlled website and HTTP inquiries were accepted by FUB, assigned to the verified agent, created an owner-assigned task due after 15 minutes, and arrived in the info inbox. The original Website API flow differed from the similarly named email flow and started a buyer plan. The synthetic contact’s plan was paused and its QA tasks completed. No existing customer flow was changed.

The candidate now uses a dedicated source: PRIME Website Replacement, flow 172, verified with No action plan. The direct API chooses active, unpaused agents and creates the follow-up task. General/buyer/rental/investor/showing inquiries go to Alex Bejenaru; seller/valuation and recruiting go to Justin Konikow; farm/land intake goes to Ryan McLean. An eligible requested agent takes precedence. Confirm land/recruiting business ownership before launch. Existing contacts retain their owner, verified in a real seller test against an existing synthetic Alex-owned contact. No territory ownership is invented.

The form requires name, email and inquiry-only consent, with CRM/provider sharing disclosed before submission. Optional phone, inquiry purpose, category, area, property, requested agent, page and campaign information are retained. Namespaced tags distinguish context without activating unrelated tag-based marketing plans.

The outbox saves before sending and tracks CRM, email and task acceptance separately. Retries do not repeat an accepted channel. Repeated identical submissions inside five minutes share one receipt. Missing configuration returns 503; pending delivery returns 202 with a truthful queued message. Ambiguous CRM matches and archived sources require manual review. Queued requests recover on startup and retry every 30 seconds with backoff. Provider acceptance followed by a process crash before persistence can repeat a provider event or message; exactly-once external delivery is not promised.

Completed form content is removed from the running outbox after its five-minute duplicate window, and remaining receipts retire after thirty days. Pending content is retained for retry/review. CRM and email copies have their own retention requirements. Malformed saved records are preserved for review and do not block recovery of other inquiries. Retention also runs while provider configuration is unavailable. A fresh-process restart test verifies channel recovery with mocked providers. Monitor /api/health queue.pending, queue.needsReview and queue.corrupt; /api/ready returns 503 unless delivery is configured, test mode is off and storage passes a write/rename/read/delete round trip. This is operational lead-processing readiness, not site launch approval or proof of durable hosting. Configuration status alone does not prove inbox delivery. Never forward the notification copy to a lead ingestion address.

## Hosting

Use one Node server instance with a persistent volume. Do not use multiple replicas with this file outbox. The Dockerfile prepares that model and excludes credentials/data from its build context; Docker is unavailable locally, so the container itself has not been built or tested. Native production Node serving has been tested.

Uploading dist alone to Cloudflare Pages or Vercel will not deploy the APIs or queue. A serverless implementation needs durable external storage and a scheduled retry worker. Vercel account access exists, but no usable existing durable database was found in the inspected projects. Cloudflare CLI authentication is unavailable. Local fresh-process restart recovery passes. Production-volume persistence, hosting and hosted CRM/inbox smoke tests remain required.

## Outstanding launch requirements

- Listing coverage and display permission: the recovered public TRREB proxy returns live records from other brokerages, no PRIME office matches, and no coordinates in the sampled records. This cannot be treated as complete PRIME coverage or proof of licensed display rights. Obtain the correct licensed feed or integrate the existing IDX Broker service on approved terms. Do not scrape MLS/member portals.
- Current registered brokerage name and agent names/roles: roster now mirrors the 20 profiles linked by the current public team page; owner/registration-record confirmation is still required. The joint Justin/Shannon card now attributes the Broker of Record role to Shannon, as indicated in the recovered roster source, rather than Justin. Confirm this explicitly.
- Content migration: 85 current legacy URLs are inventoried, including 28 custom property/project pages. All 28 property/project pages and three overview/business pages have been captured into unpublished content/legacy-*-review.json manifests by scripts/capture-legacy-content.py. Two property records are templates. Drafts are excluded from dist and return 404. Availability, content permissions and final archive/redirect handling remain unresolved. Four published articles and their media are preserved. Legacy utility/test/template pages must be intentionally retired rather than presented as missing business content.
- Privacy notice and advertising: preview notice now describes the actual CRM/email/queue behavior; unsupported availability, compensation, quote, founding-year and reach claims were removed. Mock property and sold-stat arrays are removed from the active build. Missing numeric fields display as missing rather than zero; area is not labelled square feet without reported units. Brokerage/provider advertising terms and policy wording need business/legal review against the actual deployment and feed agreement.
- Final hosted functional, accessibility and browser/device checks: local behavior is verified, including 43 automated checks and 17 HTTP routes. Recheck final migrated content, final hosting and final data before activation. Do not certify full compliance from these checks alone.

Read outputs/PRIME-Website-Launch-Progress-2026-10-09.md in the parent workspace for the current evidence and follow-up priorities.

## Content routes

Build regenerates lib/site-routes.json from the roster, community directory and migrated articles. Both frontend and production server use it to reject unknown finite content routes. The XML sitemap includes these pages and PRIME Life; /sitemap redirects to /sitemap.xml. Listing availability is still resolved through the live provider. A credential-free production HTTP test checks sitemap destinations, missing pages and old article redirects without submitting inquiries.

October 10 browser regression: all 20 roster profiles passed at 1280×900 and 390×844, including photos, email links, overflow and keyboard focus restoration. Agent inquiry opens with the intended subject, name focus and unchecked consent; closing returns focus. No live lead submissions were needed. Registered names/roles still require owner confirmation.

Search response handling: browser/API share page bounds 1–400. Malformed provider payloads raise an error rather than empty-state success; unusable totals remain unknown. Deleted city markers are excluded from search and detail responses. Live London page 1/2 returned 24 records each without overlapping keys in the October 10 browser check; this does not prove complete licensed coverage.

## Preparing a native review release

After building, run node scripts/package-release.mjs with a new absolute destination outside this checkout. The script copies only runtime files, built assets and article data, rejects symlinks, and records file hashes. The October 10 release was installed and started independently, serving all 98 supporting built assets. Hosted volume durability, real hosted lead delivery and business/data approvals remain outstanding. See the parent outputs/PRIME-Website-Deployment-Handoff-2026-10-10.md for the concrete handoff.

Preview indexing: responses carry X-Robots-Tag: noindex, nofollow until PRIME_PUBLIC=1; APIs always retain it. robots.txt also disallows preview crawling. The current native package is release-2026-10-11-r5; the first package remains a prior snapshot. These controls do not constitute launch approval or guarantee removal of already indexed URLs.

Property context: Farm & Land subtypes take precedence over generic Commercial type so land showing inquiries reach the intended rural/land intake. Ordinary commercial and recreational properties retain their category. A credential-free browser test on a real Commercial/Land record saved the expected farm context and Ryan routing without external sends. Farm/land ownership still needs business confirmation.

## Editorial migration review

Run `python3 scripts/prepare-content-review.py` to build a browsable local review of the 31 captured legacy pages. Output goes to the parent workspace outputs directory, outside public/dist and the native release. Source snapshots remain unchanged; each review record includes its source hash and pending migration proposal. The script loads content/legacy-verifications.json for recorded follow-up evidence, including the corroborated four-bedroom count at 49 Gill Road. This does not authorize publishing historical prices, agent affiliations or listing content. Regeneration resets review decisions to pending; preserve owner-approved decisions in a separate approved workflow before publication.

### November 6 local consumer-storage repair (not deployed)

Consumer account transactions now use `accounts.json.lock` to coordinate the website and trusted operator closure commands. A two-second wait ends in503 if the lock remains; a crash hold is never removed automatically. Establish that no writer is active and preserve/reconcile the records before any separately authorized operator recovery. Do not delete the store, restore old credentials/sessions or repeat a closure/invitation blindly. This local repair is not included in the immutable pending R59 package. External intake delivery and actual quiesced backups retain their existing operating holds.


### November 19 — Email Manager optional Deals staging (not released)

The shared property ContactModal now has an optional unchecked Deals checkbox, and lib/leads.mjs stores that explicit request separately from enquiry delivery through lib/newsletter-request.mjs. New requests are held/requested_not_confirmed; there is NO Mailchimp delivery consumer enabled by this patch. No subscription, confirmation or welcome is claimed. Production publication is blocked until Email Manager verifies modern welcome controls, the actual current-site placement/deployment owner accepts this candidate, and controlled live acceptance/restoration pass. Do not ship this capture-only stage as a working newsletter enrollment route or cut over the existing website for it. Existing inquiry owner/contact/note handling remains; unresolved requests survive ordinary receipt cleanup and remain visible in queueSummary.newsletterRequestsPending.

47 focused local tests pass, including10newsletter tests; actual shared form/submitInquiry/acceptLead exercised through isolated localhost review with3UI submissions,2inquiry receipts/1newsletter request and0external provider writes. Process-restart duplicate proof passed. This is local evidence, not actual CRM/email delivery. Exact evidence, source hashes and rollback: existing Mailchimp implementation folder private/optin-growth-20261119-owner-001. All five main purposes stay independent; public general signup remains https://eepurl.com/gJG44v . No changes to live PRIME sites or independent primefarms.ca.

November19 release continuation: owner explicitly authorized scoped signup publication; it remains UNPUBLISHED. Fixed enquiry fingerprint rollover losing a held newsletter request after five minutes: preserve the old receipt before replacement, refuse conflicting historical receipt content, retain it through ordinary redaction. Internal notification now describes affirmative Deals separately and never claims confirmation. 50 focused local tests pass (3 new); no provider delivery consumer, actual public-site installation or remote acceptance added. Cross-worker atomicity remains unestablished beyond the existing locking model. Existing private Render prototype is not public WordPress. Exact owned backups/diff/rollback: existing Mailchimp implementation private/optin-release-20261119-owner-002.

November19 afternoon continuation (local source only): `lib/receipt-lock.mjs` now serializes the same saved enquiry across separate Node processes sharing one persistent POSIX filesystem. The lock is exclusive and synced before delivery; duplicate workers re-read the saved receipt instead of repeating accepted CRM, email or follow-up channels. A checked Deals request survives a simultaneous unchecked submission. This does not coordinate hosts with separate storage or establish exactly-once provider acceptance after an uncertain network response.

Locks never expire automatically. A busy or replaced lock is reported separately from corrupt JSON and included in existing recovery manual-review counts. After a hard exit, retain the receipt, lock and provider claims; verify the old worker is stopped, back up the exact files and reconcile provider acceptance before any operator-approved recovery. Never clear locks just because they are old or delete Commercial channel claims to make a retry run. Commercial recovery can have both an outer operation lock and this per-receipt lock; releasing the outer lock alone does not authorize replay. Six new tests include real simultaneous child processes and lock ownership/failure cases. Production publication, guarded newsletter delivery consumer, actual public placement and live acceptance/restoration are still outstanding. Evidence and owned-hunk rollback: existing Mailchimp implementation `private/optin-creation-lock-20261119-20utc-001`.


### November 20 — newsletter delivery orchestration core (local only)

`lib/newsletter-delivery.mjs` can process one saved request under the existing exclusive receipt lock. It requires three explicit injected functions: current welcome-control authorization, the existing guarded provider adapter, and independent provider readback. Missing functions leave it disabled. Only the three exact authorized owner inboxes and a fresh request-bound owner-acceptance permit are supported; production mode is rejected. The permit expires within 60 seconds and is rechecked after durable claim persistence. Permission does not override the subscriber suppression guard.

Before any injected provider operation, the claim is durably synced. A surviving claim, thrown provider operation, failed independent readback or unknown result is held for manual reconciliation; there is no automatic resend. Pending provider membership is recorded as pending confirmation, never as welcome or CRM proof. Original request, enquiry evidence and held flags remain intact. No provider credentials, endpoint, scheduler, production enable switch, CRM operation or deployed site was added.

**The guarded Mailchimp adapter is still unwired.** It must reuse the current all-nine-audience/complete-note/local-hold/newer-choice protections before every permitted operation; this core does not implement or certify that adapter. Public-site placement, current modern welcome controls, authorized real confirmation/welcome/CRM/repeat/negative tests and restoration remain open. The private replacement website is not the public WordPress site. Evidence and owned-file rollback: existing migration implementation `private/newsletter-delivery-core-20261120-20utc-001`.


### November 20 — existing Mailchimp backend adapter connected locally

`lib/mailchimp-delivery-adapter.mjs` now connects the durable runner to the existing reviewed Mailchimp runtime through `connectMailchimpNewsletter({runtime, holdsPath, authorize})`. Supply the actual runtime module from the existing backend; no runtime source copy, credential file, dependency installation or environment mutation is performed. Its list/topic/interest must already match Deals on the main audience. The adapter reuses the current nine-audience/complete-note/archive/pause guard, reads and validates the existing local review-hold ledger on each guarded attempt, refuses newer recorded removals or changes during the guard, sends no names/tags or other topic selection, and independently checks protected subscriber fields afterward. Missing welcome authorization keeps the connected runner disabled. Production mode remains unsupported in the owner-test runner.

Real authenticated GET-only acceptance used the existing runtime and this adapter: exact authorized Gmail, all nine audiences/full available notes,18GETs, subscribed Deals no-op, independent full-record equality,0mutation attempts/remote writes/emails. It also verified that missing welcome authorization disables the connected runner. This proves a backend connection and existing-owner no-op, not new DOI/welcome/CRM delivery or deployment. The public form is still not installed on WordPress; the private prototype was not launched. Existing runtime source and credentials remain in place. Actual approved public integration needs packaging in its existing host and current welcome-control authorization plus live acceptance/restoration; no automatic queue drain was enabled.

Evidence and owned-file rollback: existing implementation `private/mailchimp-adapter-20261120-owner-001`.


### November 21 — archived-history creation safeguard

Current modern welcome/CRM-route access has been verified. A separate creation risk remains: legacy member404 does not prove no hidden archived main profile. The connected adapter now stops before the runtime's POST branch whenever the main member is absent. This prevents reactivating historical fields/tags as if the identity were new; current first-time delivery remains held until authoritative history/create safety is implemented and accepted. Existing-subscriber guarded no-op behavior remains. The older November20 private bundle is marked superseded; rebuilt current private candidate is in `welcome-access-recovered-20261121-owner-001`.22focused/279currentfulltests pass. No deployment/publication or provider mutation. Preserve concurrent website work; reverse only owned adapter/test hunks after comparing hashes.
