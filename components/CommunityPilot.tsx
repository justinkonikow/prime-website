import { AreaPilot } from './AreaPilot';
import { areaHero } from '../lib/area-heroes.mjs';
import { specialistArea } from '../lib/specialist-routing.mjs';
import { allPages } from '../lib/seo-catalog.mjs';
import { communityTypeLinks } from '../lib/community-links.mjs';

type CommunityPage = {
  path: string;
  h1: string;
  community: string;
  communityName: string;
  assetClass: string;
  related: string[];
};

function assetKey(assetClass: string) {
  if (assetClass === 'waterfront') return 'waterfront';
  if (assetClass === 'commercial') return 'commercial';
  if (assetClass === 'vacant-land') return 'farms_land';
  return 'residential';
}

function typeQuery(assetClass: string) {
  if (assetClass === 'farms_land') return 'farm';
  return assetClass;
}

function typeLinks(page: CommunityPage) {
  return communityTypeLinks(page, allPages());
}

export function CommunityPilot({ page }: { page: CommunityPage }) {
  const name = page.communityName || page.h1;
  const hero = areaHero(page.community, page.assetClass);
  const assetClass = assetKey(page.assetClass);
  const specialist = specialistArea(assetClass === 'farms_land' ? 'farms_land' : assetClass);
  return (
    <AreaPilot
      image={hero.src}
      imageAlt={hero.alt}
      eyebrow="The PRIME platform"
      title={page.h1}
      lede={'Ask the PRIME team about ' + name + '.'}
      cta={{ href: '#area-alert', label: 'Ask PRIME to watch this' }}
      worthHref={'/home-valuation/?type=' + encodeURIComponent(typeQuery(assetClass)) + '&area=' + encodeURIComponent(name)}
      guide=""
      copyApproved={false}
      specialist={specialist}
      stats={null}
      listings={[]}
      sourcePage={page.path}
      assetClass={assetClass}
      area={name}
      criteria={'Active listings in ' + name}
      alertHeading={'Ask PRIME to watch ' + name}
      inquiryHeading="Ask the PRIME team"
      salesArea={name}
      typeLinks={typeLinks(page)}
      breadcrumb={false}
    />
  );
}
