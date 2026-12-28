# Wave 9 audit

HouseSigma pass for the four search templates that were still below 9 after Wave 8. Screenshots used synthetic MLS fixtures only. Desktop is 1440x900. Phone is 390x844.

This pass follows the tightened Wave 9 scope: listing detail, sold search, map search, and the Byron neighbourhood board. Brand templates that were still at 8 were left for a later pass.

Scores are 1 to 10. A template is ready only when both phone and desktop are at least 9.

## Before and after

| Template | Route | Before | After phone | After desktop | After |
| --- | --- | ---: | ---: | ---: | ---: |
| Listing detail | `/listings/SYNTHLONDON1/` | 8.5 | 9 | 9 | 9 |
| Sold search | `/sold/` | 8 | 9.5 | 9.5 | 9.5 |
| Map search | `/listings/?view=map` | 8 | 9 | 9 | 9 |
| Byron submarket | `/london/byron/` | 8 | 9 | 9 | 9 |

`/map-search/` still redirects to `/listings/?view=map`.

## What changed

### Listing detail, 8.5 to 9
The desktop inquiry card sits beside the photo mosaic and the key specs in the first 1440x900 viewport. Jump tabs now open Overview, Details, Rooms, History, Schools, Mortgage, Comparables, and Map. History and schools come from the synthetic fixture. Phone keeps the sticky Book Tour bar. The detail footer stays the muted single line `SYNTHLONDON1, Synthetic Brokerage`.

### Sold search, 8 to 9.5
The hero states the member value, and a locked synthetic preview grid shows area cards with a Sold price locked badge. No sold price is rendered while signed out. Sign in and create account stay next to the preview on desktop, and the first locked card is visible on phone.

### Map search, 8 to 9
Desktop keeps a wider map beside the list, with card hover selecting the matching price pin. Phone keeps the Map and List toggle, the filter sheet, and 44px map controls. Searches for london ontario, London, ON, and Byron return synthetic fixtures. A nonsense query shows the empty state, and Reset all restores the fixture list.

### Byron, 8 to 9
The shared area board opens with the Springbank Park point of interest, then the HouseSigma map and synthetic Byron cards. The neighbourhood guide and lead form stay below the board. The London office address stays off the form. The same point of interest hero treatment is on the shared submarket template.

## Screenshots

- Listing detail desktop: `/opt/cursor/artifacts/wave9/listing_detail_desktop_1440_viewport.png` and `/opt/cursor/artifacts/wave9/listing_detail_desktop_1440_full.png`
- Listing detail phone: `/opt/cursor/artifacts/wave9/listing_detail_phone_390_viewport.png` and `/opt/cursor/artifacts/wave9/listing_detail_phone_390_full.png`
- Sold search desktop: `/opt/cursor/artifacts/wave9/sold_search_desktop_1440_viewport.png` and `/opt/cursor/artifacts/wave9/sold_search_desktop_1440_full.png`
- Sold search phone: `/opt/cursor/artifacts/wave9/sold_search_phone_390_viewport.png` and `/opt/cursor/artifacts/wave9/sold_search_phone_390_full.png`
- Map search desktop: `/opt/cursor/artifacts/wave9/map_search_desktop_1440_viewport.png` and `/opt/cursor/artifacts/wave9/map_search_desktop_1440_full.png`
- Map search phone: `/opt/cursor/artifacts/wave9/map_search_phone_390_viewport.png` and `/opt/cursor/artifacts/wave9/map_search_phone_390_full.png`
- Byron desktop: `/opt/cursor/artifacts/wave9/byron_desktop_1440_viewport.png` and `/opt/cursor/artifacts/wave9/byron_desktop_1440_full.png`
- Byron phone: `/opt/cursor/artifacts/wave9/byron_phone_390_viewport.png` and `/opt/cursor/artifacts/wave9/byron_phone_390_full.png`
