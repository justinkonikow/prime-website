# Wave 7 audit

Full-template benchmark audit for launch on Tuesday, January 12, 2027. Screenshots used synthetic MLS fixtures only. Desktop is 1440x900. Phone is 390x844. Each route was captured as a first viewport and a full page.

Bar: HouseSigma for MLS templates (photo mosaic, jump tabs, rich specs, rooms, history, schools, mortgage, comparables, sticky inquiry card). Sotheby's International Realty and SERHANT. for brand templates (editorial type, generous whitespace, cinematic imagery, dark navy and warm ivory, clear lead capture).

Scores are 1 to 10. Wave 7 fixes the three lowest templates and any real bug found on the way.

## Before scorecard

| Template | Route | Phone | Desktop | Score | Benchmark |
| --- | --- | ---: | ---: | ---: | --- |
| Home | `/` | 8 | 8 | 8 | Sotheby's / SERHANT. |
| Map search | `/listings/?view=map` | 8 | 8 | 8 | HouseSigma |
| List search | `/listings/` | 6 | 5 | 5 | HouseSigma |
| London board | `/london/` | 8 | 8 | 8 | HouseSigma |
| Huron County board | `/huron-county/` | 5 | 5 | 5 | HouseSigma |
| Byron submarket | `/london/byron/` | 8 | 8 | 8 | HouseSigma |
| Listing detail | `/listings/SYNTHLONDON1/` | 8 | 8 | 8 | HouseSigma |
| Sold detail | `/sold/SYN-LON-0001/` | 4 | 4 | 4 | HouseSigma |
| Sold search | `/sold/` | 7 | 7 | 7 | HouseSigma |
| Featured listings | `/featured-listings/` | 6 | 6 | 6 | HouseSigma |
| Sellers | `/sellers/` | 8 | 8 | 8 | Sotheby's / SERHANT. |
| Home valuation | `/home-valuation/` | 6 | 6 | 6 | Sotheby's / SERHANT. |
| Buyers | `/buyers/` | 8 | 8 | 8 | Sotheby's / SERHANT. |
| Waterfront | `/waterfront/` | 8 | 8 | 8 | Sotheby's / SERHANT. |
| Farms | `/farms/` | 8 | 8 | 8 | Sotheby's / SERHANT. |
| Commercial | `/commercial/` | 8 | 8 | 8 | Sotheby's / SERHANT. |
| New development | `/new-development/` | 8 | 8 | 8 | Sotheby's / SERHANT. |
| Recreational | `/recreational/` | 8 | 8 | 8 | Sotheby's / SERHANT. |
| Investing | `/investing/` | 8 | 8 | 8 | Sotheby's / SERHANT. |
| Communities | `/communities/` | 8 | 8 | 8 | Sotheby's / SERHANT. |
| Our Team | `/our-team/` | 7 | 7 | 7 | Sotheby's / SERHANT. |
| Agent profile | `/agents/justin-konikow/` | 8 | 8 | 8 | Sotheby's / SERHANT. |
| Find an agent | `/find-an-agent/` | 7 | 7 | 7 | Sotheby's / SERHANT. |
| Market insights | `/market-insights/` | 7 | 7 | 7 | Sotheby's / SERHANT. |
| Blog | `/blog/` | 8 | 8 | 8 | Sotheby's / SERHANT. |
| Account | `/account/` | 6 | 6 | 6 | Sotheby's / SERHANT. |
| Contact | `/contact-us/` | 7 | 7 | 7 | Sotheby's / SERHANT. |
| About | `/about/` | 8 | 8 | 8 | Sotheby's / SERHANT. |
| 404 | `/this-page-does-not-exist-r69/` | 8 | 8 | 8 | Sotheby's / SERHANT. |

## Defects by template

### Home, 8
Cinematic hero, pill search, and navy system are in place. Phone chips sit close to the 44px line. The first viewport is strong. Remaining gap is editorial quiet, not a broken layout.

### Map search, 8
Warm map, price pins, pill search, and the preview card match the HouseSigma pattern. Phone map fills the viewport. Desktop split is clear.

### List search, 5
Desktop first viewport is the open filter grid. No listing card is visible above the fold. Phone shows the search chrome and only the top of the first card, because the long results sentence and the watch button sit above the grid. Filters on desktop do not use the Wave 6 pill drawer. This is the MLS list template and it does not yet read as HouseSigma.

