import { AreaPilot } from './AreaPilot';
import { areaHero } from '../lib/area-heroes.mjs';
import { specialistArea } from '../lib/specialist-routing.mjs';

type CommunityPage = {
  path: string;
  h1: string;
  community: string;
  communityName: string;
  assetClass: string;
  related: string[];
};

const TYPE_LABELS: Record<string, string> = {
  residential: 'Homes',
  waterfront: 'Waterfront',
  'vacant-land': 'Vacant land',
  commercial: 'Commercial',
};

const EXTRA: Record<string, { href: string; label: string }[]> = {
  london: [
    { href: '/areas/byron/', label: 'Byron, London' },
    { href: '/areas/lake-huron-waterfront/', label: 'Lake Huron waterfront' },
    { href: '/areas/huron-county-farms/', label: 'Huron County farms' },
  ],
  'huron-county': [
    { href: '/areas/huron-county-farms/', label: 'Huron County farms' },
    { href: '/areas/lake-huron-waterfront/', label: 'Lake Huron waterfront' },
    { href: '/areas/byron/', label: 'Byron, London' },
  ],
  'grand-bend': [{ href: '/areas/lake-huron-waterfront/', label: 'Lake Huron waterfront' }],
  bayfield: [{ href: '/areas/lake-huron-waterfront/', label: 'Lake Huron waterfront' }],
  exeter: [{ href: '/areas/huron-county-farms/', label: 'Huron County farms' }],
};

function assetKey(assetClass: string) {
  if (assetClass === 'waterfront') return 'waterfront';
  if (assetClass === 'commercial') return 'commercial';
  if (assetClass === 'vacant-land') return 'farms_land';
  return 'residential';
}

function typeLinks(page: CommunityPage) {
  const fromRelated = (page.related || [])
    .map(href => {
      const part = href.split('/').filter(Boolean).pop() || '';
      if (!TYPE_LABELS[part]) return null;
      return { href, label: (page.communityName || 'Area') + ' ' + TYPE_LABELS[part].toLowerCase() };
    })
    .filter((link): link is { href: string; label: string } => Boolean(link));
  const extra = EXTRA[page.community] || [];
  const seen = new Set<string>();
  return [...fromRelated, ...extra].filter(link => {
    if (seen.has(link.href) || link.href === page.path) return false;
    seen.add(link.href);
    return true;
  });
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
      cta={{ href: '#area-alert', label: 'Get new ' + name + ' listings first' }}
      worthHref={'/home-valuation/?type=' + encodeURIComponent(assetClass) + '&area=' + encodeURIComponent(name)}
      guide=""
      copyApproved={false}
      specialist={specialist}
      stats={null}
      listings={[]}
      sourcePage={page.path}
      assetClass={assetClass}
      area={name}
      criteria={'Active listings in ' + name + '.'}
      alertHeading={'Get new ' + name + ' listings first'}
      inquiryHeading="Ask the PRIME team"
      salesArea={name}
      typeLinks={typeLinks(page)}
    />
  );
}
