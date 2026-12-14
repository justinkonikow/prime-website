# VOW compliance audit

Agreement: PropTx VOW Datafeed Agreement, the signed copy supplied for this audit (VOW Datafeed Agreement 1855609). Best practices: PropTx “Virtual Office Website Best Practises,” including Appendix B.

Site this audit covers: the Next.js app on `cursor/nextjs-frontend-f4e4`, which is the build intended for `prototype.primebrokerage.ca` before the registered URL moves to `www.primebrokerage.ca`.

Phase 1, which this build implements: sold search is a password-protected area for PRIME Members (brokers and salespersons) and for a PropTx reviewer account. It is residential only. It uses sample fixtures unless a live feed is explicitly approved. This audit did not call the live feed and did not use feed records.

Public active listings and authenticated sold search use different tokens. `AMPRE_IDX_TOKEN` is the only credential for unauthenticated residential listing calls to `https://query.ampre.ca/odata/Property` (`/`, `/listings/`, `/listings/[key]/`, `/api/listings`). `TREB_VOW_TOKEN` is limited to signed-in VOW routes (`/sold/`, `/api/sold`). If `AMPRE_IDX_TOKEN` is unset, public listing pages fail closed with `reason: missing_idx_token` and do not show sample rows. Upstream IDX failures log the HTTP status and a short OData error code and message. They do not log the token, request headers, or listing rows. Logout stores the session id until its expiry under `MEMBER_DIRECTORY` or `VOW_AUDIT_DIRECTORY` (memory only when neither directory is set), so a replayed `prime_member` cookie is rejected before the 60-minute timeout.

Phase 2, consumer registration under Appendix B, is on. The brokerage confirmed PropTx VOW approval and the sold feed. `consumerRegistrationEnabled()` in `lib/vow-policy.mjs` returns true. Sold rows are still withheld until the visitor verifies an email and accepts the current terms. The reviewer account is unchanged.

## Definitions that drive the site

| Term | Meaning used here | How the site treats it |
|---|---|---|
| VOW | Up to three secure password-protected sites, or a feature of a site, through which the Member provides brokerage services for the Purpose. The URL is disclosed to PropTx. | Phase 1 VOW is the `/sold/` area only. The rest of the site is public marketing and does not show sold listing information. |
| Consumer | A person with whom the Member has a lawful broker-consumer relationship. | Not enrolled in phase 1. Appendix B is specified and disabled. |
| Member | A PropTx member, including the brokerage’s brokers and salespersons. | A roster email with an individual scrypt password in `MEMBER_DIRECTORY`. The shared preview password is refused when a live token is configured. Role `agent`. |
| Purpose | Display of listing information from the VOW data feed for consumers with a bona fide interest in the purchase, sale, or lease of the residential property type offered, and for the Member’s related residential brokerage work. | Sold search is residential only. Commercial, lease, and rentals are dropped. The screen says it is not full MLS® access. |
| Listing Information | MLS® listing content from the feed, including later changes. | Only rows returned by the feed adapter are shown. Sample mode is labeled synthetic and is not described as MLS® data. |

## Agreement clauses that affect the website