### London board, 8
Map, pins, and the first card are present. Editorial guide sits under the board. Phone map is usable.

### Huron County board, 5
The page title and search chrome render, then the board says nothing is listed. No map and no cards. The board searches the city name Huron County, while listings sit in Goderich, Bluewater, South Huron, and the other county municipalities. Elgin County has the same empty board. The empty state is a plain sentence with two boxy buttons. No community chips.

### Byron submarket, 8
Count line, map, and pins are present. Guide follows the board.

### Listing detail, 8
Desktop mosaic, jump tabs, spec strip, and sticky inquiry card are in place. Phone gallery and Book Tour bar work. The MLS number wraps so the key sits alone on the next line. That wrap is a real layout bug and is fixed in this wave. The rest of the template stays for Wave 8 polish if a later pass wants a 9.

### Sold detail, 4
Signed-out visitors see a bare heading and a utilitarian member form. No hero, no benefit framing, no create-account path in the card, and four notice boxes stacked under a small Sign in button. This is the lowest template on the site.

### Sold search, 7
The Wave 4 hero is present. The member form under it is still the same boxy gate.

### Featured listings, 6
Navy hero and collection tabs are clear. On phone the hero, tabs, and search consume the first viewport, so no card is visible. Desktop repeats the open filter grid from list search. Collection tabs are 40px tall.

### Sellers, 8
Cinematic hero and valuation form. Form fields are still plain. Brokerage address stays in the footer.

### Home valuation, 6
No hero. Breadcrumb, heading, and a plain form. The contact email sits directly under the form. Proof cards and the media showcase come later. This is below the seller bar.

### Buyers, 8
Navy search panel, chips, and a streetscape photo. Phone first viewport is the search card.

### Asset-class hubs, 8
Waterfront, farms, commercial, new development, recreational, and investing each have a cinematic hero, specialist CTA, and lead form. Farms and recreational repeat the specialist CTA in the hero. Cards and forms are consistent.

### Communities, 8
Hero and market cards with place photography. Closing CTA is present.

### Our Team, 7
Founders photo is small beside the heading. The directory is a dense card grid rather than an editorial roster. Phone under the intro is a plain link.

### Agent profile, 8
Navy profile band, benefit-framed credentials, listings, and a contact card. Phone stacks the form under the profile.

### Find an agent, 7
No photographic hero. The referral panel and form are clear, but the page reads as a form template.

### Market insights, 7
Navy banner, then a photo block, then regional cards. Not a full-bleed editorial hero.

### Blog, 8
Cinematic hero, featured story, and category chips.

### Account, 6
Plain sign-up form, no hero, sparse desktop column. Required agreements are a long checklist. Sign-in is the same plain form.

### Contact, 7
Clear form and the London headquarters card with the brokerage address, which belongs here. No cinematic hero. Phone stacks the office card under the form.

### About, 8
Cinematic hero, founders, recognition framed as a client standard, closing CTA.

### 404, 8
Branded hero, search, and quick links.

## Wave 7 fixes

The three lowest templates:

1. Sold detail, score 4. Luxury member gate with a hero, benefit list, and a create-account path. Sold prices stay behind sign-in.
2. List search, score 5. Collapse the desktop filter grid behind the Filters control so listing cards sit above the fold. Compact the phone results line so a card is visible.
3. Huron County board, score 5. Search the county municipalities, show synthetic cards and the map, and add community chips. Apply the same county search to Elgin County, which was empty for the same reason.

Also fixed as real bugs: the MLS number wrap on listing detail, and featured collection tabs under 44px.

## After scorecard

Second screenshot pass used the same synthetic fixtures. Phone and desktop are scored separately. A template is ready only when both are at least 9.

