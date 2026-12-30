import Link from 'next/link';
import { notFound } from 'next/navigation';
import { JsonLd } from './JsonLd';
import { PhotoCredit } from './PhotoCredit';
import { SpecialistInquiry } from './SpecialistInquiry';
import { NeighbourhoodVideos } from './NeighbourhoodVideos';
import { breadcrumbJsonLd } from '../lib/structured-data.mjs';
import { submarketPage } from '../lib/submarkets.mjs';
import { EditorialGuide } from './EditorialGuide';
import { AreaBoard } from './AreaBoard';

const SITE = 'https://www.primebrokerage.ca';

export function SubmarketPage({ path }: { path: string }) {
  const page = submarketPage(path);
  if (!page) notFound();
  const crumbs = [
    { name: 'Home', path: '/' },
    { name: 'Communities', path: '/communities/' },
    { name: page.marketName, path: page.marketHref },
    { name: page.name, path: page.path },
  ].filter((crumb, index, list) => index === 0 || crumb.path !== list[index - 1]?.path);
  const place = {
    '@context': 'https://schema.org',
    '@type': 'Place',
    '@id': SITE + page.path + '#place',
    name: page.name + ', Ontario',
    url: SITE + page.path,
    containedInPlace: { '@type': 'AdministrativeArea', name: page.marketName },
  };
  const videos = page.videos.map(video => ({
    '@context': 'https://schema.org',
    '@type': 'VideoObject',
    name: video.title,
    description: video.title,
    thumbnailUrl: 'https://i.ytimg.com/vi/' + video.videoId + '/hqdefault.jpg',
    uploadDate: video.publishedDate,
    embedUrl: 'https://www.youtube-nocookie.com/embed/' + video.videoId,
    contentUrl: video.url,
  }));
  return (
    <main className="page submarket-page">
      <JsonLd data={breadcrumbJsonLd(crumbs, page.path)} />
      <JsonLd data={place} />
      {videos.map(video => <JsonLd key={video.contentUrl} data={video} />)}
      <nav className="submarket-breadcrumb" aria-label="Breadcrumb">
        <Link href="/communities/">Communities</Link>
        <span aria-hidden="true"> / </span>
        <Link href={page.marketHref}>{page.marketName}</Link>
        <span aria-hidden="true"> / </span>
        <span>{page.name}</span>
      </nav>
      <section className="submarket-poi-hero" data-poi-hero="true">
        <img className="submarket-hero" src={page.image} alt={page.imageAlt} />
        <div className="submarket-poi-copy">
          <div className="eyebrow">{page.marketName}</div>
          <h1>{page.h1}</h1>
          <p className="submarket-lede">{page.copy.location}</p>
        </div>
      </section>
      <PhotoCredit src={page.image} />
      <p className="submarket-search-links">
        <Link className="button" href={page.listingsHref}>Search listings in {page.name}</Link>
        <Link href={page.listingsHref + '&view=map'}>Map Search</Link>
      </p>
      <AreaBoard
        board={{ city: page.searchCity, community: page.name }}
        countLabel={'active listings in ' + page.name + '.'}
      />
      <EditorialGuide
        place={page.name}
        lifestyle={page.copy.lifestyle}
        schools={'Confirm current school boundaries for ' + page.name + ' with the local school board before you buy.'}
        commute={'Ask a specialist how ' + page.name + ' fits the trips your household makes for work, school, and daily errands.'}
      />
      <section>
        <h2>Housing and character</h2>
        <p>{page.copy.housing}</p>
      </section>
      <section>
        <h2>Lifestyle, amenities, and schools</h2>
        <p>{page.copy.lifestyle}</p>
      </section>
      <section>
        <h2>Buying and selling in {page.name}</h2>
        <p>{page.copy.buyers}</p>
        <p>{page.copy.sellers}</p>
      </section>
      <p>
        <Link href={page.listingsHref}>Search listings in {page.searchCity}</Link>
      </p>
      <NeighbourhoodVideos videos={page.videos} fallback={page.videos.length ? null : page.parentTour} />
      <nav className="submarket-siblings" aria-labelledby="sibling-heading">
        <h2 id="sibling-heading">Nearby in {page.marketName}</h2>
        <ul>
          {page.siblings.map(placeItem => (
            <li key={placeItem.href}><Link href={placeItem.href}>{placeItem.name}</Link></li>
          ))}
        </ul>
      </nav>
      <section id="submarket-inquiry">
        <SpecialistInquiry
          sourcePage={page.path}
          assetClass="residential"
          area={page.name}
          heading={'Ask a ' + page.name + ' specialist'}
          showAgreement
          watchOffer
          submitLabel="Connect with a local specialist"
          criteria={'Active listings in ' + page.name}
        />
      </section>
    </main>
  );
}

export function submarketMetadata(path: string) {
  const page = submarketPage(path);
  if (!page) return null;
  return { title: page.title, description: page.description, path: page.path };
}
