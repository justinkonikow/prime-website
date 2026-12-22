import { JsonLd } from './JsonLd';
import { NeighbourhoodVideos } from './NeighbourhoodVideos';
import { MarketSubareas } from './MarketSubareas';
import { MAJOR_MARKETS } from '../lib/community-markets.mjs';
import { parentTourLink, submarketByPath, videosForPath } from '../lib/submarkets.mjs';

export function AreaTourBlock({ path }: { path: string }) {
  const videos = videosForPath(path);
  const isMarket = MAJOR_MARKETS.some(market => market.href === path);
  const isSubmarket = Boolean(submarketByPath(path));
  const fallback = !videos.length && isSubmarket && !isMarket ? parentTourLink(path) : null;
  return (
    <>
      {videos.map(video => (
        <JsonLd
          key={video.videoId}
          data={{
            '@context': 'https://schema.org',
            '@type': 'VideoObject',
            name: video.title,
            description: video.title,
            thumbnailUrl: 'https://i.ytimg.com/vi/' + video.videoId + '/hqdefault.jpg',
            uploadDate: video.publishedDate,
            embedUrl: 'https://www.youtube-nocookie.com/embed/' + video.videoId,
            contentUrl: video.url,
          }}
        />
      ))}
      <MarketSubareas path={path} />
      <NeighbourhoodVideos videos={videos} fallback={fallback} />
    </>
  );
}
