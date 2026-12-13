import Link from 'next/link';
import { pageMeta } from '../../components/seo';
import { TITLES } from '../../lib/page-titles.mjs';
import { PlatformLanding } from '../../components/PlatformLanding';
import { SpecialistInquiry } from '../../components/SpecialistInquiry';
import { pageByPath } from '../../lib/seo-catalog.mjs';

export const metadata = pageMeta(
  TITLES.waterfront,
  'Buy or sell cottages, waterfront retreats, and four-season escapes with a PRIME waterfront specialist from Grand Bend to Bayfield.',
  '/waterfront',
);

export default function WaterfrontPage() {
  const related = pageByPath('/waterfront/')?.related || [];
  return (
    <PlatformLanding
      image="/images/homepage/asset-recreational.jpg"
      imageAlt="Waterfront property at dusk photographed by PRIME Media"
      eyebrow="Locally owned · Global reach"
      title="Waterfront property, with people who know the shore."
      lede="Waterfront property is about more than the view."
      actions={[
        { href: '#area-alert', label: 'Talk with a waterfront specialist' },
        { href: '/home-valuation/?type=waterfront&area=Grand%20Bend%20to%20Bayfield', label: "What's my property worth?", secondary: true },
      ]}
      valueHref="/home-valuation/?type=waterfront&area=Grand%20Bend%20to%20Bayfield"
      path="/waterfront/"
      crumb="Waterfront"
      points={[
        { title: 'Better pricing', body: 'Shoreline, season, and setting are priced for the people buying and the people selling, not treated like an ordinary house.' },
        { title: 'Better marketing', body: 'Retreats and cottages are shown the way a buyer actually experiences them, including the light at the end of the day.' },
        { title: 'Dedicated specialists', body: 'Recreational property stays with people who know the lakes and the communities along them.' },
      ]}
    >
      <p className="asset-intro">Waterfront property is about more than the view. From the beaches of Grand Bend and Bayfield to the bluffs near Goderich, every stretch of Lake Huron shoreline is different, and so are the rules that come with it. PRIME helps buyers and sellers understand documented lake access, erosion and setbacks, year-round or seasonal roads, and municipal services or well and septic. When you sell, our in-house media team shows the property and its setting the way buyers want to see it, from the water and from the air. Tell us what you&apos;re looking for, and we&apos;ll watch the shore for you.</p>
      <p><Link href="/areas/lake-huron-waterfront/">Grand Bend to Bayfield</Link> · <Link href="/areas/grand-bend-homes/">Grand Bend</Link> · <Link href="/areas/bayfield-homes/">Bayfield</Link> · <Link href="/areas/goderich-waterfront/">Goderich</Link> · <Link href="/recreational/">Recreational property</Link></p>
      <SpecialistInquiry sourcePage="/waterfront/" assetClass="waterfront" heading="Talk with a waterfront specialist" showAgreement />
      <h2>Waterfront communities</h2>
      <ul className="platform-links">
        {related.map((href: string) => (
          <li key={href}><Link href={href}>{href.split('/').filter(Boolean).join(' / ').replace(/-/g, ' ')}</Link></li>
        ))}
      </ul>
    </PlatformLanding>
  );
}
