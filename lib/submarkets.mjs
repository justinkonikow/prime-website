import map from './submarkets-and-youtube-map.json' with { type: 'json' };
import { MAJOR_MARKETS } from './community-markets.mjs';
import { pageByPath } from './seo-catalog.mjs';
import { submarketCopy } from './submarket-copy.mjs';

const CHANNEL = 'https://www.youtube.com/@PrimeRealEstate';
const EXCLUDED = new Set((map.relatedButNotNeighbourhoodTours || []).map(video => video.videoId));

function cleanTitle(title) {
  return String(title || '').replace(/\u2014/g, ': ').replace(/\u2013/g, '-');
}

const VIDEOS = new Map((map.youtubeVideos || []).map(video => [video.videoId, {
  videoId: video.videoId,
  title: cleanTitle(video.title),
  url: 'https://www.youtube.com/watch?v=' + video.videoId,
  publishedDate: video.publishedDate || '',
  duration: video.duration || '',
}]));

function marketForHref(href) {
  return MAJOR_MARKETS.find(market => market.href === href) || null;
}

function marketForSubmarket(path) {
  return MAJOR_MARKETS.find(market => market.submarkets.some(place => place.href === path)) || null;
}

export function allSubmarkets() {
  return MAJOR_MARKETS.flatMap(market => market.submarkets.map(place => ({
    name: place.name,
    href: place.href,
    marketName: market.name,
    marketHref: market.href,
  })));
}

export function submarketByPath(path) {
  return allSubmarkets().find(place => place.href === path) || null;
}

export function newSubmarketPages() {
  return allSubmarkets().filter(place => submarketCopy(place.href));
}

export function newSubmarketPaths() {
  return newSubmarketPages().map(place => place.href);
}

export function isNewSubmarketPath(path) {
  return Boolean(submarketCopy(path));
}

export function videosForPath(path) {
  const ids = [];
  for (const market of map.markets) {
    for (const sub of market.submarkets) {
      if (sub.proposedSlug === path) ids.push(...(sub.youtubeVideoIds || []));
    }
  }
  const seen = new Set();
  const videos = [];
  for (const id of ids) {
    const video = VIDEOS.get(id);
    if (!video || seen.has(id) || EXCLUDED.has(id)) continue;
    seen.add(id);
    videos.push(video);
  }
  return videos;
}

export function parentTourLink(path) {
  const place = submarketByPath(path);
  if (!place) return { href: CHANNEL, label: 'Watch PRIME neighbourhood tours on YouTube', external: true };
  const parentVideos = videosForPath(place.marketHref);
  if (parentVideos.length) {
    return {
      href: parentVideos[0].url,
      label: 'Watch the ' + place.marketName + ' neighbourhood tour on YouTube',
      external: true,
      pageHref: place.marketHref,
      pageLabel: place.marketName + ' neighbourhood tours',
    };
  }
  return { href: CHANNEL, label: 'Watch PRIME neighbourhood tours on YouTube', external: true };
}

export function submarketPage(path) {
  const copy = submarketCopy(path);
  const place = submarketByPath(path);
  if (!copy || !place) return null;
  const market = marketForHref(place.marketHref) || marketForSubmarket(path);
  const londonNeighbourhood = path.startsWith('/london/') && path !== '/london/';
  const searchCity = londonNeighbourhood ? 'London' : place.name;
  return {
    path,
    name: place.name,
    marketName: place.marketName,
    marketHref: place.marketHref,
    title: 'Living in ' + place.name + ', Ontario | Homes, Neighbourhood Guide & Local Experts | PRIME Real Estate',
    description: copy.description,
    h1: 'Living in ' + place.name + ', Ontario',
    image: market?.image || '/images/areas/area-london.jpg',
    imageAlt: market?.alt || place.name,
    copy,
    siblings: (market?.submarkets || []).filter(item => item.href !== path),
    listingsHref: londonNeighbourhood
      ? '/listings/?city=London&q=' + encodeURIComponent(place.name)
      : '/listings/?q=' + encodeURIComponent(place.name),
    searchCity,
    videos: videosForPath(path),
    parentTour: parentTourLink(path),
    existingPage: Boolean(pageByPath(path)),
  };
}

export function submarketStaticParams(depth) {
  return newSubmarketPaths()
    .map(path => path.split('/').filter(Boolean))
    .filter(segments => segments.length === depth);
}

export function verifiedVideoIds() {
  return [...VIDEOS.keys()];
}

export function excludedVideoIds() {
  return [...EXCLUDED];
}

export const YOUTUBE_CHANNEL = CHANNEL;
