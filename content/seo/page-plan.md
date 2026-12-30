# PRIME Real Estate Brokerage: Market by Asset Class SEO Page Plan

Prepared Dec 8, 2026 (ET) for the team building the new PRIME website (Prime Website bot). Status: requirements for review. Nothing on any live site was changed in producing this plan.

Related files: `/workspace/prime-seo/redirect-map.csv` (301 map), `/workspace/prime-seo/page-table.csv` (section 2 table), `/workspace/prime-seo/keyword-tracking.csv` (primary keywords for the monthly ranking report).

## 0. Summary

- **Architecture.** Community pages live on `www.primebrokerage.ca` at the root: `/{community}/` is the hub, and `/{community}/{asset-class}/` holds the four asset classes (`residential`, `waterfront`, `vacant-land`, `commercial`). Four asset class hubs sit above them: `/residential/`, `/waterfront/`, `/vacant-land/`, `/commercial/`. Farms is a future placeholder only (`/farms/`, on hold).
- **Scale.** 83 planned SEO pages plus the Farms placeholder: P1 25, P2 36, P3 22, Hold 1. Another 16 supporting page types (listing search, listing and project templates, agent profiles, service pages) carry over: P1 3, P2 8, P3 5. Priorities across all 99 prioritized rows: P1 28, P2 44, P3 27.
- **Consolidation.** Fold `commercial.primebrokerage.ca` into `/commercial/` and fold `longpointliving.ca` into `/long-point/`, both at the new-site cutover, using permanent 301s. Keep `justinkonikow.com` separate as the personal brand site. Reasoning in section 1.4.
- **Redirects.** 141 current URLs on the three PRIME sites are mapped: 108 need a 301, 30 keep the same URL, 3 return 410. Another 16 community and search URLs on the third party `primebrokerage.idxbroker.com` host cannot be redirected by PRIME and need a link and dashboard action instead (section 4).
- **Biggest findings that shape the plan.**
  1. `longpointliving.ca` is a client rendered single page app. All 5 of its URLs return the same title, description and a canonical pointing at the home page, with no H1 in the HTML. Google sees one page. The new site must never repeat this.
  2. The prototype (`prototype.primebrokerage.ca`) sitemap uses `/communities/{slug}` with 14 communities and no trailing slashes. It is missing Lambton Shores, Port Franks, Huron County, Long Point, Port Stanley, Elgin County and Middlesex County, which the footprint says it needs. Section 1.2 lists the changes to ask for.
  3. The only real search demand data is on `commercial.primebrokerage.ca` and `longpointliving.ca`. `primebrokerage.ca` and `justinkonikow.com` are not verified in Search Console, so keyword volume for the lakeshore markets is estimated, not measured. Re-rank priorities once those two properties have 30 days of data.

**Volume convention.** Any volume or demand figure is marked estimated unless it comes from Google Search Console (GSC). Where this plan cites GSC, it names the property and window. Impressions are not search volume; they are what Google showed PRIME.

## 1. Site architecture

### 1.1 URL model

```
www.primebrokerage.ca/
  /communities/                         index of all community hubs
  /{community}/                         community hub        e.g. /grand-bend/
  /{community}/residential/             community x asset    e.g. /grand-bend/residential/
  /{community}/waterfront/              cottage and waterfront
  /{community}/vacant-land/
  /{community}/commercial/
  /residential/   /waterfront/   /vacant-land/   /commercial/    asset class hubs
  /commercial/sell|buy|leasing|industrial|land-development|properties|guides/   commercial service pages
  /listings/{slug}/   /new-development/{slug}/   /agents/{slug}/
  /farms/                               PLACEHOLDER ONLY (on hold)
```

Rules:

1. One URL per concept, lowercase, hyphenated, trailing slash, `https://www.primebrokerage.ca` as the single canonical host. `primebrokerage.ca` and `http` 301 to it (this already happens today).
2. A community x asset class page is only created and only submitted in a sitemap when it passes the launch gate in section 2.7. Pages that fail the gate do not exist (404), they are not noindexed placeholders. This keeps the site free of thin pages.
3. The community slug is the place people search for, not an internal region. County hubs (`/huron-county/`, `/elgin-county/`, `/middlesex-county/`, `/oxford-county/`, `/perth-county/`, `/norfolk-county/`) exist where the commercial site already has a county page or the footprint is county wide. Towns sit under their own slug, not nested under counties, so URLs stay short and stable if municipal boundaries change.
4. Asset class names in URLs: `residential`, `waterfront` (page title says "cottages and waterfront"), `vacant-land`, `commercial`. These are fixed; do not rename per community.
5. Listing pages are `/listings/{slug}/` and project pages `/new-development/{slug}/`. They are children of search, not of communities, but each links up to its community x asset class page.

### 1.2 Decisions the new-site team needs to take (prototype differences)

The prototype sitemap was read on Dec 8. It is correctly `noindex` and `Disallow: /`.

| Item | Prototype today | This plan | Action |
|---|---|---|---|
| Community URL shape | `/communities/grand-bend` | `/grand-bend/` and `/grand-bend/waterfront/` | Move community hubs to the root. Keep `/communities/` as the index. If the router cannot support root slugs, the fallback is `/communities/{community}/{asset-class}/`; the redirect map then needs its targets rewritten (one find and replace) |
| Trailing slash | none | trailing slash | Enforce one form with a 301. All 116 current main site URLs already end in a slash, so this avoids churn |
| Communities listed | london, grand-bend, lucan, exeter, ailsa-craig, ilderton, sarnia, st-thomas, bayfield, chatham, woodstock, norfolk-county, oxford-county, perth-county | adds lambton-shores, port-franks, huron-county, long-point, port-stanley, elgin-county, middlesex-county; renames chatham to chatham-kent; folds woodstock into oxford-county | Add the missing seven. They carry the P1 lakeshore pages |
| Asset class pages | none | 40 community x asset class pages plus 4 hubs | New templates (section 2.6) |
| Blog | `/blog/{slug}` | same | Keep |
| Meta, H1, alt, Open Graph | no H1 in static HTML on the home page, 23 of 23 images without alt, no Open Graph tags | required on every page | Sections 3.2 and 3.8 |

### 1.3 Geography: what the footprint actually supports

Markets are derived from what the sites and data show, not assumed. Evidence:

| Community | Evidence found | Role |
|---|---|---|
| Grand Bend | Four listing and project pages on primebrokerage.ca (including the South of Main development), the `/grand-bend-real-estate-agent` area page on justinkonikow.com, the audit grid | Full matrix, P1 |
| Lambton Shores | IDX Broker community page, `/lambton-shores-real-estate-agent` area page on justinkonikow.com, audit grid | Municipal hub plus matrix, P1 hub |
| Port Franks | One sold listing on primebrokerage.ca, no other page | Hub plus 3 asset pages, P2 |
| Bayfield | New development listing (For Sale), Huron County area page names Bayfield | Hub plus matrix, P1 hub and waterfront |
| Huron County | IDX page, area page, `commercial.primebrokerage.ca/markets/huron-county`, sold listing at Port Albert | County hub plus matrix |
| Exeter | Area page on justinkonikow.com mentions commercial premises in Exeter, in the prototype `/communities/` list | Hub plus 3 asset pages, P2 |
| Long Point and Port Rowan (Norfolk County) | `longpointliving.ca` (BB Ranch Estates, Port Rowan), Norfolk County page, `commercial.../markets/norfolk-county`, GSC data | Full matrix except commercial, P1 |
| London and Middlesex County | 7 listings (5 London, Komoka, Dorchester, Middlesex Centre), project pages (Lambeth, Parkhill, Lucan), the Justin Konikow page states London is a primary market, commercial gap | London P1, Middlesex P2 |
| Sarnia and Lambton County | IDX page, commercial market page, parent guide on the main site | P2 hub and commercial |
| St. Thomas, Port Stanley, Elgin County | Sold listing and two development projects (Port Stanley), commercial market page | P2 |
| Oxford County (Woodstock), Perth County | IDX pages, commercial market pages | P2 and P3 |
| Chatham-Kent | An area page on justinkonikow.com only; no listings or IDX page found | P3 hub only |
| Lucan, Ilderton, Ailsa Craig | In the prototype community list; Lucan has a development project | P3 hubs only |

Not in the plan until confirmed (no evidence on any PRIME site or in GSC): Forest, Thedford, Arkona, Goderich, Port Dover, Simcoe, Delhi, Komoka, Dorchester, Lambeth and Parkhill as their own hubs. Komoka, Dorchester, Lambeth and Parkhill have sold or project pages that map into Middlesex County or London for now. Default (decided in review, Dec 8, 2026): Ipperwash and any town with no listings stay in the plan as P3 and are not written now. Add them as hubs only after a listing or a mandate exists there. Ipperwash is described in one line on the Lambton Shores hub and has no page of its own. Farms: placeholder only.

### 1.4 Should `commercial.primebrokerage.ca` and `longpointliving.ca` consolidate onto the main domain?

**Recommendation: yes for both, at the new-site cutover, not before. No for justinkonikow.com.**

**commercial.primebrokerage.ca to `www.primebrokerage.ca/commercial/`**

- Google treats a subdomain as a separate site for most ranking signals. The main domain has the authority and the traffic (6,642 organic sessions in the last 12 months per GA4); the subdomain has 3 clicks and 617 impressions after 4 weeks (the Search Console sitemap report shows 0 of 20 URLs indexed, but URL Inspection shows the home page as indexed, so treat that count as unreliable). There is almost no equity to lose and meaningful equity to gain.
- The main site's current `/commercial/` page is a copy canonicalised to the subdomain, so today the strongest domain actively sends its commercial relevance elsewhere.
- Commercial is a core asset class in this plan. Commercial community pages (`/london/commercial/`, `/huron-county/commercial/`) must sit next to residential, waterfront and land pages on the same domain to share internal links and breadcrumbs.
- Mechanics: 20 page-level 301s, host to path (no Change of Address tool exists for subdomain moves, so rely on 301s, new sitemaps, and a kept GSC property to watch them). Keep the subdomain DNS and redirects for at least 24 months.
- Brand: "PRIME Commercial" stays as the section brand inside `/commercial/` (logo, copy, schema `department`), so nothing is lost for the commercial audience.
- Risk and timing: the subdomain is 4 weeks old, so a second reset costs little, but a launch that is still undated means doing two moves would waste effort. Do not migrate early. Until cutover, the current-site fixes (request indexing, internal links from the main site) stand.

**longpointliving.ca to `/long-point/`**

- The site is a client rendered app. Every one of its 5 URLs serves identical HTML with the home page title, description and canonical. Google is currently treating it as essentially one page, and there are no H1 or H2 elements in the static HTML.
- It does hold real value: 258 clicks and 5,890 impressions since Apr 28 (GSC), 90 of 105 query level clicks on brand terms ("bb ranch estates" about 214 impressions at position 2.3, 63 clicks), and the best informational page in the footprint (`/blog/living-in-long-point-ontario`, about 3,000 impressions at position 8.7, 1.8% CTR).
- One domain per brokerage concentrates link equity and gives Long Point the same asset class structure (`/long-point/waterfront/`, `/long-point/vacant-land/`) as the rest of the footprint. The BB Ranch brand page survives as `/long-point/bb-ranch-estates/`, so brand queries still have a destination.
- Mechanics: 5 page-level 301s (cross domain). Use the Search Console Change of Address tool (works for a domain move), keep the domain registered and the redirects live permanently (print, signage and QR codes will keep pointing at it).
- Risk: brand query ranking can dip for a few weeks after a cross domain move. Mitigation: keep the page title and H1 text of the BB Ranch page identical in substance, 301 only, launch the redirects the same day as the new pages go live, and watch GSC daily for two weeks. If the launch is more than about 3 months away, a separate, small current-site fix is worth doing first (server rendered or prerendered pages with unique titles and an H1 each), because the SPA problem costs rankings today. That is outside this document.

