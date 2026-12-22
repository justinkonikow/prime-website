import { AreaPilot } from './AreaPilot';
import { areaHero } from '../lib/area-heroes.mjs';
import { specialistArea } from '../lib/specialist-routing.mjs';
import { allPages } from '../lib/seo-catalog.mjs';
import { communityTypeLinks } from '../lib/community-links.mjs';
import { assetPageCopy } from '../lib/asset-page-copy.mjs';
import { visibleHeading } from '../lib/page-heading.mjs';
import { areaFaqs, areaIntro, countKeyFor } from '../lib/area-faqs.mjs';
import { areaLede } from '../lib/area-lede.mjs';
import { listingTypeFor } from '../lib/listing-type.mjs';

type CommunityPage = {
  path: string;
  title?: string;
  h1: string;
  community: string;
  communityName: string;
  assetClass: string;
  related: string[];
  pageTemplate?: string;
  containedIn?: string;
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

function typeLinks(page: CommunityPage, qualified: string[] | null) {
  return communityTypeLinks(page, allPages(), qualified ? new Set(qualified) : undefined);
}

export function CommunityPilot({ page, qualified = null }: { page: CommunityPage; qualified?: string[] | null }) {
  const name = page.communityName || page.h1;
  const hero = areaHero(page.community, listingTypeFor(page.path, assetKey(page.assetClass)));
  const assetClass = assetKey(page.assetClass);
  const specialist = specialistArea(assetClass === 'farms_land' ? 'farms_land' : assetClass);
  const copy = assetPageCopy(page);
  const hidden = page.assetClass === 'farms_land' || page.path.includes('/farms');
  const countArea = hidden ? '' : countKeyFor(page.path);
  const grandBendIntro = 'Grand Bend is Lake Huron\'s beach town in the Municipality of Lambton Shores. The main beach, the marina, and the shops sit where the Ausable River meets the lake, with year-round homes, cottages, and the beach communities around them. Pinery Provincial Park is just south of town.';
  const londonIntro = 'London is PRIME\'s home market. Buyers and sellers look across established neighbourhoods, new builds, commercial corridors, and investment properties, and nearby Middlesex County communities are part of the same search. Homes, commercial property, and land are separate searches.';
  return (
    <AreaPilot
      image={hero.src}
      imageAlt={hero.alt}
      eyebrow="The PRIME platform"
      title={visibleHeading(page)}
      lede={areaLede(name)}
      cta={{ href: '#specialist', label: 'Ask a ' + name + ' specialist' }}
      worthHref={'/home-valuation/?type=' + encodeURIComponent(typeQuery(assetClass)) + '&area=' + encodeURIComponent(name)}
      guide=""
      intro={page.path === '/grand-bend/' ? grandBendIntro : page.path === '/london/' ? londonIntro : (page.pageTemplate === 'community_asset' ? copy.intro + ' ' + areaIntro(page.containedIn || name) : areaIntro(name))}
      copyApproved={false}
      specialist={specialist}
      stats={null}
      listings={[]}
      sourcePage={page.path}
      countArea={countArea}
      faqs={hidden ? [] : areaFaqs(name)}
      assetClass={assetClass}
      area={name}
      boardCity={page.containedIn && page.containedIn !== name ? page.containedIn : name}
      boardCommunity={page.containedIn && page.containedIn !== name ? name : ''}
      criteria={'Active listings in ' + name}
      alertHeading={'Ask PRIME to watch ' + name}
      inquiryHeading={'Ask a ' + name + ' specialist'}
      typeLinks={typeLinks(page, qualified)}
      breadcrumb={false}
    />
  );
}
