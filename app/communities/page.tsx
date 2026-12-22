import Link from 'next/link';
import { pageMeta } from '../../components/seo';

export const metadata = pageMeta(
  'Southwestern Ontario Communities | PRIME Real Estate',
  'Browse PRIME signature markets and every Southwestern Ontario community, from Byron and Grand Bend to Huron County and Lake Erie.',
  '/communities',
);

const SIGNATURE = [
  {
    name: 'Byron',
    href: '/london/byron/',
    image: '/images/areas/area-byron.jpg',
    alt: 'Byron home photographed by PRIME Media',
    note: 'Southwest London streets, parks, and established family homes.',
  },
  {
    name: 'Grand Bend',
    href: '/grand-bend/',
    image: '/images/areas/area-grand-bend.jpg',
    alt: 'Grand Bend beach and pier at sunset photographed by PRIME Media',
    note: 'Lake Huron beach town with a main street, marina, and shoreline.',
  },
  {
    name: 'Waterfront',
    href: '/waterfront/',
    image: '/images/areas/area-waterfront.jpg',
    alt: 'Lake Huron shoreline at sunset photographed by PRIME Media',
    note: 'Lake Huron and Lake Erie shoreline searches across the region.',
  },
  {
    name: 'Port Stanley',
    href: '/port-stanley/',
    image: '/images/areas/area-port-stanley.jpg',
    alt: 'Port Stanley Main Beach photographed by PRIME Media',
    note: 'Lake Erie beach village with a harbour and a walkable main street.',
  },
  {
    name: 'London',
    href: '/london/',
    image: '/images/areas/area-london.jpg',
    alt: 'Downtown London streetscape photographed by PRIME Media',
    note: 'PRIME home market, from downtown streets to established neighbourhoods.',
  },
  {
    name: 'Luxury & Estates',
    href: '/featured-listings/',
    image: '/images/areas/sellers-hero.jpg',
    alt: 'Woodland estate home photographed by PRIME Media',
    note: 'Custom homes and premier properties across Southwestern Ontario.',
  },
];

const REGIONS = [
  {
    name: 'London & Middlesex',
    towns: [
      { name: 'London', href: '/london/', note: 'City neighbourhoods, new builds, and nearby county communities.' },
      { name: 'Middlesex County', href: '/middlesex-county/', note: 'Rural townships and villages around London.' },
      { name: 'Lucan', href: '/lucan/', note: 'North Middlesex town on the road between London and Lake Huron.' },
      { name: 'Ilderton', href: '/ilderton/', note: 'Village community just northwest of London.' },
      { name: 'Ailsa Craig', href: '/ailsa-craig/', note: 'Small North Middlesex community west of Lucan.' },
    ],
  },
  {
    name: 'Lake Huron Coast',
    towns: [
      { name: 'Grand Bend', href: '/grand-bend/', note: 'Beach town where the Ausable River meets Lake Huron.' },
      { name: 'Lambton Shores', href: '/lambton-shores/', note: 'Shore municipality that includes Grand Bend and Port Franks.' },
      { name: 'Bayfield', href: '/bayfield/', note: 'Village at the Bayfield River on the Lake Huron shore.' },
      { name: 'Port Franks', href: '/port-franks/', note: 'Lakeside community north of Grand Bend in Lambton Shores.' },
      { name: 'Sarnia', href: '/sarnia/', note: 'Lake Huron city at the mouth of the St. Clair River.' },
    ],
  },
  {
    name: 'Elgin & Lake Erie',
    towns: [
      { name: 'Port Stanley', href: '/port-stanley/', note: 'Harbour village and Main Beach on Lake Erie.' },
      { name: 'St. Thomas', href: '/st-thomas/', note: 'Elgin County city south of London.' },
      { name: 'Elgin County', href: '/elgin-county/', note: 'Towns, farmland, and Lake Erie shoreline south of London.' },
      { name: 'Long Point', href: '/long-point/', note: 'Lake Erie peninsula near Port Rowan in Norfolk County.' },
      { name: 'Norfolk County', href: '/norfolk-county/', note: 'Lake Erie county of beaches, farms, and small towns.' },
    ],
  },
  {
    name: 'Huron, Perth & Oxford',
    towns: [
      { name: 'Huron County', href: '/huron-county/', note: 'West coast county that includes Bayfield, Goderich, and Exeter.' },
      { name: 'Exeter', href: '/exeter/', note: 'South Huron town inland from the Lake Huron shore.' },
      { name: 'Perth County', href: '/perth-county/', note: 'Inland county of towns, farms, and small cities.' },
      { name: 'Oxford County', href: '/oxford-county/', note: 'County east of London, including Woodstock and nearby towns.' },
    ],
  },
  {
    name: 'Chatham-Kent',
    towns: [
      { name: 'Chatham-Kent', href: '/chatham-kent/', note: 'Municipality stretching from inland towns toward Lake Erie.' },
    ],
  },
];

export default function CommunitiesPage() {
  return (
    <main className="page communities-page">
      <div className="eyebrow">Southwestern Ontario</div>
      <h1>Communities across the region.</h1>
      <p className="communities-lead">Start with a signature market, then open any town or county for local notes and a PRIME specialist.</p>

      <section className="signature-markets" aria-labelledby="signature-markets-heading">
        <h2 id="signature-markets-heading">Signature markets</h2>
        <ul>
          {SIGNATURE.map(market => (
            <li key={market.href}>
              <Link href={market.href}>
                <img src={market.image} alt={market.alt} />
                <span className="signature-copy">
                  <strong>{market.name}</strong>
                  <span>{market.note}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section className="community-directory" aria-labelledby="community-directory-heading">
        <h2 id="community-directory-heading">All Southwestern Ontario communities</h2>
        <p>Every community below opens its own page, with local notes and a path to a PRIME specialist.</p>
        {REGIONS.map(region => (
          <div className="community-region" key={region.name}>
            <h3>{region.name}</h3>
            <ul>
              {region.towns.map(town => (
                <li key={town.href}>
                  <Link href={town.href}>
                    <strong>{town.name}</strong>
                    <span>{town.note}</span>
                    <span className="community-arrow" aria-hidden="true">→</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </section>
    </main>
  );
}
