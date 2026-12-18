# PRIME website snapshot — technical brief

Snapshot date: 2026-12-05 (America/Toronto). Source is Justin Konikow's Mac checkout at `~/Documents/ChatGPT/PRIME MARKETING/work/prime-website` (latest source mtime 2026-12-03 07:38). The box review copy was refreshed for a stale `src/main.jsx` and for missing `.env.example` and `data-old-pages.json`. This is an isolated replacement candidate. The public site https://www.primebrokerage.ca has not been cut over. A private test host has been used at https://prototype.primebrokerage.ca. Do not bind or cut over the public domain.

Approved direction: import this tree into a new **private** GitHub repo, keep the lead-routing and VOW/sold-data backend, and rebuild the frontend in Next.js (SSR, proper listing/agent pages, structured data). First visible milestone is a HouseSigma-style sold search. Launch only when Justin says go, and only after the TRREB display-permission decision.

## Stack

- Node.js 22+ (Dockerfile uses `node:22`; `render.review.yaml` records Node 24 on the review host). ESM (`"type": "module"`).
- React 18.3 + Vite 6 (dev middleware) + esbuild (`scripts/build.mjs`) for the production bundle.
- Custom `http` server in `server.mjs` — not Next.js, no SSR. The UI is a client-rendered SPA.
- nodemailer for transactional email.
- Follow Up Boss (FUB) for CRM lead intake.
- TRREB / AMPRE VOW OData feed at `https://query.ampre.ca/odata` (Bearer `TREB_VOW_TOKEN`).
- Optional Mailchimp adapter for a guarded "Deals" newsletter path (not required to run the site).
- Intended hosting: one Render Node web service + a persistent disk. File-based lead/portal outboxes are **not** safe across multiple replicas. Cloudflare Pages / Vercel static upload will not run the APIs or queues. `cloudflare-review/` is a leftover worker sketch, not the running backend.
- There is **no git history** in the original checkout.

## How to build and test

```bash
npm ci
npm test          # node --test tests/*.test.mjs
npm run build     # regenerates src/main.jsx and lib/site-routes.json; writes dist/
npm start         # NODE_ENV=production node server.mjs
```

`npm run dev` (or `node server.mjs` without production) serves via Vite middleware. Default listen is `127.0.0.1:5184` (`HOST` / `PORT`).

The server does **not** autoload `.env`. Supply variables through the hosting environment or Node's `--env-file`. Never put credentials in public files or frontend build variables. A names-only `.env.example` is in the project root.

`src/main.jsx` is a generated 230 KB bundle of the selected source modules. `npm run build` overwrites it. The original Claude Design `index.html` loads Leaflet from `public/assets/` plus `/src/main.jsx`. A 3 MB Babel standalone bundle and the React development copies were **omitted** from this snapshot as vendored artifacts; they are not needed for `npm run build` / `npm start`.

This snapshot also has no `node_modules/` or `dist/`. After `npm ci && npm test && npm run build`, tests should be run again in a clean checkout to confirm.

## Folder map

| Path | What it is |
| --- | --- |
| `server.mjs` | HTTP server: static/SPA, `/api/listings`, `/api/listing/:id`, `/api/leads`, health/ready, robots, generated `/sitemap.xml`, portal/member mounts |
| `src/` | React UI (`App.jsx`, `PortalSoldSearch.jsx`, `MemberWorkspace.jsx`, request helpers). `src/legacy/` is the Claude Design page set (hard to maintain; replace in the Next.js rebuild) |
| `lib/` | Backend worth keeping: FUB leads, VOW client/data/policy/http/accounts, listings, mail transport, storage/outbox, portal intake, Mailchimp adapter, commercial-inquiry pipeline |
| `lib/site-routes.json` | Regenerated at build from roster, communities, and migrated articles |
| `scripts/` | Build, release packaging, hosted/VOW/portal checks, legacy content capture (`scripts/capture-legacy-content.py` expects sibling `prime-website-review` sitemaps; copies are now in `docs/legacy-sitemaps/`) |
| `tests/` | 53 files, ~305 `node:test` cases. Fixtures in `tests/fixtures/` (including synthetic sold JSON and a receipt worker). Uses placeholder secrets such as `synthetic` / `local-mock` only |
| `content/` | Unpublished legacy migration manifests (`legacy-*-review.json`, `legacy-migration-plan.json`). Drafts are excluded from dist and should 404 until approved |
| `data-old-pages.json` | WordPress REST export of old public pages (migration source, not a lead file) |
| `docs/legacy-sitemaps/` | Captured public sitemaps from 2026-10-09: `page`, `post`, `aios-listings`, `aios-agents`, plus `old-sitemap.xml` (index) |
| `docs/legacy-url-inventory.txt` | 84 unique legacy public URLs from those sitemaps. README launch notes say 85; treat utility/test/template paths as items to retire or redirect, not as missing business pages |
| `public/` | Shared agent photos, logos, fonts, Leaflet, `blog.json`, `privacy.json`, article images. Some article photos are withheld pending usage-rights review (`scripts/withheld-content.mjs`) |
| `qa/` | Local QA HTML samples |
| `review/exeter-sign/` | Isolated Exeter sign lead-plan experiment; not production |
| `render.review.yaml` | Deployment reference only (not a live `render.yaml`). Review flags start disabled; no secrets committed |
| `Dockerfile` | Single-instance Node + `LEAD_DIRECTORY` volume |