| Clause | Requirement | Status | Where | Evidence |
|---|---|---|---|---|
| 1.1, 2.1–2.4 | The VOW follows the agreement and the VOW Policy and Rules. The brokerage is responsible for access. | Met for phase 1 controls in this repo. Policy changes after this agreement are a human follow-up. | This document | — |
| 3.2 VOW | Password-protected website or feature, URL disclosed to PropTx. | Met for `/sold/`. URL registration is a PropTx form, not code. | `app/sold/page.tsx` | `fixture sign-in expires after 60 minutes` |
| 3.2 Consumer | Lawful broker-consumer relationship before consumer access. | Not applicable for phase 1. Specified in Phase 2. | `lib/vow-policy.mjs` | `consumer registration stays off` |
| 3.2 Member | Brokers and salespersons of the brokerage. | Met. Roster email. Reviewer is a separate role. | `lib/member-session.mjs`, `lib/roster.mjs` | `fixture sign-in expires after 60 minutes` |
| 3.2 Purpose | Residential brokerage use for bona fide consumers, not other businesses. | Met. Residential types only. Commercial rows withheld. | `lib/sold-search.mjs` `classifySoldRow` | `rentals, missing permission, missing brokerage and city boundaries stay out` |
| 4.1 | License is only for the Purpose. Non-exclusive, non-transferable, revocable. | Met for the website. Live calls stay off until `VOW_MEMBER_DISPLAY_APPROVED=1` and a token are set. | `lib/sold-search.mjs` `createAmpreSoldFeed` | `live adapter refuses to call the feed without approval` |
| 4.2, 4.3, fees | Fees and payment default. | Not applicable to the website. | — | — |
| 5.1 | Receive the feed only by PropTx’s method. | Met. The live adapter allows only `https://query.ampre.ca/odata`. | `lib/sold-search.mjs` | `live adapter refuses to call the feed without approval and stays on the AMPRE host` |
| 5.2 | Keep the VOW open to PropTx and participating members for compliance monitoring. | Met. Reviewer role from `PROPTX_REVIEWER_EMAIL` and `PROPTX_REVIEWER_PASSWORD`. CLI `scripts/provision-vow-reviewer.mjs` records the provisioning and does not print or hard-code the password. | `lib/member-session.mjs`, `scripts/provision-vow-reviewer.mjs` | `reviewer access comes only from the environment` |
| 5.3, 5.5, 5.6 | PropTx may interrupt the feed. The member accepts internet and equipment risk. | Not applicable to code behaviour. The UI says search can be unavailable. | `app/sold/page.tsx` | — |
| 5.4 | Security measures and an audit trail of activity, available to PropTx after a suspected breach. | Met for login, denied login, logout, search, sold detail view, and blocked export. The log stores actor, role, time, city, count, listing key, session id, and client IP. It does not store passwords, tokens, or listing records. | `lib/vow-audit.mjs`, login, sold, and export routes | `notices, password policy, inactivity and audit logging` |
| 5.7 | Notify PropTx of a breach or unauthorized use. | Partial. The site can log the event. Sending the notice to PropTx is a person, not a program. | `lib/vow-audit.mjs` | — |
| 5.8 | Member is responsible for data integrity from their use. | Not applicable to a code control. | — | — |
| 6.1 | Comply while using listing information. | Met by the controls below. | — | — |
| 6.2(a) | No use outside the agreement. No giving feed content to an AI system, and no using an AI system to produce content from it. | Met on the site: no analytics event may carry a listing id, address, or price, and GA is not loaded on `/sold/`. This audit used fixtures only. Staff must not paste feed records into an AI tool. | `components/AnalyticsGate.tsx`, `lib/vow-policy.mjs` | `analytics cannot carry listing fields` |
| 6.2(b) | Do not let another person or business use the feed, and do not run a service bureau. | Met. No second product is fed from this search. | `app/api/sold/route.ts` | `signed-out search is refused` |
| 6.2(c) | Do not use another participant’s password or access code. | Met. Member and reviewer credentials are separate environment values. | `lib/member-session.mjs` | `reviewer access comes only from the environment` |
| 6.2(d) | Protect passwords, prevent scraping and mining, watch for it, and tell PropTx if it happens. | Partial. HttpOnly cookie, password policy, 60-minute inactivity, rate limits, and no bulk export. There is no separate scraper-detection product, and notice to PropTx is manual. | `lib/vow-rate-limit.mjs`, `lib/member-session.mjs` | `bulk export is refused, searches are rate limited` |
| 6.2(e), (k), (l) | Do not bypass PropTx security, scrape their servers, or reverse engineer their software. | Met. The live client does not disable TLS checks and rejects any host other than the agreed AMPRE host. | `lib/sold-search.mjs` | `stays on the AMPRE host` |
| 6.2(f), (g), (h), (r) | Do not copy, alter, merge, download, sell, or syndicate feed content, except a derivative used only for residential brokerage on the VOW. | Met. CSV export returns 403. The sold-to-list percent is calculated on the page for the member and is not written back to a feed field. | `app/api/sold/export/route.ts` | `bulk export is refused` |
| 6.2(i) | Do not use the feed for another purpose. | Met. Residential member search only. | `lib/sold-search.mjs` | `nonResidential` case in `rentals, missing permission...` |
| 6.2(j) | No robot, spider, or AI system used to copy the feed. | Met for this app. Rate limits apply to login and search. | `lib/vow-rate-limit.mjs` | `searches are rate limited` |
| 6.2(m)–(t) | No abusive use, no strain, no false claim of affiliation, no prejudice to PropTx or TRREB. | Met. The page does not say PropTx endorses PRIME. It says the data is PropTx’s and access is not the full system. | `app/sold/page.tsx` | notices test |
| 6.3(a) | Show only listings from the VOW data feed. | Met when the live adapter is on. Fixture mode shows labeled synthetic rows and refuses to call the live host. Seller opt-out (`InternetEntireListingDisplayYN` not true) is hidden. | `lib/sold-search.mjs` | `rentals, missing permission...` |
| 6.3(b) | At most 100 listings viewed or retrieved per inquiry. | Met. `INQUIRY_CAP` is 100. A larger match is marked capped. | `lib/sold-search.mjs` | `one member inquiry returns at most 100 listings` |
| 6.3(c) | Listing brokerage on every record, including thumbnails, same font and size as the other details, not separated by a different font or colour. | Met. Rows without a brokerage are dropped. The card line uses the same 14px and colour as the other detail lines. | `components/SoldView.tsx`, `app/claude.css` | `missing brokerage` case |
| 6.3(d) | Any listing from another source must name that source. | Met. No second feed is mixed in. Synthetic preview rows are named as synthetic in the banner. | `components/SoldView.tsx` | fixture banner text |
| 6.3(e) | The operating member’s contact details stay visually separate from another brokerage’s listing. | Met. PRIME’s phone and email stay in the site chrome. The card names the listing brokerage. | `components/SoldView.tsx`, `components/Chrome.tsx` | — |
| 6.3(f) | Do not change feed content. Reformatting may only choose fields by objective criteria such as place or property type. | Met. Filters are city, date, type, price, and beds/baths. Missing prices stay missing. | `lib/vow-data.mjs`, `lib/sold-search.mjs` | `price, beds and baths filter without turning a missing number into zero` |
| 6.3(g) | Each VOW URL, and any change, is pre-approved by the Broker of Record in PropTx’s system. | Not applicable to code. Open business item. | — | — |
| 6.3(h) | Refresh displayed feed information at least every 24 hours. | Met as a gate: data older than 24 hours is not shown, and the page shows the last-updated time. A scheduled live pull is not running because live access is not approved. | `lib/vow-policy.mjs` `assertFeedFresh`, `components/SoldView.tsx` | `refuses stale data` |
| 6.3(i) | Notice that the information is deemed reliable but is not guaranteed accurate by PROPTX. | Met. Exact sentence. | `lib/vow-policy.mjs` `VOW_RELIABLE_NOTICE` | `notices, password policy, inactivity and audit logging` |
| 6.3(j) | Do not claim full access to PropTx’s MLS® System. | Met. Exact opposite is stated on the page. | `VOW_NOT_FULL_ACCESS_NOTICE` | notices test |
| 6.3(k) | Prominent notice that use is only for consumers with a bona fide interest, and not for a commercial or other purpose. | Met. The agreement’s sample sentence is used verbatim. | `VOW_BONA_FIDE_NOTICE` | notices test |
| 6.4 | An AVP has no independent rights. | Not applicable. No AVP access codes are issued by this app. | — | — |
| 7.1–7.5 | PropTx, TRREB, and the associations own the intellectual property. No conflicting trademark filing. | Met as a notice. Corporate filings are not code. | `VOW_COPYRIGHT_NOTICE` | notices test |
| 7.6 | Keep copyright, trademark, and other feed notices. Do not remove them. | Met on the VOW page. | `app/sold/page.tsx` | notices test |
| 8 | Confidentiality of the feed. | Met by not placing sold records on public pages, in the sitemap, in JSON-LD, or in analytics. | `lib/seo-catalog.mjs`, `lib/structured-data.mjs` | `public pages do not carry sold records` |
| 9.1–9.2 | PIPEDA for personal information collected with the feed, and for personal information inside listings. | Partial. The public privacy page exists. A consumer “remove my information” workflow is phase 2, because consumers are not enrolled. Seller display flags are already honoured. | `app/prime-privacy-policy/page.tsx`, `classifySoldRow` | permission test |
| 9.3–9.4 | PropTx privacy policy and consent to email an AVP. | Not applicable until an AVP is designated. | — | — |
| 10–14 | Disclaimer, liability, indemnity, term, cure, assignment, notice addresses. | Not applicable to website behaviour, except that the page does not promise accuracy. | `VOW_RELIABLE_NOTICE` | notices test |

