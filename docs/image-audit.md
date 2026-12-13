# Image audit

PRIME sells in Southwestern Ontario: London, Lambton Shores and Grand Bend, South Huron and Exeter, plus farms and commercial property. The baseline prototype filled many photo slots with Unsplash stock. Those files are not Ontario photographs. None of them are used on the rebuilt pages. Each slot below is a labelled placeholder, or it is left empty because the licensed listing feed is not connected.

Agent headshots in `public/shared/assets/agents/` are the real roster and stay. The PRIME globe logos stay. The moving-to-Sarnia article photos already in `public/content/` show a freshwater beach and trees, which fits Lambton, and they stay with the article.

No new photographs were downloaded.

| Slot | Page / source | What is wrong | Photo it needs |
| --- | --- | --- | --- |
| Home hero `photo-1564013799919` | Home (`HomeConsumer.jsx`) | Generic luxury house stock, widely used as a US modern farmhouse. Not a Southwestern Ontario street or lake. | A London or Lambton Shores house exterior, in local light, without a pool or palm trees. |
| Join / About hero `photo-1600585154340` | Join PRIME (`AgentsAbout.jsx`) | Bright luxury interior stock, typical of US or California home magazines. | The PRIME office, or a London commercial street the brokerage actually works. |
| Grand Bend community card `photo-1507525428034` | Communities source (`Atlas.jsx`) | The well-known tropical turquoise beach. Palm-and-reef water, not Lake Huron. | Grand Bend beach at sunset, looking along the Lake Huron shore. |
| Grand Bend stat card `photo-1512917774080` | Homepage data (`homepage-data.jsx`) | White modern villa with a pool. Reads as Florida, California, or the Mediterranean. | A Grand Bend cottage or second-row house, four seasons, no pool palms. |
| Ailsa Craig card `photo-1464822759023` | Homepage data | Alpine or Rockies peaks. Southwestern Ontario does not look like this. | Flat Ontario farmland outside Ailsa Craig, with a barn or tree line. |
| Lucan card `photo-1500076656116` | Homepage data | Forest cabin stock, closer to the Pacific Northwest than Middlesex County. | A Lucan residential street or the main street. |
| London card `photo-1518780664697` | Atlas and homepage data | Generic rural house. Not identifiable as London. | Old South, Wortley, or downtown London brick and street trees. |
| Wortley / repeated hero `photo-1564013799919` | Atlas, Home Magazine, mock listings | Same US luxury house, reused as if it were several different London neighbourhoods. | Separate photos for Wortley, Old North, Byron, and Masonville. |
| Old North `photo-1568605114967` | Atlas, Brief, homepage data | White suburban gable house. Generic US subdivision. | An Old North London porch or tree-lined block. |
| Byron `photo-1613490493576` | Atlas, mock listings, Brief | Modern white villa. Luxury US or resort stock. | A Byron subdivision or Thames valley house. |
| Masonville and magazine feature `photo-1600596542815` | Atlas, Home Magazine, mock listings | Dusk luxury modern home. Not a London north listing. | Masonville or a north-London family home. |
| Exeter `photo-1542621334` and `photo-1449844908441` | Atlas and homepage data | Generic architecture and a brick house that is not South Huron. | Exeter main street or a South Huron farmhouse. |
| Ilderton `photo-1572120360610` | Atlas, Brief | Generic detached house. | An Ilderton or Middlesex Centre property. |
| Old South `photo-1605276374104` | Atlas, Brief, homepage data, mock listings | Craftsman house stock, not Wortley Village. | A Wortley or Old South brick house. |
| Farm mock `photo-1500382017468` | Mock listings (`ampre.jsx`) | Green field that could be anywhere. Not labelled as Ontario. | Ontario farmland: cash crop, barn, and a concession road. |
| Condo mock `photo-1545324418` | Mock listings | Glass apartment block. Reads as a large US or Toronto tower, not a London condo. | A real London or St. Thomas condominium. |
| Commercial mock `photo-1554435493` | Mock listings | Downtown glass tower. Not a Southwestern Ontario main street or industrial park. | London or Sarnia commercial: storefront, plaza, or industrial unit. |
| Luxury repeat `photo-1512917774080` and `photo-1583608205776` | Mock listings | Pool villas and modern boxes. | Local residential exteriors only. |
| Magazine hero and feature | `HomeMagazine.jsx` | Same house and luxury-dusk photos as above. That layout is not the live home, but the files are in the design source. | One local hero, not a stock mansion. |
| Market brief covers | `Brief.jsx` | Grand Bend issue uses the tropical beach. Other covers reuse the US houses. The live Market Insights page does not use these covers. | Grand Bend shoreline, and London neighbourhoods, if the brief covers are ever published. |

## Kept

| Slot | Why it stays |
| --- | --- |
| `public/shared/assets/agents/*.png` | The roster photographs. |
| `public/shared/assets/prime-logo-*.png` | The globe mark. The files have a black background, so the nav and footer blend that black out. A transparent logo file would be cleaner. |
| `public/content/moving-to-sarnia-*.jpg` | Freshwater beach and trees for the Sarnia article. Suitable for Lambton. The featured crop has a large white wedge and should be recropped later. |

## What the rebuilt pages show instead

- Home hero: labelled placeholder, “Southwestern Ontario home exterior”.
- Join hero: labelled placeholder, “London street or PRIME office”.
- Featured listings and the public search: no stock cards. The page says the licensed feed is not connected.
- Sold search map: dots from the synthetic fixture, not photographs.
