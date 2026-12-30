'use client';

import { useState } from 'react';

export type TourVideo = {
  videoId: string;
  title: string;
  url: string;
};

function TourCard({ video }: { video: TourVideo }) {
  const [playing, setPlaying] = useState(false);
  const embed = 'https://www.youtube-nocookie.com/embed/' + video.videoId + '?autoplay=1';
  return (
    <article className="tour-card">
      <div className="tour-media">
        {playing ? (
          <iframe
            src={embed}
            title={video.title}
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
          />
        ) : (
          <button type="button" className="tour-play" onClick={() => setPlaying(true)} aria-label={'Play ' + video.title}>
            <img src={'https://i.ytimg.com/vi/' + video.videoId + '/hqdefault.jpg'} alt="" />
            <span>Play video</span>
          </button>
        )}
      </div>
      <h3>{video.title}</h3>
      <p>
        <a href={video.url} target="_blank" rel="noopener noreferrer">{"Watch on YouTube ->"}</a>
      </p>
    </article>
  );
}

export function NeighbourhoodVideos({
  videos,
  fallback,
}: {
  videos: TourVideo[];
  fallback?: { href: string; label: string; external?: boolean; pageHref?: string; pageLabel?: string } | null;
}) {
  if (videos.length) {
    return (
      <section className="tour-section" aria-labelledby="tour-heading">
        <h2 id="tour-heading">Neighbourhood Video Tour(s)</h2>
        <div className="tour-grid">
          {videos.map(video => <TourCard key={video.videoId} video={video} />)}
        </div>
      </section>
    );
  }
  if (!fallback) return null;
  return (
    <section className="tour-section tour-fallback" aria-labelledby="tour-heading">
      <h2 id="tour-heading">Neighbourhood Video Tour(s)</h2>
      <p>
        This area does not have its own PRIME tour video yet.{' '}
        <a href={fallback.href} target="_blank" rel="noopener noreferrer">{fallback.label}</a>
        {fallback.pageHref && fallback.pageLabel ? (
          <>
            {' '}
            <a href={fallback.pageHref}>{fallback.pageLabel}</a>
          </>
        ) : null}
      </p>
    </section>
  );
}