## Best practices

| Item | Requirement | Status | Where | Evidence |
|---|---|---|---|---|
| VOW definition | Password-protected site or area for brokerage services. | Met. `/sold/` requires a session. | `app/sold/page.tsx` | sign-in test |
| 1–9 | Broker of Record signs before access. No use before PropTx approval. One set of access codes. URL cannot already carry another feed. | Not applicable to runtime code. Open business items. Live access stays disabled until `VOW_MEMBER_DISPLAY_APPROVED=1`. | `createAmpreSoldFeed` | live adapter test |
| 10, 12, 13, 18 | Feed only for this member’s residential brokerage VOW. No redirection, no product for the AVP, no other purpose. | Met for phase 1. | `lib/sold-search.mjs` | residential filter test |
| 15, 45–54 | PropTx reviews the site, survey, and audits. | Not code. The reviewer login is the access path for that review. | `scripts/provision-vow-reviewer.mjs` | reviewer test |
| 20(i), 32 | Do not change or merge feed listings. | Met. See 6.3(f). | `lib/sold-search.mjs` | filter test |
| 20(ii) | Consumer searches max 100. | Met for the member inquiry as well. | `INQUIRY_CAP` | 100-listing test |
| 20(iii) | Brokerage identified, same font and colour. | Met. | `SoldView` | brokerage test |
| 20(iv) | Other sources identified. | Met. | fixture banner | — |
| 20(v) | Content unchanged from PropTx. | Met. | `lib/vow-data.mjs` | missing price stays null |
| 20(vi) | Refresh at least every 24 hours. | Met as a refusal of stale data, with the time shown. | `assertFeedFresh` | stale-data test |
| 20(vii) | Member contact separate from other brokerages’ listings. | Met. | card vs chrome | — |
| 21, 22 | Password protection and the bona fide / not-guaranteed notices. | Met. Phase 1 users are members and the reviewer, not the public. | `app/sold/page.tsx` | notices test |
| 23, 24, Appendix B | Consumer name, verified email, terms, username, 90-day password. | Met. Free registration stores the acceptance time and terms version, and sold search waits for the verified email. | `app/account/page.tsx`, `lib/vow-accounts.mjs` | `terms acceptance, timeout and audit` |
| 25 | Security against scraping and a 60-minute inactivity timeout. | Met. Session `lastActivityAt` plus `expiresAt` are 60 minutes. A signed-in visit to `/sold/` refreshes that window. | `lib/member-session.mjs`, `app/sold/activity.ts` | `expires after 60 minutes` |
| 26 | Exclude realtors from consumer access, follow up with frequent users, track suspicious use. | Not applicable for phase 1 consumer access. Member access is the opposite: it is for PRIME brokers and salespersons. Suspicious use is the audit log plus rate limit. | `lib/vow-audit.mjs` | audit test |
| 27–30 | Further PropTx access rules, audit trail, and access for PropTx to monitor traffic. | Met for the reviewer role and the audit log. | reviewer login, `lib/vow-audit.mjs` | reviewer test |
| 31 | Copyright notice in favour of PropTx, updated when PropTx publishes a new one. | Met with the notice in `VOW_COPYRIGHT_NOTICE`. A later PropTx wording change has to be copied in. | `lib/vow-policy.mjs` | notices test |
| 33 | Do not claim full MLS® access. | Met. | `VOW_NOT_FULL_ACCESS_NOTICE` | notices test |
| 34, 35 | PIPEDA privacy policy and removal of personal information, then tell PropTx and the listing brokerage. | Partial. Privacy page exists. The removal-and-notify workflow is phase 2. | `app/prime-privacy-policy/page.tsx` | — |
| 36, 37 | Do not display a listing the seller directed not to display. | Met. `InternetEntireListingDisplayYN` must be true. | `classifySoldRow` | permission test |
| 38 | No listings dated before 2003. | Met in `mapSoldRecord` / the sold record rules. | `lib/vow-data.mjs` | existing VOW record tests |
| 39 | Do not share the feed or credentials. | Met. Credentials stay in the environment. | `.env.example` | reviewer test |
| 40 | Do not merge feeds or monetize them. Derivative tools only for residential brokerage. | Met. No public sold module and no CSV. | export route | bulk export test |
| 41–44, Appendix A | Archive data, RESO endpoint, image counts, `internet` / `disp_addr` flags. | Not applicable for phase 1. Archive access is not requested. Display flags for address and internet are already honoured on current rows. | `lib/vow-data.mjs` | address-withheld test |
| Appendix B | Consumer terms of use. | Met. The visitor opens the terms, then accepts that version. | `lib/vow-terms.mjs` | `terms acceptance, timeout and audit` |
| Appendix C | Compliance survey. | Not applicable to the website. A person completes it. | — | — |

