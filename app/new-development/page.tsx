import { pageMeta } from '../../components/seo';
import { SpecialistInquiry } from '../../components/SpecialistInquiry';
import { TITLES } from '../../lib/page-titles.mjs';
import { PlatformLanding } from '../../components/PlatformLanding';
import { AssetPresetBar } from '../../components/AssetPresetBar';

export const metadata = pageMeta(
  TITLES.newDevelopment,
  'Custom new builds, subdivisions, and condo developments with PRIME, including Crown Homes in London and Landings in Port Stanley.',
  '/new-development',
);

export default function NewHomesPage() {
  return (
    <PlatformLanding
      image="/images/homepage/asset-new-development.jpg"
      imageAlt="New-build model home photographed by PRIME Media"
      eyebrow="The PRIME platform"
      title="Custom builds, subdivisions, and condo developments."
      lede="More than an agent or a traditional brokerage. Buy a new build, or bring a subdivision or condo development to market, with specialists for custom homes and new communities."
      actions={[
        { href: '#vip-access', label: 'Request VIP project access' },
        { href: '#crown-sunningdale', label: 'See current projects', secondary: true },
      ]}
      valueHref="/home-valuation/?type=residential&area=London"
      path="/new-development/"
      crumb="New development"
      heroClassName="is-asset-hub"
      proof="VIP access to current floor plans, pricing, and availability, directly from our team."
      points={[
        { title: 'Custom new builds', body: 'Start with how you want to live. Compare design, setting, and timing with a specialist before you commit to a home.' },
        { title: 'Subdivisions', body: 'New communities are explained as places to buy into, or to sell within, with the current details checked before you make plans.' },
        { title: 'Condo developments', body: 'Townhomes and condos are compared on layout, storage, and everyday use, for buyers and for owners preparing to sell.' },
      ]}
    >
      <AssetPresetBar
        label="New development searches"
        links={[
          { href: '#vip-access', label: 'VIP project access' },
          { href: '#crown-sunningdale', label: 'Sunningdale Court' },
          { href: '#landings-port-stanley', label: 'Landings Port Stanley' },
        ]}
      />
      <section className="platform-project" id="vip-access">
        <div className="eyebrow">VIP project access</div>
        <h2>Request VIP project access.</h2>
        <p>Register below for current floor plans, pricing, and availability directly from our team.</p>
        <SpecialistInquiry sourcePage="/new-development/" assetClass="new_development" area="London" heading="Request VIP project access" showAgreement submitLabel="Request VIP project access" />
      </section>
      <section className="platform-project" id="crown-sunningdale">
        <div className="eyebrow">North London · Crown Homes</div>
        <h2>A home shaped around you at Sunningdale Court.</h2>
        <p>Explore custom-home options with Crown Homes in north London. Sunningdale Court sits south of Sunningdale Road, between Medway Valley and Wonderland Road. Start with the way you want to live, then compare the home design and setting that fit your plans.</p>
        <p>Sunningdale Court and Sunningdale Crossing are separate communities. Let us know which one interests you so your questions reach the right project.</p>
      </section>
      <section className="platform-project" id="landings-port-stanley">
        <div className="eyebrow">Port Stanley · Domus Developments</div>
        <h2>Your next chapter at Landings Port Stanley.</h2>
        <p>The Landings Condos is a Domus Developments community in Port Stanley. Its bungalow townhome designs put everyday living on the main floor, with basement space offering flexibility. Compare the layout, garage, and storage with the way you want to use your home, whether you are buying or preparing to sell.</p>
        <p>Use the VIP form above for current floor plans, pricing, and availability directly from our team.</p>
      </section>
      <p className="fine-print">Prices, available homes, and completion dates can change. Contact PRIME for the current details of a specific home or lot before making plans.</p>
    </PlatformLanding>
  );
}