**justinkonikow.com: keep separate.** It is the personal brand site, is fast and well marked up (unique titles, one H1 per page, Person and Organization schema), and has 10 area pages. It serves "{area} real estate agent" intent. The new PRIME pages serve "homes for sale", "waterfront", "vacant land" and "commercial" intent, so the two sets do not compete if keyword ownership in section 1.5 is respected. Each area page there should link to the matching PRIME community hub, and PRIME hubs should link to Justin's agent profile at `/agents/justin-konikow/`.

### 1.5 Keyword ownership (prevent cannibalization)

| Query pattern | Owner | Notes |
|---|---|---|
| "{community} real estate" | `/{community}/` hub | One owner each |
| "{community} homes for sale" | `/{community}/residential/` | Where the residential page is not built, the hub also owns it |
| "{community} waterfront", "cottages for sale {community}" | `/{community}/waterfront/` | |
| "{community} vacant land", "lots for sale" | `/{community}/vacant-land/` | |
| "{community} commercial real estate" | `/{community}/commercial/` | `/commercial/` owns only regional and brand queries |
| "{community} real estate agent" | justinkonikow.com area page | Do not target this phrase on PRIME pages |
| "bb ranch estates" | `/long-point/bb-ranch-estates/` | Brand |
| "long point ontario", "living in long point" | `/long-point/living-in-long-point/` | `/long-point/` owns "long point real estate" |
| "commercial real estate london ontario" | `/london/commercial/` | The old subdomain home page ranks (pos 23) for this today; after cutover `/commercial/` links to the London page and the London page takes over |

### 1.6 Internal linking model

Home to asset hub and `/communities/`; asset hub to every community x asset page of that class; community hub to its asset class pages, neighbouring community hubs, and the matching guide; community x asset page to its hub, its siblings, the same asset class in the nearest communities, and the relevant guide. Listing detail pages link up to their community x asset page and breadcrumb. Maximum depth: 3 clicks from the home page for every indexable page. All navigation links are `<a href>` elements present in the server HTML. Hub pages should link to Justin's agent profile in a short contact module (no agent names inside listing content).

### 1.7 Farms (placeholder only)

Farms is on hold. List `/farms/` as a placeholder row: keep the existing URL live with a short holding page, no community x farms pages, no keyword targets, no sitemap expansion. When released, the pattern would be `/{community}/farms/` under the same rules. The prototype and Justin's area pages already mention farms; do not add new copy.

## 2. Page table

Counts: SEO pages (tables 2.1 to 2.5) 83 plus the Farms placeholder: P1 25, P2 36, P3 22, Hold 1. Supporting page types (2.6): P1 3, P2 8, P3 5.

**Column notes.** "est. demand" is a relative tier (Low, Medium, High) that is *estimated* from the size of the market and the audit; it is not search volume. Real volume numbers, where they exist, are GSC impressions quoted in the notes under each table. Intent labels: transactional means the searcher is looking to buy, sell or lease, informational means research.

**Listing data source codes.**

- **D1** MLS listings (residential and cottage classes) via the brokerage's board approved IDX or VOW feed, filtered by community. Today this is the IDX Broker feed on `primebrokerage.idxbroker.com`; the new site uses whichever approved feed the Prime Website bot has integrated. Board and display rules must be confirmed before launch.
- **D2** MLS vacant land class, same feed, filtered by community.
- **D3** MLS commercial class plus PRIME Commercial exclusives held in the CMS.
- **D4** PRIME CMS (exclusive listings, new developments, BB Ranch Estates lots, editorial).
- **D5** Sourced aggregate market statistics (for example from the board or Statistics Canada, with the source named). Default (decided in review): individual sold listings and their prices are not shown on public pages. Aggregate statistics are allowed where the source permits public use.

### 2.1 Asset class hubs

| URL | Page type | Primary keyword | Secondary keywords | Search intent | Priority | Listing data source | Internal links |
|---|---|---|---|---|---|---|---|
| `/residential/` | Asset class hub | homes for sale southwestern ontario (est. demand: High) | houses for sale southwestern ontario; real estate listings london ontario; homes for sale lambton shores; prime real estate brokerage | Transactional: broad browse, route to a community page | P1 | D1 (all communities) | Down: /grand-bend/residential/, /lambton-shores/residential/, /bayfield/residential/, /huron-county/residential/, /long-point/residential/, /port-franks/residential/ (+5 more). Up: /. Sibs: other three asset hubs, /communities/ |
| `/waterfront/` | Asset class hub | lake huron waterfront homes for sale (est. demand: High) | cottages for sale southwestern ontario; lake erie cottages for sale; waterfront property ontario; lakefront homes for sale | Transactional: broad browse, route to a community page | P1 | D1 waterfront/cottage flag (all communities) | Down: /grand-bend/waterfront/, /lambton-shores/waterfront/, /bayfield/waterfront/, /huron-county/waterfront/, /long-point/waterfront/, /port-franks/waterfront/ (+1 more). Up: /. Sibs: other three asset hubs, /communities/ |
| `/vacant-land/` | Asset class hub | vacant land for sale southwestern ontario (est. demand: High) | building lots for sale ontario; waterfront lots for sale ontario; land for sale lambton shores; development land london ontario | Transactional: broad browse, route to a community page | P1 | D2 (all communities) | Down: /grand-bend/vacant-land/, /lambton-shores/vacant-land/, /bayfield/vacant-land/, /huron-county/vacant-land/, /long-point/vacant-land/, /port-franks/vacant-land/ (+3 more). Up: /. Sibs: other three asset hubs, /communities/ |
| `/commercial/` | Asset class hub | commercial real estate southwestern ontario (est. demand: High) | prime commercial real estate; commercial real estate brokerage ontario; commercial property for sale southwestern ontario; industrial real estate ontario | Transactional: broad browse, route to a community page | P1 | D3 (all communities) | Down: /grand-bend/commercial/, /lambton-shores/commercial/, /bayfield/commercial/, /huron-county/commercial/, /long-point/commercial/, /exeter/commercial/ (+7 more). Up: /. Sibs: other three asset hubs, /communities/ |
| `/farms/` | Asset class hub (FUTURE PLACEHOLDER) | n/a (on hold) |  | n/a | HOLD | none | Keep the existing /farms/ URL live as a short holding page. Do not build community x farms pages, do not add to sitemaps beyond the single URL, do not promote. Revisit when Justin releases Farms. |

### 2.2 Commercial section (carried over from commercial.primebrokerage.ca)

| URL | Page type | Primary keyword | Secondary keywords | Search intent | Priority | Listing data source | Internal links |
|---|---|---|---|---|---|---|---|
| `/commercial/sell/` | Commercial service | sell commercial property ontario (est. demand: Low to Medium) | sell commercial building fast ontario (GSC: 7 impr, pos 52); selling commercial real estate (GSC: 1 impr, pos 28); commercial property valuation london | Seller: request a valuation or broker call | P1 | CMS (editorial) | Up: /commercial/. Sibs: other /commercial/ service pages. Down/peer: /london/commercial/, /commercial/properties/ |
| `/commercial/buy/` | Commercial service | buy commercial property london ontario (est. demand: Low to Medium) | commercial property acquisitions; buy commercial building ontario; commercial investment property london | Buyer: acquisition support | P2 | CMS (editorial) | Up: /commercial/. Sibs: other /commercial/ service pages. Down/peer: /london/commercial/, /commercial/properties/ |
| `/commercial/leasing/` | Commercial service | commercial leasing london ontario (est. demand: Low to Medium) | commercial space london ontario (GSC: 1 impr, pos 43); commercial lease southwestern ontario; retail space for lease london | Tenant or landlord: lease a space | P2 | CMS (editorial) | Up: /commercial/. Sibs: other /commercial/ service pages. Down/peer: /london/commercial/, /commercial/properties/ |
| `/commercial/industrial/` | Commercial service | industrial real estate london ontario (est. demand: Low to Medium) | industrial real estate agency (GSC: 12 impr, pos 23.2); industrial real estate brokerage (GSC: 1 impr, pos 55); industrial property for sale london ontario | Business owner: find or sell an industrial building | P2 | CMS (editorial) | Up: /commercial/. Sibs: other /commercial/ service pages. Down/peer: /london/commercial/, /commercial/properties/ |
| `/commercial/land-development/` | Commercial service | commercial development land london ontario (est. demand: Low to Medium) | commercial real estate development (GSC: 4 impr, pos 44); commercial property development (GSC: 4 impr, pos 35.5); commercial land for sale london | Developer: sites and next steps | P2 | CMS (editorial) | Up: /commercial/. Sibs: other /commercial/ service pages. Down/peer: /london/commercial/, /commercial/properties/ |
| `/commercial/properties/` | Commercial search | commercial property for sale london ontario (est. demand: Low to Medium) | commercial properties london ontario; commercial real estate for sale southwestern ontario; commercial listings | Transactional: browse live commercial listings (GSC: 12 impr, pos 23.8 on the old home page) | P1 | D3; PRIME Commercial CMS | Up: /commercial/. Sibs: other /commercial/ service pages. Down/peer: /london/commercial/, /commercial/properties/ |
| `/commercial/southwestern-ontario/` | Commercial regional overview | commercial real estate southwestern ontario (est. demand: Low to Medium) | southwestern ontario commercial property; commercial real estate markets ontario | Research: regional overview | P3 | CMS (editorial) | Up: /commercial/. Sibs: other /commercial/ service pages. Down/peer: /london/commercial/, /commercial/properties/ |
| `/commercial/guides/` | Guide index | commercial real estate guides ontario (est. demand: Low to Medium) | commercial real estate checklist | Research | P3 | CMS (editorial) | Up: /commercial/. Sibs: other /commercial/ service pages. Down/peer: /london/commercial/, /commercial/properties/ |
| `/commercial/guides/commercial-property-sale-preparation/` | Guide | commercial property sale preparation checklist (est. demand: Low to Medium) | how to sell commercial real estate (GSC: 1 impr, pos 25) | Informational | P3 | CMS (editorial) | Up: /commercial/. Sibs: other /commercial/ service pages. Down/peer: /london/commercial/, /commercial/properties/ |
| `/commercial/guides/commercial-acquisition-checklist/` | Guide | commercial property acquisition checklist (est. demand: Low to Medium) | commercial due diligence checklist; buying commercial property checklist | Informational (GSC: 51 impr, pos 5.7 on the old URL, the best commercial page today) | P3 | CMS (editorial) | Up: /commercial/. Sibs: other /commercial/ service pages. Down/peer: /london/commercial/, /commercial/properties/ |
| `/commercial/guides/commercial-lease-comparison/` | Guide | commercial lease comparison checklist (est. demand: Low to Medium) | how to compare commercial leases | Informational | P3 | CMS (editorial) | Up: /commercial/. Sibs: other /commercial/ service pages. Down/peer: /london/commercial/, /commercial/properties/ |
| `/commercial/guides/london-industrial-location/` | Guide | london ontario industrial property location guide (est. demand: Low to Medium) | industrial locations london ontario | Informational | P3 | CMS (editorial) | Up: /commercial/. Sibs: other /commercial/ service pages. Down/peer: /london/commercial/, /commercial/properties/ |

### 2.3 Community hubs