## Password policy

Best Practices item 25 and agreement §6.2(d) require reasonable precautions and a 60-minute inactivity timeout. Appendix B, which is phase 2, adds a unique username and password and a 90-day password life for consumers.

Phase 1 applies these rules to the member and reviewer passwords:

- At least 12 characters, with a lower-case letter, an upper-case letter, and a digit.
- No spaces. Not the email address. Not a password that contains `password`, `proptx`, `primebrokerage`, or `changeme`.
- If `MEMBER_PASSWORD_ISSUED_AT` or `PROPTX_REVIEWER_PASSWORD_ISSUED_AT` is set, the password is refused after 90 days.
- The session ends 60 minutes after the last accepted request.
- A failed configuration returns 503 rather than accepting a weak password.

The character recipe is this site’s reading of “reasonable security precautions.” PropTx’s papers do not publish a character list.

## What is withheld from the public

- `/sold/` is `noindex` and is not in any sitemap. `robots.txt` disallows `/sold` when the site is public, and disallows everything until `PRIME_PUBLIC=1`.
- Public SEO pages say individual sold listings and prices are not published. They do not contain sample sold records.
- `listingJsonLd` returns null for a sold price or sold status even if listing display is approved.
- GA4 is omitted on `/sold/`. Events elsewhere cannot include listing id, address, or price fields.