| Template | Before | After phone | After desktop | After | Notes |
| --- | ---: | ---: | ---: | ---: | --- |
| Home | 8 | 8 | 8 | 8 | Unchanged. Wave 8. |
| Map search | 8 | 8 | 8 | 8 | Unchanged. Wave 8. |
| List search | 5 | 9 | 9 | 9 | Filters sit behind the Filters control. Cards, price, and specs are in the first viewport. |
| London board | 8 | 9 | 9 | 9 | Desktop filters now collapse the same way. Map and the first card stay above the fold. |
| Huron County board | 5 | 9 | 9 | 9 | County search returns Bayfield and Goderich fixtures. Chips, map, and card are present. |
| Byron submarket | 8 | 8 | 8 | 8 | Unchanged. Wave 8. |
| Listing detail | 8 | 8.5 | 8.5 | 8.5 | MLS number stays on one line. The inquiry card is sticky, and it still starts below the desktop fold. Wave 8. |
| Sold detail | 4 | 9 | 9 | 9 | Hero, member card, benefits, and create-account path. Sold prices stay behind sign-in. |
| Sold search | 7 | 8 | 8 | 8 | Shared member card improved. The page above the card is still plain. Wave 8. |
| Featured listings | 6 | 6 | 7 | 6.5 | Tabs are 44px and desktop filters collapse. No listing card is in the first viewport. Wave 8. |
| Sellers | 8 | 8 | 8 | 8 | Unchanged. Wave 8. |
| Home valuation | 6 | 6 | 6 | 6 | Unchanged. Wave 8. |
| Buyers | 8 | 8 | 8 | 8 | Unchanged. Wave 8. |
| Waterfront | 8 | 8 | 8 | 8 | Unchanged. Wave 8. |
| Farms | 8 | 8 | 8 | 8 | Unchanged. Wave 8. |
| Commercial | 8 | 8 | 8 | 8 | Unchanged. Wave 8. |
| New development | 8 | 8 | 8 | 8 | Unchanged. Wave 8. |
| Recreational | 8 | 8 | 8 | 8 | Unchanged. Wave 8. |
| Investing | 8 | 8 | 8 | 8 | Unchanged. Wave 8. |
| Communities | 8 | 8 | 8 | 8 | Unchanged. Wave 8. |
| Our Team | 7 | 7 | 7 | 7 | Unchanged. Wave 8. |
| Agent profile | 8 | 8 | 8 | 8 | Unchanged. Wave 8. |
| Find an agent | 7 | 7 | 7 | 7 | Unchanged. Wave 8. |
| Market insights | 7 | 7 | 7 | 7 | Unchanged. Wave 8. |
| Blog | 8 | 8 | 8 | 8 | Unchanged. Wave 8. |
| Account | 6 | 6 | 6 | 6 | Unchanged. Wave 8. |
| Contact | 7 | 7 | 7 | 7 | Unchanged. Wave 8. |
| About | 8 | 8 | 8 | 8 | Unchanged. Wave 8. |
| 404 | 8 | 8 | 8 | 8 | Unchanged. Wave 8. |

Elgin County had the same empty-board bug as Huron County. It now searches St. Thomas and Central Elgin and shows the synthetic cards.

## After screenshots

- Sold detail desktop: `/opt/cursor/artifacts/wave7_sold_detail_desktop_viewport.png` and `/opt/cursor/artifacts/wave7_sold_detail_desktop_full.png`
- Sold detail phone: `/opt/cursor/artifacts/wave7_sold_detail_mobile_viewport.png` and `/opt/cursor/artifacts/wave7_sold_detail_mobile_full.png`
- List search desktop: `/opt/cursor/artifacts/wave7_list_search_desktop_viewport.png` and `/opt/cursor/artifacts/wave7_list_search_desktop_full.png`
- List search phone: `/opt/cursor/artifacts/wave7_list_search_mobile_viewport.png` and `/opt/cursor/artifacts/wave7_list_search_mobile_full.png`
- Huron County desktop: `/opt/cursor/artifacts/wave7_huron_county_desktop_viewport.png` and `/opt/cursor/artifacts/wave7_huron_county_desktop_full.png`
- Huron County phone: `/opt/cursor/artifacts/wave7_huron_county_mobile_viewport.png` and `/opt/cursor/artifacts/wave7_huron_county_mobile_full.png`

## Wave 8

Wave 8 raises the templates that were still at 6 or 7. Scores and screenshots are in `docs/wave8-audit.md`.

| Template | Wave 7 | Wave 8 |
| --- | ---: | ---: |
| Featured listings | 6.5 | 9 |
| Home valuation | 6 | 9 |
| Our Team | 7 | 9 |
| Find an agent | 7 | 9 |
| Market insights | 7 | 9 |
| Account | 6 | 9 |
| Contact | 7 | 9 |

Templates still below 9 after Wave 8: Home, Map search, Byron, Listing detail, Sold search, Sellers, Buyers, Waterfront, Farms, Commercial, New development, Recreational, Investing, Communities, Agent profile, Blog, About, 404.