| URL | Page type | Primary keyword | Secondary keywords | Search intent | Priority | Listing data source | Internal links |
|---|---|---|---|---|---|---|---|
| `/grand-bend/` | Community hub | grand bend real estate (est. demand: High) | grand bend homes for sale; grand bend realtor; grand bend real estate market; living in grand bend | Local plus transactional: research the market, then browse listings | P1 | D1 (all classes, community filter) + D5 sold-data module if permitted | Up: /communities/. Down: /grand-bend/residential/, /grand-bend/waterfront/, /grand-bend/vacant-land/, /grand-bend/commercial/. Peers: /port-franks/, /lambton-shores/, /bayfield/. Hubs: /residential/ and the asset hubs that apply |
| `/lambton-shores/` | Community hub | lambton shores real estate (est. demand: Medium) | homes for sale in lambton shores; lambton shores realtor; lambton shores real estate market; living in lambton shores | Local plus transactional: research the market, then browse listings | P1 | D1 (all classes, community filter) + D5 sold-data module if permitted | Up: /communities/. Down: /lambton-shores/residential/, /lambton-shores/waterfront/, /lambton-shores/vacant-land/, /lambton-shores/commercial/. Peers: /grand-bend/, /port-franks/, /sarnia/. Hubs: /residential/ and the asset hubs that apply |
| `/bayfield/` | Community hub | bayfield real estate (est. demand: Medium) | homes for sale in bayfield; bayfield realtor; bayfield real estate market; living in bayfield | Local plus transactional: research the market, then browse listings | P1 | D1 (all classes, community filter) + D5 sold-data module if permitted | Up: /communities/. Down: /bayfield/residential/, /bayfield/waterfront/, /bayfield/vacant-land/, /bayfield/commercial/. Peers: /grand-bend/, /huron-county/, /exeter/. Hubs: /residential/ and the asset hubs that apply |
| `/huron-county/` | Community hub | huron county real estate (est. demand: Medium) | huron county homes for sale; huron county realtor; huron county real estate listings; huron county real estate market | Local plus transactional: research the market, then browse listings | P1 | D1 (all classes, community filter) + D5 sold-data module if permitted | Up: /communities/. Down: /huron-county/residential/, /huron-county/waterfront/, /huron-county/vacant-land/, /huron-county/commercial/. Peers: /bayfield/, /exeter/, /grand-bend/. Hubs: /residential/ and the asset hubs that apply |
| `/long-point/` | Community hub | long point real estate (est. demand: Medium) | long point ontario; living in long point ontario; long point homes for sale; port rowan real estate | Local plus transactional: research the market, then browse listings | P1 | D1 (all classes, community filter) + D5 sold-data module if permitted | Up: /communities/. Down: /long-point/residential/, /long-point/waterfront/, /long-point/vacant-land/, /long-point/commercial/. Peers: /norfolk-county/. Hubs: /residential/ and the asset hubs that apply |
| `/port-franks/` | Community hub | port franks real estate (est. demand: Low) | homes for sale in port franks; port franks realtor; port franks real estate market; living in port franks | Local plus transactional: research the market, then browse listings | P2 | D1 (all classes, community filter) + D5 sold-data module if permitted | Up: /communities/. Down: /port-franks/residential/, /port-franks/waterfront/, /port-franks/vacant-land/. Peers: /grand-bend/, /lambton-shores/. Hubs: /residential/ and the asset hubs that apply |
| `/exeter/` | Community hub | exeter real estate (est. demand: Medium) | homes for sale in exeter; exeter realtor; exeter real estate market; living in exeter | Local plus transactional: research the market, then browse listings | P2 | D1 (all classes, community filter) + D5 sold-data module if permitted | Up: /communities/. Down: /exeter/residential/, /exeter/vacant-land/, /exeter/commercial/. Peers: /huron-county/, /grand-bend/, /bayfield/. Hubs: /residential/ and the asset hubs that apply |
| `/london/` | Community hub | london real estate (est. demand: High) | homes for sale in london; london realtor; london real estate market; living in london | Local plus transactional: research the market, then browse listings | P1 | D1 (all classes, community filter) + D5 sold-data module if permitted | Up: /communities/. Down: /london/residential/, /london/vacant-land/, /london/commercial/. Peers: /middlesex-county/, /st-thomas/. Hubs: /residential/ and the asset hubs that apply |
| `/sarnia/` | Community hub | sarnia real estate (est. demand: Medium) | homes for sale in sarnia; sarnia realtor; sarnia real estate market; living in sarnia | Local plus transactional: research the market, then browse listings | P2 | D1 (all classes, community filter) + D5 sold-data module if permitted | Up: /communities/. Down: /sarnia/residential/, /sarnia/vacant-land/, /sarnia/commercial/. Peers: /lambton-shores/. Hubs: /residential/ and the asset hubs that apply |
| `/st-thomas/` | Community hub | st. thomas real estate (est. demand: Medium) | homes for sale in st. thomas; st. thomas realtor; st. thomas real estate market; living in st. thomas | Local plus transactional: research the market, then browse listings | P2 | D1 (all classes, community filter) + D5 sold-data module if permitted | Up: /communities/. Down: /st-thomas/residential/. Peers: /elgin-county/, /port-stanley/, /london/. Hubs: /residential/ and the asset hubs that apply |
| `/port-stanley/` | Community hub | port stanley real estate (est. demand: Low) | homes for sale in port stanley; port stanley realtor; port stanley real estate market; living in port stanley | Local plus transactional: research the market, then browse listings | P2 | D1 (all classes, community filter) + D5 sold-data module if permitted | Up: /communities/. Down: /port-stanley/waterfront/. Peers: /st-thomas/, /elgin-county/. Hubs: /residential/ and the asset hubs that apply |
| `/elgin-county/` | Community hub | elgin county real estate (est. demand: Medium) | elgin county homes for sale; elgin county realtor; elgin county real estate listings; elgin county real estate market | Local plus transactional: research the market, then browse listings | P2 | D1 (all classes, community filter) + D5 sold-data module if permitted | Up: /communities/. Down: /elgin-county/commercial/. Peers: /st-thomas/, /port-stanley/. Hubs: /residential/ and the asset hubs that apply |
| `/middlesex-county/` | Community hub | middlesex county real estate (est. demand: Medium) | middlesex county homes for sale; middlesex county realtor; middlesex county real estate listings; middlesex county real estate market | Local plus transactional: research the market, then browse listings | P2 | D1 (all classes, community filter) + D5 sold-data module if permitted | Up: /communities/. Down: /middlesex-county/residential/, /middlesex-county/commercial/. Peers: /london/. Hubs: /residential/ and the asset hubs that apply |
| `/oxford-county/` | Community hub | oxford county real estate (est. demand: Medium) | oxford county homes for sale; oxford county realtor; oxford county real estate listings; oxford county real estate market | Local plus transactional: research the market, then browse listings | P2 | D1 (all classes, community filter) + D5 sold-data module if permitted | Up: /communities/. Down: /oxford-county/commercial/. Peers: /perth-county/, /london/. Hubs: /residential/ and the asset hubs that apply |
| `/perth-county/` | Community hub | perth county real estate (est. demand: Low) | perth county homes for sale; perth county realtor; perth county real estate listings; perth county real estate market | Local plus transactional: research the market, then browse listings | P3 | D1 (all classes, community filter) + D5 sold-data module if permitted | Up: /communities/. Down: /perth-county/commercial/. Peers: /oxford-county/, /huron-county/. Hubs: /residential/ and the asset hubs that apply |
| `/norfolk-county/` | Community hub | norfolk county real estate (est. demand: Medium) | norfolk county homes for sale; norfolk county realtor; norfolk county real estate listings; norfolk county real estate market | Local plus transactional: research the market, then browse listings | P2 | D1 (all classes, community filter) + D5 sold-data module if permitted | Up: /communities/. Down: /norfolk-county/commercial/. Peers: /long-point/. Hubs: /residential/ and the asset hubs that apply |
| `/chatham-kent/` | Community hub | chatham-kent real estate (est. demand: Medium) | chatham-kent homes for sale; chatham-kent realtor; chatham-kent real estate listings; chatham-kent real estate market | Local plus transactional: research the market, then browse listings | P3 | D1 (all classes, community filter) + D5 sold-data module if permitted | Up: /communities/. Down: none yet (hub carries all content). Peers: /sarnia/. Hubs: /residential/ and the asset hubs that apply |
| `/lucan/` | Community hub | lucan real estate (est. demand: Low) | homes for sale in lucan; lucan realtor; lucan real estate market; living in lucan | Local plus transactional: research the market, then browse listings | P3 | D1 (all classes, community filter) + D5 sold-data module if permitted | Up: /communities/. Down: none yet (hub carries all content). Peers: /middlesex-county/, /london/. Hubs: /residential/ and the asset hubs that apply |
| `/ilderton/` | Community hub | ilderton real estate (est. demand: Low) | homes for sale in ilderton; ilderton realtor; ilderton real estate market; living in ilderton | Local plus transactional: research the market, then browse listings | P3 | D1 (all classes, community filter) + D5 sold-data module if permitted | Up: /communities/. Down: none yet (hub carries all content). Peers: /middlesex-county/, /london/. Hubs: /residential/ and the asset hubs that apply |
| `/ailsa-craig/` | Community hub | ailsa craig real estate (est. demand: Low) | homes for sale in ailsa craig; ailsa craig realtor; ailsa craig real estate market; living in ailsa craig | Local plus transactional: research the market, then browse listings | P3 | D1 (all classes, community filter) + D5 sold-data module if permitted | Up: /communities/. Down: none yet (hub carries all content). Peers: /middlesex-county/, /lucan/. Hubs: /residential/ and the asset hubs that apply |

### 2.4 Community x asset class pages

