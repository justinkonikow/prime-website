'use client';

import { useState } from 'react';

const MCGILLIVRAY_EMBED = 'https://www.youtube-nocookie.com/embed/b38hvuAISrA?autoplay=1&rel=0';
const SERHANT_EMBED = 'https://www.youtube-nocookie.com/embed/TL704OTqEhM?autoplay=1&rel=0';

function EndorsementCard({
  kicker,
  title,
  photo,
  photoAlt,
  logo,
  logoAlt,
  logoTone,
  label,
  copy,
  playLabel,
  embed,
  profileHref,
  profileLabel,
}: {
  kicker: string;
  title: string;
  photo: string;
  photoAlt: string;
  logo: string;
  logoAlt: string;
  logoTone: 'dark' | 'light';
  label?: string;
  copy: string;
  playLabel: string;
  embed: string;
  profileHref?: string;
  profileLabel?: string;
}) {
  const [playing, setPlaying] = useState(false);
  return (
    <article className={photo.includes('justin-scott-mcgillivray') ? 'endorsement-card is-studio' : 'endorsement-card'}>
      <div className={photo.includes('justin-scott-mcgillivray') ? 'endorsement-media is-studio' : 'endorsement-media'}>
        {playing ? (
          <>
            <iframe
              src={embed}
              title={playLabel}
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
            />
            <button type="button" className="endorsement-close" onClick={() => setPlaying(false)}>Close video</button>
          </>
        ) : (
          <>
            <img src={photo} alt={photoAlt} />
            <button
              type="button"
              className="endorsement-play"
              data-embed={embed}
              aria-label={playLabel}
              onClick={() => setPlaying(true)}
            >
              Play Video
            </button>
          </>
        )}
      </div>
      <div className="endorsement-copy">
        <p className="endorsement-kicker">{kicker}</p>
        <h3>{title}</h3>
        <div className={logoTone === 'dark' ? 'endorsement-logo is-dark' : 'endorsement-logo is-light'}>
          <img src={logo} alt={logoAlt} />
        </div>
        {label ? <p className="endorsement-label">{label}</p> : null}
        <p>{copy}</p>
        {profileHref && profileLabel ? (
          <p>
            <a href={profileHref} target="_blank" rel="noopener noreferrer">{profileLabel}</a>
          </p>
        ) : null}
      </div>
    </article>
  );
}

export function EndorsementsShowcase() {
  return (
    <section className="endorsements-showcase" aria-labelledby="endorsements-heading">
      <div className="endorsements-inner">
        <p className="endorsement-kicker">National endorsements</p>
        <h2 id="endorsements-heading">Recognized by Scott McGillivray and Ryan Serhant</h2>
        <p className="endorsements-lede">Justin Konikow and Shannon Grogan, Co-founders, PRIME Real Estate</p>
        <div className="endorsement-grid">
          <EndorsementCard
            kicker="McGillivray Trusted Agent"
            title="Scott McGillivray"
            photo="/shared/assets/credibility/justin-scott-mcgillivray.jpg"
            photoAlt="Justin Konikow with Scott McGillivray"
            logo="/shared/assets/credibility/mcgillivray-trusted.png"
            logoAlt="McGillivray Trusted"
            logoTone="dark"
            copy="McGillivray Trusted Agent is an exclusive endorsement from HGTV star and real estate expert Scott McGillivray, awarded to a select group of top-performing agents across Canada. Scott shoots with Justin every year, and Justin and Shannon are recognized together as McGillivray Trusted Agents for London and Southwestern Ontario."
            playLabel="Play the Scott McGillivray endorsement video"
            embed={MCGILLIVRAY_EMBED}
            profileHref="https://scottmcgillivray.com/trusted/agent/justin-konikow-shannon-grogan/"
            profileLabel="View official Trusted Agent profile"
          />
          <EndorsementCard
            kicker="Ryan Serhant Ambassador"
            title="Ryan Serhant"
            photo="/shared/assets/credibility/justin-ryan-serhant.jpg"
            photoAlt="Justin Konikow with Ryan Serhant"
            logo="/shared/assets/credibility/sell-it.svg"
            logoAlt="Sell It"
            logoTone="light"
            label="Sell It Like Serhant Ambassador"
            copy="Mentored by Ryan Serhant since 2018, Justin is a founding community member and Global Ambassador for Sell It Like Serhant. Watch Ryan's endorsement of PRIME Real Estate Brokerage."
            playLabel="Hear why Ryan Serhant endorses PRIME"
            embed={SERHANT_EMBED}
          />
        </div>
      </div>
    </section>
  );
}
