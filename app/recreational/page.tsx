import Link from 'next/link';
import { pageMeta } from '../../components/seo';
import { TITLES } from '../../lib/page-titles.mjs';
import { PlatformLanding } from '../../components/PlatformLanding';
import { SpecialistInquiry } from '../../components/SpecialistInquiry';

export const metadata = pageMeta(
  TITLES.recreational,
  'Seasonal cottages, bush lots, trail and hunting land, and rural acreage across Southwestern Ontario. A PRIME specialist follows up.',
  '/recreational',
);

export default function RecreationalPage() {
  return (
    <PlatformLanding
      image="/images/homepage/asset-recreational.jpg"
      imageAlt="Waterfront property at dusk photographed by PRIME Media"
      eyebrow="Locally owned · Global reach"
      title="Recreational property."
      lede="Some properties are for living, and some are for getting away."
      actions={[
        { href: '#area-alert', label: 'Talk with a PRIME specialist' },
        { href: '/home-valuation/?type=recreational&area=Southwestern%20Ontario', label: "What's my property worth?", secondary: true },
      ]}
      valueHref="/home-valuation/?type=recreational&area=Southwestern%20Ontario"
      path="/recreational/"
      crumb="Recreational"
      points={[
        { title: 'Better pricing', body: 'Access, season, and permitted use are part of the price, for the person buying and the person selling.' },
        { title: 'Better marketing', body: 'Cottages, bush, and acreage are shown to buyers who are looking for this kind of property.' },
        { title: 'A specialist', body: 'A PRIME specialist helps with the questions that come with recreational land before you buy or list.' },
      ]}
    >
      <p className="asset-intro">Some properties are for living, and some are for getting away. Recreational property covers seasonal cottages, bush lots and woodlands, trail and hunting land, and rural acreage for weekends and future plans. Each one comes with its own questions: road access in every season, zoning and permitted uses, conservation authority rules, and what you can build. PRIME helps you answer them before you buy, and helps sellers reach buyers looking for exactly this kind of escape. Tell us what you have in mind, and a PRIME specialist will send properties that fit or a free opinion of what yours is worth.</p>
      <p>
        <Link href="/waterfront/">Waterfront</Link>
        {' · '}
        <Link href="/areas/lake-huron-waterfront/">Lake Huron shore</Link>
        {' · '}
        <Link href="/areas/grand-bend-homes/">Grand Bend</Link>
        {' · '}
        <Link href="/farms/">Farms and land</Link>
      </p>
      <SpecialistInquiry sourcePage="/recreational/" assetClass="waterfront" heading="Talk with a PRIME specialist" showAgreement />
    </PlatformLanding>
  );
}