| URL | Page type | Primary keyword | Secondary keywords | Search intent | Priority | Listing data source | Internal links |
|---|---|---|---|---|---|---|---|
| `/grand-bend/residential/` | Community x asset class | grand bend homes for sale (est. demand: High) | grand bend houses for sale; grand bend real estate listings; grand bend townhomes for sale; new homes grand bend | Transactional: browse and compare homes for sale | P1 | D1 residential classes, community filter | Up: /grand-bend/. Hub: /residential/. Sibs: /grand-bend/waterfront/, /grand-bend/vacant-land/. Peers: /port-franks/residential/, /lambton-shores/residential/ |
| `/grand-bend/waterfront/` | Community x asset class | grand bend waterfront homes for sale (est. demand: Medium) | grand bend cottages for sale; lake huron waterfront property grand bend; grand bend lakefront homes; grand bend riverfront homes | Transactional: browse waterfront, plus research (access, shoreline, services) | P1 | D1 with waterfront/cottage flag, community filter | Up: /grand-bend/. Hub: /waterfront/. Sibs: /grand-bend/residential/, /grand-bend/vacant-land/. Peers: /port-franks/waterfront/, /lambton-shores/waterfront/ |
| `/grand-bend/vacant-land/` | Community x asset class | grand bend vacant land for sale (est. demand: Medium) | land for sale grand bend; grand bend building lots; grand bend lots for sale; lake huron waterfront lots grand bend | Transactional plus due diligence: find a lot, check zoning and servicing | P1 | D2 vacant land class, community filter | Up: /grand-bend/. Hub: /vacant-land/. Sibs: /grand-bend/residential/, /grand-bend/waterfront/. Peers: /port-franks/vacant-land/, /lambton-shores/vacant-land/ |
| `/grand-bend/commercial/` | Community x asset class | grand bend commercial real estate (est. demand: Medium) | commercial property for sale grand bend; grand bend commercial real estate broker; commercial lease grand bend; industrial property grand bend | Transactional: buy, lease or sell with a broker | P1 | D3 commercial class feed + PRIME Commercial CMS | Up: /grand-bend/. Hub: /commercial/. Sibs: /grand-bend/residential/, /grand-bend/waterfront/. Peers: /lambton-shores/commercial/, /bayfield/commercial/ |
| `/lambton-shores/residential/` | Community x asset class | lambton shores homes for sale (est. demand: Medium) | lambton shores houses for sale; lambton shores real estate listings; lambton shores townhomes for sale; new homes lambton shores | Transactional: browse and compare homes for sale | P1 | D1 residential classes, community filter | Up: /lambton-shores/. Hub: /residential/. Sibs: /lambton-shores/waterfront/, /lambton-shores/vacant-land/. Peers: /grand-bend/residential/, /port-franks/residential/ |
| `/lambton-shores/waterfront/` | Community x asset class | lambton shores waterfront homes for sale (est. demand: Low) | lambton shores cottages for sale; lake huron waterfront property lambton shores; lambton shores lakefront homes; lambton shores lakefront cottages | Transactional: browse waterfront, plus research (access, shoreline, services) | P2 | D1 with waterfront/cottage flag, community filter | Up: /lambton-shores/. Hub: /waterfront/. Sibs: /lambton-shores/residential/, /lambton-shores/vacant-land/. Peers: /grand-bend/waterfront/, /port-franks/waterfront/ |
| `/lambton-shores/vacant-land/` | Community x asset class | lambton shores vacant land for sale (est. demand: Low) | land for sale lambton shores; lambton shores building lots; lambton shores lots for sale; lake huron waterfront lots lambton shores | Transactional plus due diligence: find a lot, check zoning and servicing | P2 | D2 vacant land class, community filter | Up: /lambton-shores/. Hub: /vacant-land/. Sibs: /lambton-shores/residential/, /lambton-shores/waterfront/. Peers: /grand-bend/vacant-land/, /port-franks/vacant-land/ |
| `/lambton-shores/commercial/` | Community x asset class | lambton shores commercial real estate (est. demand: Low) | commercial property for sale lambton shores; lambton shores commercial real estate broker; commercial lease lambton shores; industrial property lambton shores | Transactional: buy, lease or sell with a broker | P2 | D3 commercial class feed + PRIME Commercial CMS | Up: /lambton-shores/. Hub: /commercial/. Sibs: /lambton-shores/residential/, /lambton-shores/waterfront/. Peers: /grand-bend/commercial/, /sarnia/commercial/ |
| `/bayfield/residential/` | Community x asset class | bayfield homes for sale (est. demand: Medium) | bayfield houses for sale; bayfield real estate listings; bayfield townhomes for sale; new homes bayfield | Transactional: browse and compare homes for sale | P2 | D1 residential classes, community filter | Up: /bayfield/. Hub: /residential/. Sibs: /bayfield/waterfront/, /bayfield/vacant-land/. Peers: /grand-bend/residential/, /huron-county/residential/ |
| `/bayfield/waterfront/` | Community x asset class | bayfield waterfront homes for sale (est. demand: Low) | bayfield cottages for sale; lake huron waterfront property bayfield; bayfield lakefront homes; bayfield lakefront cottages | Transactional: browse waterfront, plus research (access, shoreline, services) | P1 | D1 with waterfront/cottage flag, community filter | Up: /bayfield/. Hub: /waterfront/. Sibs: /bayfield/residential/, /bayfield/vacant-land/. Peers: /grand-bend/waterfront/, /huron-county/waterfront/ |
| `/bayfield/vacant-land/` | Community x asset class | bayfield vacant land for sale (est. demand: Low) | land for sale bayfield; bayfield building lots; bayfield lots for sale; lake huron waterfront lots bayfield | Transactional plus due diligence: find a lot, check zoning and servicing | P2 | D2 vacant land class, community filter | Up: /bayfield/. Hub: /vacant-land/. Sibs: /bayfield/residential/, /bayfield/waterfront/. Peers: /grand-bend/vacant-land/, /huron-county/vacant-land/ |
| `/bayfield/commercial/` | Community x asset class | bayfield commercial real estate (est. demand: Low) | commercial property for sale bayfield; bayfield commercial real estate broker; commercial lease bayfield; industrial property bayfield | Transactional: buy, lease or sell with a broker | P3 | D3 commercial class feed + PRIME Commercial CMS | Up: /bayfield/. Hub: /commercial/. Sibs: /bayfield/residential/, /bayfield/waterfront/. Peers: /grand-bend/commercial/, /huron-county/commercial/ |
| `/huron-county/residential/` | Community x asset class | huron county homes for sale (est. demand: Medium) | huron county houses for sale; huron county real estate listings; huron county townhomes for sale; new homes huron county | Transactional: browse and compare homes for sale | P2 | D1 residential classes, community filter | Up: /huron-county/. Hub: /residential/. Sibs: /huron-county/waterfront/, /huron-county/vacant-land/. Peers: /bayfield/residential/, /exeter/residential/ |
| `/huron-county/waterfront/` | Community x asset class | huron county waterfront homes for sale (est. demand: Low) | huron county cottages for sale; lake huron waterfront property huron county; huron county lakefront homes; huron county lakefront cottages | Transactional: browse waterfront, plus research (access, shoreline, services) | P2 | D1 with waterfront/cottage flag, community filter | Up: /huron-county/. Hub: /waterfront/. Sibs: /huron-county/residential/, /huron-county/vacant-land/. Peers: /bayfield/waterfront/, /grand-bend/waterfront/ |
| `/huron-county/vacant-land/` | Community x asset class | huron county vacant land for sale (est. demand: Low) | land for sale huron county; huron county building lots; huron county lots for sale; lake huron waterfront lots huron county | Transactional plus due diligence: find a lot, check zoning and servicing | P2 | D2 vacant land class, community filter | Up: /huron-county/. Hub: /vacant-land/. Sibs: /huron-county/residential/, /huron-county/waterfront/. Peers: /bayfield/vacant-land/, /exeter/vacant-land/ |
| `/huron-county/commercial/` | Community x asset class | huron county commercial real estate (est. demand: Low) | commercial property for sale huron county; huron county commercial real estate broker; commercial lease huron county; industrial property huron county | Transactional: buy, lease or sell with a broker | P2 | D3 commercial class feed + PRIME Commercial CMS | Up: /huron-county/. Hub: /commercial/. Sibs: /huron-county/residential/, /huron-county/waterfront/. Peers: /bayfield/commercial/, /exeter/commercial/ |
| `/long-point/residential/` | Community x asset class | long point homes for sale (est. demand: Medium) | long point houses for sale; long point real estate listings; long point townhomes for sale; new homes long point | Transactional: browse and compare homes for sale | P1 | D1 residential classes, community filter | Up: /long-point/. Hub: /residential/. Sibs: /long-point/waterfront/, /long-point/vacant-land/.  |
| `/long-point/waterfront/` | Community x asset class | long point cottages for sale (est. demand: Low) | long point waterfront homes for sale; lake erie cottages for sale; long point lakefront property; norfolk county waterfront homes | Transactional: browse waterfront, plus research (access, shoreline, services) | P1 | D1 with waterfront/cottage flag, community filter | Up: /long-point/. Hub: /waterfront/. Sibs: /long-point/residential/, /long-point/vacant-land/.  |
| `/long-point/vacant-land/` | Community x asset class | long point vacant land for sale (est. demand: Low) | bb ranch estates lots; port rowan lots for sale; lake erie view lots; norfolk county land for sale | Transactional plus due diligence: find a lot, check zoning and servicing | P1 | D2 vacant land class, community filter; D4 BB Ranch lots (PRIME CMS) | Up: /long-point/. Hub: /vacant-land/. Sibs: /long-point/residential/, /long-point/waterfront/.  |
| `/long-point/commercial/` | Community x asset class | long point commercial real estate (est. demand: Low) | commercial property for sale long point; long point commercial real estate broker; commercial lease long point; industrial property long point | Transactional: buy, lease or sell with a broker | P3 | D3 commercial class feed + PRIME Commercial CMS | Up: /long-point/. Hub: /commercial/. Sibs: /long-point/residential/, /long-point/waterfront/. Peers: /norfolk-county/commercial/ |
| `/port-franks/residential/` | Community x asset class | port franks homes for sale (est. demand: Low) | port franks houses for sale; port franks real estate listings; port franks townhomes for sale; new homes port franks | Transactional: browse and compare homes for sale | P2 | D1 residential classes, community filter | Up: /port-franks/. Hub: /residential/. Sibs: /port-franks/waterfront/, /port-franks/vacant-land/. Peers: /grand-bend/residential/, /lambton-shores/residential/ |
| `/port-franks/waterfront/` | Community x asset class | port franks waterfront homes for sale (est. demand: Low) | port franks cottages for sale; lake huron waterfront property port franks; port franks lakefront homes; port franks riverfront homes | Transactional: browse waterfront, plus research (access, shoreline, services) | P2 | D1 with waterfront/cottage flag, community filter | Up: /port-franks/. Hub: /waterfront/. Sibs: /port-franks/residential/, /port-franks/vacant-land/. Peers: /grand-bend/waterfront/, /lambton-shores/waterfront/ |
| `/port-franks/vacant-land/` | Community x asset class | port franks vacant land for sale (est. demand: Low) | land for sale port franks; port franks building lots; port franks lots for sale; lake huron waterfront lots port franks | Transactional plus due diligence: find a lot, check zoning and servicing | P3 | D2 vacant land class, community filter | Up: /port-franks/. Hub: /vacant-land/. Sibs: /port-franks/residential/, /port-franks/waterfront/. Peers: /grand-bend/vacant-land/, /lambton-shores/vacant-land/ |
| `/exeter/residential/` | Community x asset class | exeter homes for sale (est. demand: Medium) | exeter houses for sale; exeter real estate listings; exeter townhomes for sale; new homes exeter | Transactional: browse and compare homes for sale | P2 | D1 residential classes, community filter | Up: /exeter/. Hub: /residential/. Sibs: /exeter/vacant-land/, /exeter/commercial/. Peers: /huron-county/residential/, /grand-bend/residential/ |
| `/exeter/vacant-land/` | Community x asset class | exeter vacant land for sale (est. demand: Low) | land for sale exeter; exeter building lots; exeter lots for sale; development land exeter | Transactional plus due diligence: find a lot, check zoning and servicing | P3 | D2 vacant land class, community filter | Up: /exeter/. Hub: /vacant-land/. Sibs: /exeter/residential/, /exeter/commercial/. Peers: /huron-county/vacant-land/, /grand-bend/vacant-land/ |
| `/exeter/commercial/` | Community x asset class | exeter commercial real estate (est. demand: Low) | commercial property for sale exeter; exeter commercial real estate broker; commercial lease exeter; industrial property exeter | Transactional: buy, lease or sell with a broker | P2 | D3 commercial class feed + PRIME Commercial CMS | Up: /exeter/. Hub: /commercial/. Sibs: /exeter/residential/, /exeter/vacant-land/. Peers: /huron-county/commercial/, /grand-bend/commercial/ |
| `/london/residential/` | Community x asset class | london homes for sale (est. demand: High) | london houses for sale; london real estate listings; london townhomes for sale; new homes london | Transactional: browse and compare homes for sale | P1 | D1 residential classes, community filter | Up: /london/. Hub: /residential/. Sibs: /london/vacant-land/, /london/commercial/. Peers: /middlesex-county/residential/, /st-thomas/residential/ |
| `/london/vacant-land/` | Community x asset class | london vacant land for sale (est. demand: Medium) | land for sale london; london building lots; london lots for sale; development land london | Transactional plus due diligence: find a lot, check zoning and servicing | P2 | D2 vacant land class, community filter | Up: /london/. Hub: /vacant-land/. Sibs: /london/residential/, /london/commercial/.  |
| `/london/commercial/` | Community x asset class | london commercial real estate (est. demand: Medium) | commercial property for sale london; london commercial real estate broker; commercial lease london; industrial property london | Transactional: buy, lease or sell with a broker | P1 | D3 commercial class feed + PRIME Commercial CMS | Up: /london/. Hub: /commercial/. Sibs: /london/residential/, /london/vacant-land/. Peers: /middlesex-county/commercial/ |
| `/sarnia/residential/` | Community x asset class | sarnia homes for sale (est. demand: Medium) | sarnia houses for sale; sarnia real estate listings; sarnia townhomes for sale; new homes sarnia | Transactional: browse and compare homes for sale | P3 | D1 residential classes, community filter | Up: /sarnia/. Hub: /residential/. Sibs: /sarnia/vacant-land/, /sarnia/commercial/. Peers: /lambton-shores/residential/ |
| `/sarnia/vacant-land/` | Community x asset class | sarnia vacant land for sale (est. demand: Low) | land for sale sarnia; sarnia building lots; sarnia lots for sale; development land sarnia | Transactional plus due diligence: find a lot, check zoning and servicing | P3 | D2 vacant land class, community filter | Up: /sarnia/. Hub: /vacant-land/. Sibs: /sarnia/residential/, /sarnia/commercial/. Peers: /lambton-shores/vacant-land/ |
| `/sarnia/commercial/` | Community x asset class | sarnia commercial real estate (est. demand: Low) | commercial property for sale sarnia; sarnia commercial real estate broker; commercial lease sarnia; industrial property sarnia | Transactional: buy, lease or sell with a broker | P2 | D3 commercial class feed + PRIME Commercial CMS | Up: /sarnia/. Hub: /commercial/. Sibs: /sarnia/residential/, /sarnia/vacant-land/. Peers: /lambton-shores/commercial/ |
| `/st-thomas/residential/` | Community x asset class | st. thomas homes for sale (est. demand: Medium) | st. thomas houses for sale; st. thomas real estate listings; st. thomas townhomes for sale; new homes st. thomas | Transactional: browse and compare homes for sale | P3 | D1 residential classes, community filter | Up: /st-thomas/. Hub: /residential/. Peers: /london/residential/ |
| `/port-stanley/waterfront/` | Community x asset class | port stanley waterfront homes for sale (est. demand: Low) | port stanley cottages for sale; lake erie waterfront property; port stanley lakefront homes; port stanley condos for sale | Transactional: browse waterfront, plus research (access, shoreline, services) | P2 | D1 with waterfront/cottage flag, community filter | Up: /port-stanley/. Hub: /waterfront/.  |
| `/elgin-county/commercial/` | Community x asset class | elgin county commercial real estate (est. demand: Low) | commercial property for sale elgin county; elgin county commercial real estate broker; commercial lease elgin county; industrial property elgin county | Transactional: buy, lease or sell with a broker | P2 | D3 commercial class feed + PRIME Commercial CMS | Up: /elgin-county/. Hub: /commercial/.  |
| `/middlesex-county/residential/` | Community x asset class | middlesex county homes for sale (est. demand: Medium) | middlesex county houses for sale; middlesex county real estate listings; middlesex county townhomes for sale; new homes middlesex county | Transactional: browse and compare homes for sale | P3 | D1 residential classes, community filter | Up: /middlesex-county/. Hub: /residential/. Sibs: /middlesex-county/commercial/. Peers: /london/residential/ |
| `/middlesex-county/commercial/` | Community x asset class | middlesex county commercial real estate (est. demand: Low) | commercial property for sale middlesex county; middlesex county commercial real estate broker; commercial lease middlesex county; industrial property middlesex county | Transactional: buy, lease or sell with a broker | P2 | D3 commercial class feed + PRIME Commercial CMS | Up: /middlesex-county/. Hub: /commercial/. Sibs: /middlesex-county/residential/. Peers: /london/commercial/ |
| `/oxford-county/commercial/` | Community x asset class | oxford county commercial real estate (est. demand: Low) | commercial property for sale oxford county; oxford county commercial real estate broker; commercial lease oxford county; industrial property oxford county | Transactional: buy, lease or sell with a broker | P2 | D3 commercial class feed + PRIME Commercial CMS | Up: /oxford-county/. Hub: /commercial/. Peers: /perth-county/commercial/, /london/commercial/ |
| `/perth-county/commercial/` | Community x asset class | perth county commercial real estate (est. demand: Low) | commercial property for sale perth county; perth county commercial real estate broker; commercial lease perth county; industrial property perth county | Transactional: buy, lease or sell with a broker | P3 | D3 commercial class feed + PRIME Commercial CMS | Up: /perth-county/. Hub: /commercial/. Peers: /oxford-county/commercial/, /huron-county/commercial/ |
| `/norfolk-county/commercial/` | Community x asset class | norfolk county commercial real estate (est. demand: Low) | commercial property for sale norfolk county; norfolk county commercial real estate broker; commercial lease norfolk county; industrial property norfolk county | Transactional: buy, lease or sell with a broker | P3 | D3 commercial class feed + PRIME Commercial CMS | Up: /norfolk-county/. Hub: /commercial/. Peers: /long-point/commercial/ |