## Backend pieces to keep

### Follow Up Boss lead routing (`lib/leads.mjs` and the outbox/retry stack)

- Dedicated FUB source: **PRIME Website Replacement**, flow **172**, no action plan. Do not reuse the old Website API flow (that one started a buyer plan).
- Default owners: general / buyer / rental / investor / showing → **Alex Bejenaru**; seller / valuation / recruiting → **Justin Konikow**; farm / land (non-recruiting) → **Ryan McLean**. An eligible requested agent takes precedence. Existing contacts keep their owner.
- Confirm land and recruiting business ownership with Justin before launch.
- Form requires name, email, and inquiry-only consent (CRM/provider sharing disclosed). Outbox saves before send; CRM, email, and task acceptance are tracked separately; retries do not repeat an accepted channel; identical submissions inside five minutes share one receipt. Missing config returns 503; pending delivery returns 202. Recovery on startup and every 30s. Exactly-once external delivery is **not** promised.
- Notification recipient is fixed to `info@primebrokerage.ca`. Never forward the notification copy to a lead-ingestion address.
- Monitor `/api/health` (`queue.pending`, `queue.needsReview`, `queue.corrupt`). `/api/ready` is operational readiness, not launch approval.

### VOW sold data and compliance (`lib/vow-client.mjs`, `vow-data.mjs`, `vow-member-policy.mjs`, `vow-http.mjs`, `vow-accounts.mjs`)

- Live sold search is gated by `VOW_CONSUMER_DISPLAY_APPROVED=1` (consumer) and a separate member-display approval. Portal/member enrollment has many additional approval flags and isolated directories (see `.env.example`).
- Mapping rules: never invent a missing sold price, date, or other sold field; never treat a missing seller opt-out / display permission as consent; always keep required listing-brokerage attribution; missing numeric fields stay missing (do not coerce to zero); do not label area as square feet without reported units.
- Results are not "complete inventory." Count metadata from the provider is not displayable inventory.
- Do not scrape MLS or member portals. Licensed display rights for IDX / VOW / other-brokerage listings are still an open business/legal decision and block public launch.

### Env var names

All runtime names (no values) are listed in `.env.example`. Required to process real leads: `FUB_API_KEY`, `SMTP_HOST`, `SMTP_PORT` (587 or 465), `SMTP_USER`, `SMTP_PASS`, `MAIL_FROM`, plus a persistent `LEAD_DIRECTORY`. VOW sold search also needs `TREB_VOW_TOKEN` (and usually default `TREB_VOW_BASE_URL=https://query.ampre.ca/odata`). `PRIME_TEST_MODE=1` disables external sends. `PRIME_PUBLIC=1` is the only flag that allows robots indexing.

Test-only vars (not in `.env.example`): `PRIME_RECEIPT_TEST_DIRECTORY`, `PRIME_RECEIPT_TEST_CHECKED`, `TEST_DIRECTORY`, `TEST_SESSION`. A legacy Cloudflare comment in `src/legacy/ampre.jsx` mentions `AMPRE_TOKEN`; the running server uses `TREB_VOW_TOKEN`.

## Known issues (from the 2026-12-05 audit)

- **Frontend quality:** leftover Claude Design files, difficult to maintain. Rebuild in Next.js rather than extending `src/legacy/`.
- **SEO:** pages render in the browser; no meaningful SSR or structured data. Search engines get thin content. The generated `/sitemap.xml` only lists finite content routes plus a fixed shell of marketing pages (not live listings).
- **Sold search is underpowered:** a 90-day London search returned only 24 results — this sold search is the main reason for the new site. Temporary approved agent access to sold search was set to expire 2026-12-05 around 19:19 America/Toronto; it may already be blocked.
- **Listing coverage / display permission (launch gate):** a recovered public TRREB proxy returned live records from other brokerages, no PRIME office matches, and no coordinates in the sampled records. That is not complete PRIME coverage and not proof of licensed display rights. Obtain the correct licensed feed or integrate the existing IDX Broker service on approved terms.
- **Roster / titles:** 20 public team profiles are mirrored; owner/registration confirmation still required. The joint Justin/Shannon card attributes Broker of Record to Shannon in the recovered source — confirm explicitly.
- **Content migration:** legacy URLs are inventoried in `docs/legacy-url-inventory.txt` and captured into unpublished `content/legacy-*-review.json` manifests. Availability, permissions, and archive/redirect handling remain unresolved. Four published articles and media are preserved. Two property records are templates.
- **No version history** in the original tree. First step of the approved plan is a private repo with preview links per change.
- **Hosting:** one Node instance + persistent volume; production-volume persistence and hosted CRM/inbox smoke tests remain outstanding. Docker image was not built/tested on the author's Mac.
- **Privacy / advertising copy** needs business/legal review against the actual deployment and feed agreement.
- **Effort drift:** substantial Mailchimp safeguard work is in-tree but is not the launch priority.
- **Open business decisions** that should be presented as one-page recommendations, not re-litigated in code: listing display permission, team titles, client/portal access model.

## Constraints for this import

- Keep FUB routing and VOW compliance behavior unless Justin approves a change.
- Do not include, commit, or request production secrets, lead JSON, portal account stores, or member-scope files. Those were excluded from this zip.
- Do not scrape MLS. Do not activate `PRIME_PUBLIC=1` or consumer VOW display without explicit approval.
- Public production stays untouched until Justin authorizes launch.