## Phase 2 specification (built)

`consumerRegistrationEnabled()` returns true. Appendix B requires all of the following before a consumer can search:

1. The consumer gives their name and a valid email. PRIME sends a confirmation email. Access starts only after that address is verified and the consumer has agreed to the terms.
2. A username and password unique on this VOW. One email, one username. Passwords last at most 90 days and then must be renewed. PRIME keeps the name, email, username, and current password for at least 180 days after the password expires, and can give that record to PropTx if PropTx identifies a suspected breach.
3. The consumer opens a Terms of Use that says, at least: they are in a lawful broker-consumer relationship; MLS® data is for their personal non-commercial use; they have a bona fide interest in the purchase, sale, or lease of the property type offered; they will not copy, redistribute, or scrape the data; they acknowledge PropTx’s ownership and copyright; they will not display or sell listing information; a click is enough once they have opened the terms; the terms create no financial obligation and no representation agreement; PropTx and other members may access the VOW to check compliance.
4. A privacy policy that states how personal information is collected, used, and disclosed, including sharing with PropTx for audit or legal purposes, and the consumer consents.
5. Realtors are excluded from consumer access. Frequent or commercial-looking use is reviewed. A request to remove personal information is honoured, and PropTx and the listing brokerage are told so the listing can be set not to display.
6. The same 100-listing cap, brokerage display, 24-hour refresh, notices, copyright line, and audit log apply to consumer sessions.

A verified consumer can search. The account is stored with a scrypt password hash under the consumer directory beside the member directory. Marketing consent is a separate unchecked checkbox. The session ends after 60 minutes without activity.

## Tests

- `tests/vow-phase1.test.mjs`
- `tests/sold-search.test.mjs`
- Existing VOW record tests for permission, attribution, and pre-2003 dates remain in the suite.