### 2.5 Guides and project pages

| URL | Page type | Primary keyword | Secondary keywords | Search intent | Priority | Listing data source | Internal links |
|---|---|---|---|---|---|---|---|
| `/long-point/living-in-long-point/` | Community guide | living in long point ontario (est. demand: Low to Medium) | long point ontario (GSC: 946 impr, pos 9.4); longpoint ontario (GSC: 100 impr, pos 8.6); long point lake erie; port rowan | Informational (carry-over from longpointliving.ca; about 3,000 impr, pos 8.7, 1.8% CTR, the strongest asset in the footprint) | P1 | D4 editorial | Up: /long-point/. Down: /long-point/waterfront/, /long-point/residential/. Peer: /norfolk-county/ |
| `/long-point/bb-ranch-estates/` | Project page | bb ranch estates (est. demand: Low to Medium) | bb ranch port rowan (GSC: 95 impr, pos 3.8); bb ranch; the lake lots 27 to 36 port rowan | Brand and project: protect brand rankings (GSC: 214 impr, pos 2.3, 63 clicks) | P1 | D4 PRIME CMS (exclusive lots) | Up: /long-point/. Sibs: /long-point/vacant-land/, /long-point/waterfront/. Hub: /vacant-land/ |
| `/long-point/guides/` | Guide index | long point real estate guides (est. demand: Low to Medium) | long point buyer guide | Informational | P3 | CMS | Up: /long-point/ |
| `/grand-bend/living-in-grand-bend/` | Community guide | living in grand bend ontario (est. demand: Low to Medium) | moving to grand bend; grand bend neighbourhoods; grand bend lifestyle | Informational, top of funnel | P2 | CMS | Up: /grand-bend/. Down: /grand-bend/waterfront/, /grand-bend/residential/. Peer: /port-franks/ |
| `/waterfront/buying-waterfront-property-ontario/` | Guide | buying waterfront property in ontario (est. demand: Low to Medium) | lakefront property buying guide ontario; waterfront property due diligence; shoreline erosion and conservation authority approvals | Informational plus due diligence (feeds all waterfront pages) | P2 | CMS | Up: /waterfront/. Down: every /{community}/waterfront/ page |
| `/vacant-land/buying-vacant-land-ontario/` | Guide | buying vacant land in ontario (est. demand: Low to Medium) | building lot checklist ontario; severance and zoning for vacant land; how to buy a lot to build a home | Informational plus due diligence (clearest open lane per the audit: no brokerage land hub surfaced) | P2 | CMS | Up: /vacant-land/. Down: every /{community}/vacant-land/ page |
| `/market-insights/` | Index | southwestern ontario real estate market (est. demand: Low to Medium) | lambton shores real estate market; london ontario housing market | Informational, links to community market modules | P2 | D5 sold and market data (only where the data agreement permits public use) | Up: /. Down: /{community}/ hubs (market module) |

**GSC evidence behind the P1 rows (actual data, not estimates):**

- `/long-point/` (P1): GSC (longpointliving.ca, Aug 2025 to Dec 7 2026): 'longpoint real estate' 72 impr pos 10.3; 'long point real estate' 44 impr pos 19.7; 'long point ontario real estate' 9 impr pos 11.9
- `/long-point/residential/` (P1): GSC (same window): 'long point homes for sale' 16 impr pos 23.8; 'homes for sale in long point ontario' 9 impr pos 14.9; 'homes for sale long point ontario' 7 impr pos 40.6; 0 clicks
- `/long-point/waterfront/` (P1): GSC (same window): 'long point cottages for sale' 23 impr pos 23.6; 'long point cottage for sale' 22 impr pos 23.6; 'cottages for sale long point ontario' 22 impr pos 23.7; 8 cottage variants total about 107 impr, all pos 14 to 35, 0 clicks, no dedicated page today
- `/long-point/vacant-land/` (P1): GSC (same window): 'bb ranch estates' 214 impr pos 2.3 (63 clicks, brand); lake lot demand otherwise not visible in GSC
- `/london/vacant-land/` (P2): GSC (commercial.primebrokerage.ca): 'commercial land for sale london' 1 impr pos 37; 'commercial property development' 4 impr pos 35.5; very low volume
- `/london/commercial/` (P1): GSC (commercial.primebrokerage.ca, 2026 to Dec 7): 'commercial real estate london ontario' 18 impr pos 23.0; 'commercial property for sale london ontario' 12 impr pos 23.8; 'london commercial real estate' 16 impr pos 27.2; 0 clicks
- `/elgin-county/commercial/` (P2): GSC (commercial.primebrokerage.ca): /markets/st-thomas-elgin 2 impr pos 11.5
- `/middlesex-county/commercial/` (P2): GSC (commercial.primebrokerage.ca): /markets/strathroy-middlesex 11 impr pos 68.7

Phase 2 pattern, not counted above: `/{community}/market-report/` for Grand Bend, Lambton Shores, London and Long Point, built only from data the agreements permit for public pages. Add to the page table once the data question is answered.

### 2.6 Supporting pages and templates

| URL | Page type | Primary keyword | Secondary keywords | Search intent | Priority | Listing data source | Internal links |
|---|---|---|---|---|---|---|---|
| `/` | Home | prime real estate brokerage | real estate southwestern ontario; prime real estate london ontario | Brand and navigational | P1 | D1 featured | Down: all four asset hubs, /communities/, /listings/ |
| `/communities/` | Community index | southwestern ontario communities real estate | real estate by community | Navigation (replaces /neighborhood/ and the idxbroker.com community links) | P1 | none | Down: all community hubs |
| `/listings/` | Listing search | homes for sale southwestern ontario | mls listings southwestern ontario | Transactional: search (server-rendered results; filter URLs not indexed) | P1 | D1, D2, D3 | Down: listing detail pages |
| `/listings/{slug}/` | Listing detail (template) | address + community (per listing) | street address; community and property type | Transactional: single property (active listings only; see section 3.9) | P2 | D1, D2, D3 | Up: its /{community}/{asset class}/ page. Breadcrumb required |
| `/new-development/` | New development index | new homes southwestern ontario | new construction homes london ontario; new development grand bend | Transactional: new builds | P2 | D4 PRIME CMS | Down: /new-development/{slug}/ |
| `/new-development/{slug}/` | New development project (template) | project name + community | builder name community | Project page (7 current projects) | P2 | D4 PRIME CMS | Up: /new-development/ and its community hub |
| `/sellers/` | Service | sell my home southwestern ontario | list my home; home selling grand bend | Seller lead | P2 | none | Down: /home-valuation/. Links to community hubs |
| `/buyers/` | Service | buying a home in southwestern ontario | home buying process ontario | Buyer lead (absorbs the thin /buyer/, /finance/ pages) | P2 | none | Links to asset hubs |
| `/home-valuation/` | Service | home valuation southwestern ontario | what is my home worth | Seller lead | P2 | form | Up: /sellers/ |
| `/investing/` | Service | investment properties southwestern ontario | real estate investing london ontario | Investor lead | P3 | D1, D3 | Links to /commercial/, community pages |
| `/our-team/` | Team index | prime real estate team | realtors southwestern ontario | Navigational | P3 | CMS | Down: /agents/{slug}/ |
| `/agents/{slug}/ (19 URLs)` | Agent profile (template) | agent name (brand query) | agent name real estate | Navigational; keep every current URL. Profile pages are the only place agents are named; never on listing or community content | P2 | CMS | Up: /our-team/ |
| `/blog/ and /blog/{slug}/ (4 posts)` | Blog | real estate blog | local market news | Informational | P3 | CMS | Links to community hubs |
| `/contact-us/` | Service | contact prime real estate | prime real estate phone | Navigational and lead | P2 | form | In footer |
| `/testimonials/` | Service | prime real estate reviews |  | Trust | P3 | CMS | Linked from hubs |
| `/prime-privacy-policy/` | Legal | privacy policy |  | n/a | P3 | n/a | Footer |

**Required page: `/home-valuation/`.** The home valuation page is a required page (decided in review, Dec 8, 2026). It is the destination for every valuation CTA. Every community hub (Grand Bend, Lambton Shores, Long Point, Bayfield, Huron County, London) must link to it, and its form is a GA4 lead event (section 5.1). The old `/what-is-my-home-worth/` URL redirects to it (section 4). It is listed as P2 in the table above; it must be built with the first launch because the community hubs depend on it.

### 2.7 Page template and launch gate (for every community and community x asset page)

Each page must contain, in server rendered HTML:

1. One H1 containing the primary keyword in natural form, for example "Grand Bend Waterfront Homes and Cottages for Sale".
2. A unique intro (about 150 words) that is not reused on any other page.
3. A live, server rendered listings grid (first 12 results minimum in the HTML, link to full results) from the data source named in the table. If there are zero listings, show the "notify me" form, and the evergreen sections; do not return a 404 or a thin empty page.
4. A local guide section (about 400 words, unique): what the area is like, services, access, and the asset class specific due diligence (waterfront: documented access, shoreline and conservation authority rules, septic and water; vacant land: zoning, servicing, severance; commercial: zoning, use, lease terms). Facts only, with source links where they are checkable.
5. A short FAQ (4 questions) as visible text. Do not add FAQPage markup; Google no longer shows it for sites like this.
6. A contact module with a form, a tap to call number and an email link (all measured, section 5), plus a link to the home valuation page.
7. Breadcrumb navigation and the related links described in 1.6.

**Launch gate (a page is not published unless all pass):** at least 500 words of unique text, a unique title and meta description, at least one real data module (listings, or sourced aggregate market figures; never individual sold listings or prices), alt text on every image, and a named content owner. Pages that fail the gate are held back, not published thin.

**Phasing.** Launch with all P1 (and the full redirect map). P2 within 60 days of launch. P3 within 120 days or when data justifies it. Re-rank after the first 30 day ranking baseline from the newly verified properties.

## 3. Technical requirements

### 3.1 Rendering

- Every indexable page returns its full content, internal links, H1, title, meta, canonical, structured data and listing grid in the initial HTML response (server side rendering, static generation or incremental static regeneration). No content, links or listings that exist only after client side JavaScript runs.
- Test: `curl -s URL` must show the H1, the first 12 listings, the breadcrumb and the JSON-LD. Add this as an automated check on every page template in CI and as a pre launch gate.
- This is not optional: `longpointliving.ca` today is the failure case (identical shell, no H1, canonical to home on every URL), and the prototype home page has no H1 in static HTML.
- Interactive pieces (map, mortgage calculator, gallery, filters) may hydrate, but must not replace the server rendered content. Listing data must not be loaded only by a third party iframe or script.

### 3.2 Titles, descriptions and headings

Every page has a unique title, meta description and one H1. No two pages share a description (today 7 pages on the main site share one). Title at most 60 characters, description 130 to 155 characters, written for click through, not keyword lists. Open Graph and Twitter card tags on every page (missing on the prototype).

| Page type | Title template | H1 template |
|---|---|---|
| Community hub | `{Community} Real Estate and Homes for Sale - PRIME Real Estate` | `{Community} Real Estate` |
| Residential | `{Community} Homes for Sale - PRIME Real Estate` | `{Community} Homes for Sale` |
| Waterfront | `{Community} Waterfront Homes and Cottages - PRIME` | `{Community} Waterfront Homes and Cottages for Sale` |
| Vacant land | `{Community} Vacant Land and Lots for Sale - PRIME` | `{Community} Vacant Land for Sale` |
| Commercial | `{Community} Commercial Real Estate - PRIME Commercial` | `{Community} Commercial Real Estate` |
| Listing detail | `{Street address}, {Community} - PRIME Real Estate` | street address |

The home page title must contain more than the brand ("Prime Real Estate Brokerage" alone today). Descriptions must name the community, the asset class and one concrete reason to click (live listings, local guide, commercial leasing support), never an agent name.

### 3.3 Structured data

Use JSON-LD only. All structured data must match visible page content.

- **Sitewide entity:** one `RealEstateAgent` node (a subtype of `LocalBusiness` and `Organization`, so it satisfies both) with a stable `@id`, name, URL, logo, telephone, email, address, `areaServed` and `sameAs`. Opening hours are not included yet (default decided in review); add `openingHoursSpecification` only when PRIME supplies the hours. If PRIME has more than one office, add one node per office with `parentOrganization` pointing at the main node. Today the main site has no organization or agent schema, `justinkonikow.com` has `Person` and `Organization` but no `RealEstateAgent` or `areaServed`, and the commercial site already has `RealEstateAgent`.
- **Every page:** `WebSite`, `WebPage` (or `CollectionPage` for hubs and listing grids) and `BreadcrumbList`.
- **Community pages:** a `Place` node (`about`) with name and geo, and `containedInPlace`.
- **Agent profile pages:** `Person` with `worksFor` the PRIME node. Agent profiles are the only place agents are named.
- **Listing detail pages (optional, only if board rules allow structured listing data):** `RealEstateListing` with `datePosted`, image, address and `provider` pointing to the PRIME node. No agent name in the markup or the visible listing content.
- **Not used:** `FAQPage` (no rich result for this site type), self-serving `Review` or `AggregateRating` markup for the brokerage.

Sample, sitewide. The address, phone and LinkedIn page below are the defaults confirmed in review (Dec 8, 2026). The `logo` and `image` URLs are placeholders for the team to replace. No opening hours are included yet:

```json
{
  "@context": "https://schema.org",
  "@type": "RealEstateAgent",
  "@id": "https://www.primebrokerage.ca/#organization",
  "name": "PRIME Real Estate Brokerage",
  "url": "https://www.primebrokerage.ca/",
  "logo": "https://www.primebrokerage.ca/assets/prime-logo.png",
  "image": "https://www.primebrokerage.ca/assets/prime-storefront.jpg",
  "telephone": "+1-519-473-9992",
  "email": "info@primebrokerage.ca",
  "priceRange": "$$",
  "address": {
    "@type": "PostalAddress",
    "streetAddress": "302-200 Villagewalk Boulevard",
    "addressLocality": "London",
    "addressRegion": "ON",
    "postalCode": "N5X 0A6",
    "addressCountry": "CA"
  },
  "areaServed": [
    { "@type": "City", "name": "Grand Bend" },
    { "@type": "AdministrativeArea", "name": "Lambton Shores" },
    { "@type": "City", "name": "Bayfield" },
    { "@type": "AdministrativeArea", "name": "Huron County" },
    { "@type": "AdministrativeArea", "name": "Norfolk County" },
    { "@type": "City", "name": "London" }
  ],
  "sameAs": [
    "https://www.facebook.com/PrimeRealEstateBrokerage/",
    "https://www.instagram.com/primebrokerage.ca/",
    "https://www.youtube.com/@PrimeRealEstate",
    "https://www.linkedin.com/company/the-closers-real-estate-professionals"
  ]
}
```

Sample, community by asset class page (`/grand-bend/waterfront/`). Coordinates are approximate and must be verified before use:

```json
{
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "CollectionPage",
      "@id": "https://www.primebrokerage.ca/grand-bend/waterfront/#webpage",
      "url": "https://www.primebrokerage.ca/grand-bend/waterfront/",
      "name": "Grand Bend Waterfront Homes and Cottages for Sale",
      "isPartOf": { "@id": "https://www.primebrokerage.ca/#website" },
      "about": { "@id": "https://www.primebrokerage.ca/grand-bend/#place" },
      "breadcrumb": { "@id": "https://www.primebrokerage.ca/grand-bend/waterfront/#breadcrumb" },
      "publisher": { "@id": "https://www.primebrokerage.ca/#organization" }
    },
    {
      "@type": "Place",
      "@id": "https://www.primebrokerage.ca/grand-bend/#place",
      "name": "Grand Bend, Ontario",
      "geo": { "@type": "GeoCoordinates", "latitude": 43.3167, "longitude": -81.75 },
      "containedInPlace": { "@type": "AdministrativeArea", "name": "Lambton Shores" }
    },
    {
      "@type": "BreadcrumbList",
      "@id": "https://www.primebrokerage.ca/grand-bend/waterfront/#breadcrumb",
      "itemListElement": [
        { "@type": "ListItem", "position": 1, "name": "Home", "item": "https://www.primebrokerage.ca/" },
        { "@type": "ListItem", "position": 2, "name": "Grand Bend", "item": "https://www.primebrokerage.ca/grand-bend/" },
        { "@type": "ListItem", "position": 3, "name": "Waterfront", "item": "https://www.primebrokerage.ca/grand-bend/waterfront/" }
      ]
    }
  ]
}
```

Breadcrumb rule: the visible breadcrumb trail and the `BreadcrumbList` must be identical. Last item is the current page. Listing detail pages: Home, Community, Community asset class, Listing.

### 3.4 Canonicals

- Every indexable page has a self referencing, absolute, lowercase `https://www.primebrokerage.ca/...` canonical with a trailing slash and no query string.
- Parameter and filter URLs (sort, price, bedrooms, map bounds, `utm_*`, session ids) canonicalise to the clean URL. Filter results pages return `noindex, follow`.
- Pagination: `/{community}/{asset-class}/page/2/` self canonical, linked in HTML, included in HTML navigation but not in the XML sitemap.
- The prototype's canonical already points to the live `www` host; keep that. At cutover confirm every page canonical is the production host (not `prototype.` or `staging.`).
- No cross domain canonicals to `idxbroker.com`, the commercial subdomain or `longpointliving.ca` once the move is done. The current main site `/commercial/`, `/buyers/`, `/sellers/` and `/financing/` pages are canonicalised elsewhere (to the subdomain or a sibling); the new pages are real, self canonical pages.
- Each listing has one canonical URL (no duplicate slugs such as the two "Landings Port Stanley" pages or the two "New Development Sample" pages that exist today).
- Language: `<html lang="en-CA">`; no hreflang needed.

### 3.5 XML sitemaps

- A sitemap index at `/sitemap.xml` listing: `sitemap-core.xml` (home, asset hubs, service pages), `sitemap-communities.xml` (hubs and community x asset pages), `sitemap-commercial.xml`, `sitemap-guides.xml`, `sitemap-new-development.xml`, `sitemap-listings.xml` (active only), `sitemap-agents.xml`.
- Only canonical, 200, indexable URLs. No redirects, no noindex, no parameters. `lastmod` is the real last meaningful change (not the build time). Under 50,000 URLs and 50 MB per file.
- Reference the index in `robots.txt`. Submit it for the new domain property in Search Console and Bing Webmaster Tools.
- Today's main site sitemap includes `/test/`, `/test-2/`, the template and plugin pages and taxonomy archives. None of those go into the new sitemaps.

### 3.6 robots.txt and indexing control

Production `robots.txt`:

```
User-agent: *
Allow: /
Disallow: /account/
Disallow: /api/
Disallow: /*?utm_
Disallow: /*?sid=

Sitemap: https://www.primebrokerage.ca/sitemap.xml
```

- Remove the legacy `Crawl-Delay: 2`.
- `/account/`, search result states, thank you pages and filter URLs: `noindex`.
- Do not use `robots.txt` Disallow as the only way to keep something out of the index: a blocked URL can still be indexed from links and crawlers cannot see a noindex on it. Use `X-Robots-Tag: noindex` and an access control.
- **Staging, prototype, test:** `prototype.primebrokerage.ca` and `staging.primebrokerage.ca` send `X-Robots-Tag: noindex, nofollow` on every response, are behind HTTP basic auth or an IP allow list, and publish `Disallow: /`. `staging.primebrokerage.ca` currently has no noindex found and appears in GA4 and is a current-site fix being handled separately.
- **Cutover gate (very common failure):** the production deploy must NOT carry the preview `noindex` header or `Disallow: /`. Add an automated check: production `robots.txt` has no `Disallow: /`, and the home page returns no `noindex` header or meta. Run it the minute the DNS flips.
- Test, template and plugin pages (`/test/`, `/test-2/`, `/neighborhood/rancho-santa-fe/`, the `aios-custom-idx-broker-*` pages) are not rebuilt; they return 410 (section 4).

### 3.7 Core Web Vitals and performance

Targets, measured on mobile at the 75th percentile (field data in Search Console and GA4 once available; lab data in CI):

| Metric | Target | Notes |
|---|---|---|
| Largest Contentful Paint | at most 2.5 s | Hero image preloaded with `fetchpriority="high"`, no lazy loading on it |
| Interaction to Next Paint | at most 200 ms | Defer chat, tracking and map scripts |
| Cumulative Layout Shift | at most 0.1 | Width and height (or aspect ratio) on every image and embed |
| Time to First Byte | at most 0.8 s | Cache server rendered pages at the edge; revalidate listings (3.9) |
| Lighthouse mobile performance (lab) | at least 90 on hubs, at least 85 on listing pages | CI budget; PageSpeed was not measured in the audit (quota) so there is no baseline yet |
| JavaScript per content page | at most 170 KB gzipped | Third party scripts count |

Images: AVIF or WebP with a JPEG fallback, responsive `srcset`, lazy load below the fold, hero image at most 150 KB. Maps and videos load on interaction (use a poster or facade). Fonts: `font-display: swap`, a single weight where possible.

### 3.8 Images and alt text

- Every non decorative image has a descriptive `alt` that says what is shown, not keywords. Decorative images use `alt=""`. Examples: "Sunset over the main beach at Grand Bend, Lake Huron"; "Kitchen with island and lake view, 49 Gill Road, Grand Bend". Today 7 of 26 home page images on the main site and 23 of 23 on the prototype have no alt.
- Descriptive file names (`grand-bend-main-beach-sunset.avif`), set dimensions, no text baked into images.
- Never name an individual agent in alt text, captions, file names or listing content.

### 3.9 IDX and listing handling

- Listing grids and listing detail pages are server rendered from the approved feed (section 2, codes D1 to D3). No iframe based IDX for indexable content. Today the community pages are hosted on `primebrokerage.idxbroker.com`, a third party domain, so PRIME earns no search credit for them; moving them in is the single largest authority fix.
- Freshness: revalidate active listing pages at least every 15 minutes (or at the feed cadence if slower). New listings appear in `sitemap-listings.xml` within 24 hours; removed listings drop out the same day.
- Active listings: indexable, self canonical, title is the street address plus community.
- Sold, expired and withdrawn listings: default decided in review (Dec 8, 2026): no individual sold listings or prices on public pages, and no detail page. The URL returns 301 to the matching community x asset class page. Sourced aggregate market statistics are allowed. The audit's "sold search" item is therefore met by aggregate statistics only, not by individual sold records.
- Required on every feed driven page: the MLS® trademark and attribution text required by the board, "Listing courtesy of PRIME Real Estate Brokerage" (brokerage only, never an agent name), a "last updated" stamp, and disclaimers.
- Photos: serve optimized copies if the board terms allow, otherwise the feed's own images through the CDN; either way set dimensions and alt text.
- New developments and BB Ranch lots (D4) are CMS content and are fully indexable.
- Duplicates: one URL per listing; builder or marketing duplicates are 301d.
- Do not index internal search result pages, saved search pages, or `?`-filtered URLs.

### 3.10 Security and delivery

HTTPS site wide with HSTS, one redirect hop at most (`http` to `https://www` in one step), no redirect chains, consistent 301 (not 302) for permanent moves, custom 404 that links to community hubs, 410 for removed junk.

## 4. 301 redirect map

Full map: `/workspace/prime-seo/redirect-map.csv` (157 rows). Source of URLs: the live XML sitemaps (main site 15 child sitemaps, commercial, longpointliving.ca), crawled Dec 8, 2026. These are the URLs the sites publish as indexable. Actual indexation could not be checked for the main site (not verified in Search Console) so this list is the superset.

Summary (141 PRIME URLs): 108 are 301s, 30 keep the same URL (no redirect), 3 return 410 Gone. Per site: primebrokerage.ca 116, commercial.primebrokerage.ca 20, longpointliving.ca 5. Plus 16 third party IDX Broker URLs that PRIME cannot redirect.

**Global rules (implement first, in the order listed):**

1. `http://` to `https://`, `primebrokerage.ca` to `www.primebrokerage.ca` in a single hop. Host level redirects: every URL on `commercial.primebrokerage.ca` gets the page level map below, and so does every URL on both `longpointliving.ca` and `www.longpointliving.ca`. Any URL on those hosts that is not in the map falls back to `/commercial/` or `/long-point/` respectively (never to the home page).
2. Lowercase, add trailing slash, strip tracking parameters.
3. Listing URLs with the suffix pattern that appears in the current home page links (`/listings/{slug}/{digits}/{token}`) 301 to `/listings/{slug}/` first, then follow the map.
4. Any `/listings/*` URL not in the map: 301 to `/listings/` (never 404).
5. Every redirect is a single hop, 301, to a 200 page. Test the full list on staging and re-crawl after launch.

**Notable decisions in the map:**

- Sold listings (13) go to the community page, not to a thin detail page; four listings with no sold status (10224 Lakeview Ave, 134 Lake Margaret Trail, 49 Gill Road, 558 Crumlin Sideroad) map to their own detail URL if still live, with a named fallback in the notes column.
- The seven development projects keep their own pages under `/new-development/`; the two "sample" duplicates and the duplicate Landings and Halcyon pages are consolidated.
- The 6 `/buyer/` pages, 6 `/seller/` pages and 6 `/finance/` pages are thin template pages; the map consolidates them into `/buyers/` and `/sellers/`. If the team rewrites them as real Ontario guides first, switch these to a 1 to 1 map.
- `/test/`, `/test-2/` and `/neighborhood/rancho-santa-fe/` return 410. Template and plugin pages (`aios-custom-idx-broker-*`, `idx-wrapper`, `details-page`, development templates) map to `/listings/` or `/new-development/`.
- All 19 agent profile URLs stay identical.
- Commercial subdomain pages map to `/commercial/...` or to community pages (`/elgin-county/commercial/` and so on).
- longpointliving.ca: home to `/long-point/bb-ranch-estates/` (brand), `/blog/living-in-long-point-ontario` to `/long-point/living-in-long-point/` (best ranking page), `/blog/long-point-real-estate` to `/long-point/`, `/blog/long-point-homes-for-sale` to `/long-point/residential/`.
- IDX Broker community pages: replace every link, then unpublish or noindex them in the IDX dashboard. Not in the 301 count.

| Source | New URL | Status |
|---|---|---|
| `/` | `/` | none |
| `/agents/adnan-selimovic/` | `/agents/adnan-selimovic/` | none |
| `/agents/alana-pawlaszyk/` | `/agents/alana-pawlaszyk/` | none |
| `/agents/alex-bejenaru/` | `/agents/alex-bejenaru/` | none |
| `/agents/betty-fordyce/` | `/agents/betty-fordyce/` | none |
| `/agents/julie-varley/` | `/agents/julie-varley/` | none |
| `/agents/justin-konikow/` | `/agents/justin-konikow/` | none |
| `/agents/kellan-paniccia/` | `/agents/kellan-paniccia/` | none |
| `/agents/kimberley-depencier/` | `/agents/kimberley-depencier/` | none |
| `/agents/kyle-henry/` | `/agents/kyle-henry/` | none |
| `/agents/lynette-gonyou/` | `/agents/lynette-gonyou/` | none |
| `/agents/nathan-smith/` | `/agents/nathan-smith/` | none |
| `/agents/nolan-edmonds/` | `/agents/nolan-edmonds/` | none |
| `/agents/rob-james-pelchat/` | `/agents/rob-james-pelchat/` | none |
| `/agents/rob-sutherland/` | `/agents/rob-sutherland/` | none |
| `/agents/roger-horvath/` | `/agents/roger-horvath/` | none |
| `/agents/ryan-mclean/` | `/agents/ryan-mclean/` | none |
| `/agents/sam-gerofsky/` | `/agents/sam-gerofsky/` | none |
| `/agents/sandra-chenier/` | `/agents/sandra-chenier/` | none |
| `/agents/trevor-tyson/` | `/agents/trevor-tyson/` | none |
| `/aios-custom-idx-broker-details-page/` | `/listings/` | 301 |
| `/aios-custom-idx-broker-global-page/` | `/listings/` | 301 |
| `/aios-custom-idx-broker-saved-link-page/` | `/listings/` | 301 |
| `/all-residential/` | `/residential/` | 301 |
| `/author/agentimage/` | `/blog/` | 301 |
| `/author/justinkonilow/` | `/blog/` | 301 |
| `/buyer/choose-a-real-estate-agent/` | `/buyers/` | 301 |
| `/buyer/deciding-to-buy/` | `/buyers/` | 301 |
| `/buyer/escrow-inspections-appraisals/` | `/buyers/` | 301 |
| `/buyer/moving-in/` | `/buyers/` | 301 |
| `/buyer/preparing-to-buy/` | `/buyers/` | 301 |
| `/buyer/time-to-go-shopping/` | `/buyers/` | 301 |
| `/buyers/` | `/buyers/` | none |
| `/category/blog/` | `/blog/` | 301 |
| `/commercial/` | `/commercial/` | none |
| `/commercial/commercial-lease/` | `/commercial/leasing/` | 301 |
| `/connect-with-us-to-find-the-right-agent/` | `/contact-us/` | 301 |
| `/contact-us/` | `/contact-us/` | none |
| `/details-page/` | `/listings/` | 301 |
| `/development-details-template/` | `/new-development/` | 301 |
| `/exclusive-listing/` | `/listings/` | 301 |
| `/farms/` | `/farms/` | none |
| `/finance/applications-processing/` | `/buyers/` | 301 |
| `/finance/funding/` | `/buyers/` | 301 |
| `/finance/get-pre-approved/` | `/buyers/` | 301 |
| `/finance/getting-started/` | `/buyers/` | 301 |
| `/finance/know-the-numbers/` | `/buyers/` | 301 |
| `/finance/shop-for-a-loan/` | `/buyers/` | 301 |
| `/financing/` | `/buyers/` | 301 |
| `/find-an-agent/` | `/find-an-agent/` | 200 |
| `/find-my-dream-home/` | `/listings/` | 301 |
| `/help-me-relocate/` | `/communities/` | 301 |
| `/idx-map-search/` | `/listings/` | 301 |
| `/idx-wrapper/idx-wrapper/` | `/listings/` | 301 |
| `/idx-wrapper/properties/` | `/listings/` | 301 |
| `/investing/` | `/investing/` | none |
| `/listings/10-poole-crescent-st-thomas-on/` | `/st-thomas/` | 301 |
| `/listings/10223-pinetree-drive-grand-bend-ontario-n0m-1t0/` | `/grand-bend/` | 301 |
| `/listings/10224-lakeview-avenue/` | `/listings/10224-lakeview-avenue/` | 301 |
| `/listings/10607-glendon-drive-komoka-ontario-n0l-1r0/` | `/middlesex-county/` | 301 |
| `/listings/134-lake-margaret-trail/` | `/listings/134-lake-margaret-trail/` | 301 |
| `/listings/1963-whippoorwill-place-london-on-n6g-5l7/` | `/london/residential/` | 301 |
| `/listings/3442-silverleaf-chase-london-on/` | `/london/residential/` | 301 |
| `/listings/3497-singleton-avenue-london-on-n6l-0c5/` | `/london/residential/` | 301 |
| `/listings/42-scottsdale-street-london-on-n6p-1c7/` | `/london/residential/` | 301 |
| `/listings/49-compass-trail-port-stanley/` | `/port-stanley/` | 301 |
| `/listings/49-gill-road/` | `/listings/49-gill-road/` | 301 |
| `/listings/558-crumlin-sideroad/` | `/listings/558-crumlin-sideroad/` | 301 |
| `/listings/61-deer-ridge-lane-huron-bluewater-ontario/` | `/new-development/the-chase-at-deer-ridge-bayfield/` | 301 |
| `/listings/7292-leighton-drive-port-franks-on-n0m-2l0/` | `/port-franks/` | 301 |
| `/listings/756-riverside-drive-unit-2-london-ontario-n6h-2s4/` | `/london/residential/` | 301 |
| `/listings/83707-bowers-lane-port-albert-on/` | `/huron-county/` | 301 |
| `/listings/94-mill-pond-crescent-dorchester-ontario-n0l-1g5/` | `/middlesex-county/` | 301 |
| `/listings/9791-elviage-drive-middlesex-centre-ontario-n6p-1p2/` | `/middlesex-county/` | 301 |
| `/listings/halcyon-homes-heathwoods-lambeth/` | `/new-development/halcyon-homes-heathwoods-lambeth/` | 301 |
| `/listings/halcyon-homes/` | `/new-development/halcyon-homes-heathwoods-lambeth/` | 301 |
| `/listings/landings-port-stanley-2/` | `/new-development/landings-port-stanley/` | 301 |
| `/listings/landings-port-stanley/` | `/new-development/landings-port-stanley/` | 301 |
| `/listings/new-development-sample-2/` | `/new-development/` | 301 |
| `/listings/new-development-sample/` | `/new-development/` | 301 |
| `/listings/south-of-main-beach-town-villas-grand-bend/` | `/new-development/south-of-main-grand-bend/` | 301 |
| `/listings/sunningdale-court/` | `/new-development/sunningdale-court/` | 301 |
| `/listings/wasko-lucan-townhomes-kent-villas/` | `/new-development/kent-villas-lucan/` | 301 |
| `/listings/westwood-estates-subdivision/` | `/new-development/westwood-estates-parkhill/` | 301 |
| `/moving-to-sarnia-lambton-shores-with-kids-a-parents-guide-to-the-best-neighborhoods/` | `/blog/moving-to-sarnia-and-lambton-shores-family-relocation-guide/` | 301 |
| `/neighborhood/` | `/communities/` | 301 |
| `/neighborhood/rancho-santa-fe/` | `(none)` | 410 |
| `/new-development-template/` | `/new-development/` | 301 |
| `/new-development/` | `/new-development/` | none |
| `/our-agents/` | `/our-team/` | 301 |
| `/prime-privacy-policy/` | `/prime-privacy-policy/` | none |
| `/property-states/canada/` | `/` | 301 |
| `/property-states/ontario/` | `/communities/` | 301 |
| `/property-statuses/for-sale/` | `/listings/` | 301 |
| `/property-statuses/sold/` | `/listings/` | 301 |
| `/property-types/new-development/` | `/new-development/` | 301 |
| `/property-types/residential/` | `/residential/` | 301 |
| `/property-types/single-family/` | `/residential/` | 301 |
| `/property-types/townhouse/` | `/residential/` | 301 |
| `/remodeling-projects-that-will-boost-your-homes-value/` | `/blog/remodeling-projects-that-will-boost-your-homes-value/` | 301 |
| `/residential/` | `/residential/` | none |
| `/schedule-your-investment-strategy-appointment/` | `/investing/` | 301 |
| `/seller/accepting-an-offer/` | `/sellers/` | 301 |
| `/seller/close-of-escrow/` | `/sellers/` | 301 |
| `/seller/deciding-to-sell/` | `/sellers/` | 301 |
| `/seller/escrow-inspections-appraisals/` | `/sellers/` | 301 |
| `/seller/prepare-to-sell/` | `/sellers/` | 301 |
| `/seller/select-an-agent-price/` | `/sellers/` | 301 |
| `/sellers/` | `/sellers/` | none |
| `/signs-that-now-is-the-time-to-sell-your-home/` | `/blog/signs-that-now-is-the-time-to-sell-your-home/` | 301 |
| `/sitemap/` | `/` | 301 |
| `/test-2/` | `(none)` | 410 |
| `/test/` | `(none)` | 410 |
| `/testimonials/` | `/testimonials/` | none |
| `/tips-for-first-time-homebuyers/` | `/blog/tips-for-first-time-homebuyers/` | 301 |
| `/what-is-my-home-worth/` | `/home-valuation/` | 301 |
| `COM:/` | `/commercial/` | 301 |
| `COM:/sell-commercial-property` | `/commercial/sell/` | 301 |
| `COM:/buy-commercial-property` | `/commercial/buy/` | 301 |
| `COM:/commercial-leasing` | `/commercial/leasing/` | 301 |
| `COM:/industrial-real-estate` | `/commercial/industrial/` | 301 |
| `COM:/land-development` | `/commercial/land-development/` | 301 |
| `COM:/properties` | `/commercial/properties/` | 301 |
| `COM:/southwestern-ontario` | `/commercial/southwestern-ontario/` | 301 |
| `COM:/markets/st-thomas-elgin` | `/elgin-county/commercial/` | 301 |
| `COM:/markets/woodstock-oxford` | `/oxford-county/commercial/` | 301 |
| `COM:/markets/strathroy-middlesex` | `/middlesex-county/commercial/` | 301 |
| `COM:/markets/sarnia-lambton` | `/sarnia/commercial/` | 301 |
| `COM:/markets/huron-county` | `/huron-county/commercial/` | 301 |
| `COM:/markets/perth-county` | `/perth-county/commercial/` | 301 |
| `COM:/markets/norfolk-county` | `/norfolk-county/commercial/` | 301 |
| `COM:/guides` | `/commercial/guides/` | 301 |
| `COM:/guides/commercial-property-sale-preparation` | `/commercial/guides/commercial-property-sale-preparation/` | 301 |
| `COM:/guides/commercial-acquisition-checklist` | `/commercial/guides/commercial-acquisition-checklist/` | 301 |
| `COM:/guides/commercial-lease-comparison` | `/commercial/guides/commercial-lease-comparison/` | 301 |
| `COM:/guides/london-industrial-location` | `/commercial/guides/london-industrial-location/` | 301 |
| `LPL:/` | `/long-point/bb-ranch-estates/` | 301 |
| `LPL:/blog` | `/long-point/guides/` | 301 |
| `LPL:/blog/long-point-real-estate` | `/long-point/` | 301 |
| `LPL:/blog/living-in-long-point-ontario` | `/long-point/living-in-long-point/` | 301 |
| `LPL:/blog/long-point-homes-for-sale` | `/long-point/residential/` | 301 |
| `IDX:/i/commercial-homes-for-sale` | `/commercial/properties/` | n/a |
| `IDX:/i/commercial-for-lease` | `/commercial/leasing/` | n/a |
| `IDX:/i/elgin-county` | `/elgin-county/` | n/a |
| `IDX:/i/huron-county` | `/huron-county/` | n/a |
| `IDX:/i/lambton-county` | `/sarnia/` | n/a |
| `IDX:/i/lambton-shores` | `/lambton-shores/` | n/a |
| `IDX:/i/london` | `/london/` | n/a |
| `IDX:/i/middlesex-county` | `/middlesex-county/` | n/a |
| `IDX:/i/sarnia` | `/sarnia/` | n/a |
| `IDX:/i/st-thomas` | `/st-thomas/` | n/a |
| `IDX:/i/norfolk-county` | `/norfolk-county/` | n/a |
| `IDX:/i/oxford-county` | `/oxford-county/` | n/a |
| `IDX:/i/perth-county` | `/perth-county/` | n/a |
| `IDX:/i/investments-homes-for-sale` | `/investing/` | n/a |
| `IDX:/i/land-listings` | `/vacant-land/` | n/a |
| `IDX:/i/residential-homes-for-sale-2` | `/residential/` | n/a |

## 5. Measurement

### 5.1 GA4 key events

The audit found 0 key events on the main site in 12 months (GA4 property 370650869), against 6,642 organic sessions, and only 5 form submission events since Sep 8. The new site must ship with these three key events, plus supporting events for analysis.

| Event name | Fires when | Key event | Parameters |
|---|---|---|---|
| `generate_lead` | A form submit succeeds (server confirmed, not just button click) | Yes | `form_type` (contact, valuation, listing_inquiry, showing_request, commercial_inquiry, notify_me), `page_template`, `asset_class`, `community`, `listing_id` (MLS number when on a listing), `link_location` |
| `click_to_call` | Any `tel:` link is clicked | Yes | `page_template`, `asset_class`, `community`, `link_location` (header, footer, body, sticky) |
| `click_email` | Any `mailto:` link is clicked | Yes | same as `click_to_call` |
| `view_listing` | Listing detail page view | No | `listing_id`, `community`, `asset_class`, `status` |
| `search_listings` | A search or filter is used | No | `asset_class`, `community`, `filter_count` |
| `start_valuation` | Valuation form started | No | `page_template` |

Implementation notes:

- Push events to the `dataLayer` and fire through one tag manager container so the same events work on every template. Example: `dataLayer.push({event:'generate_lead', form_type:'valuation', page_template:'community_asset', asset_class:'waterfront', community:'grand-bend'})`.
- Never send personal data (name, email, phone, address of a person) as event parameters. Do not include any agent name as a parameter.
- Register `asset_class`, `community`, `form_type` and `page_template` as custom dimensions so SEO traffic can be reported by market and asset class.
- Keep the existing GA4 property so history is not lost; add the new hostnames to the data stream. Cross domain measurement is needed while `commercial.primebrokerage.ca` and the main site both run before cutover. Link GA4 to Search Console. Exclude internal traffic and exclude `staging.` and `prototype.` hostnames (staging traffic already appears in GA4).
- Test each event with DebugView before launch and again on production.

### 5.2 Search Console properties the new site must keep

| Property | Status today | Requirement |
|---|---|---|
| `sc-domain:primebrokerage.ca` (Domain) | Not verified (step 1 of the SEO plan) | Must be verified before launch (DNS TXT at GoDaddy) so data exists from day one. Submit `https://www.primebrokerage.ca/sitemap.xml` |
| `https://commercial.primebrokerage.ca/` | Verified, owner | Keep for at least 16 months after cutover to watch redirects and the indexing of the 20 redirected URLs |
| `https://www.longpointliving.ca/` | Verified, owner | Keep. Also add the Domain property `sc-domain:longpointliving.ca` to cover the apex host (its robots file points to the non-www sitemap). Use Change of Address at cutover |
| `sc-domain:justinkonikow.com` | Not verified | Verify. It stays a separate site but needs data for the area pages |
| Bing Webmaster Tools | Unknown | Import from Search Console, submit the same sitemap |

Also required: a verified Google Business Profile with matching name, address and phone (not verified in the audit), the same business details as the `RealEstateAgent` schema.

### 5.3 Baselines and success checks

| Measure | Baseline (audit, Dec 8) | Check |
|---|---|---|
| Main site organic sessions (GA4) | 393 in Nov (peak 765 in Mar) | Monthly, same definition |
| `longpointliving.ca` clicks (GSC) | 258 since Apr 28 | After cutover, clicks to `/long-point/*` in `primebrokerage.ca` should recover to at least this level within 8 weeks |
| `commercial.primebrokerage.ca` | 3 clicks, 617 impressions; sitemap report shows 0 of 20 indexed (unreliable, home page inspects as indexed) | Track indexed count of `/commercial/*` weekly using URL Inspection on a sample, not only the sitemap report |
| Keywords | `keyword-tracking.csv` primary keywords | 30 day ranking baseline after the two new properties start collecting data, then monthly |
| Redirect health | n/a | Zero 404s on mapped URLs, zero redirect chains, weekly for 8 weeks |
| Index coverage | n/a | Indexed URLs vs submitted sitemap URLs per sitemap |

## 6. Open items for Justin or the team

1. Resolved in review: no individual sold listings or prices on public pages; sourced aggregate market statistics are fine. Still to confirm: which aggregate statistics source and licence to use for the market report pages.
2. Root level community URLs (`/grand-bend/`) or the `/communities/` prefix (section 1.2). The brief asked for root; the prototype currently uses the prefix.
3. Cutover timing for the two consolidations (recommend: same day as the new site).
4. Resolved in review: address 302-200 Villagewalk Boulevard, London, ON N5X 0A6; phone 519-473-9992; LinkedIn company page `the-closers-real-estate-professionals`; no opening hours in schema yet. Still to do: update the commercial.primebrokerage.ca footer, which still shows a previous postal code (needs repo access).
5. Resolved in review: Ipperwash and towns with no listings stay P3 and are not written now. Other not yet confirmed towns (Forest, Thedford, Goderich, Port Dover and others) stay out of the plan until a listing or mandate exists.
6. Farms stays a placeholder until Justin releases it.
7. Resolved in review: `/long-point/vacant-land/` does not show BB Ranch lot availability, lot numbers or pricing. The agreed BB Ranch wording is used on all BB Ranch references. Lot availability may be added later only if it is sourced and dated.
