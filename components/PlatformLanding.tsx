import Link from 'next/link';
import type { ReactNode } from 'react';
import { MobileActionBar } from './MobileActionBar';
import { PhotoCredit } from './PhotoCredit';
import { ReviewsBlock } from './ReviewsBlock';
import { quotesFor } from '../lib/review-quotes.mjs';
import { JsonLd } from './JsonLd';
import { breadcrumbJsonLd } from '../lib/structured-data.mjs';

type Action = { href: string; label: string; secondary?: boolean };
type Point = { title: string; body: string };

export function PlatformLanding({
  image,
  imageAlt,
  eyebrow,
  title,
  lede,
  actions,
  points,
  children,
  valueHref = '/home-valuation/',
  alertsHref = '#area-alert',
  path = '',
  crumb = '',
  listingsFirst = false,
  reviewSlot = '',
  heroClassName = '',
  proof = '',
  lead,
}: {
  image: string;
  imageAlt: string;
  eyebrow: string;
  title: string;
  lede: string;
  actions: Action[];
  points: Point[];
  children?: ReactNode;
  valueHref?: string;
  alertsHref?: string;
  path?: string;
  crumb?: string;
  listingsFirst?: boolean;
  reviewSlot?: '' | 'sellers' | 'commercial';
  heroClassName?: string;
  proof?: string;
  lead?: ReactNode;
}) {
  const reviewQuotes = reviewSlot ? quotesFor(reviewSlot) : [];
  const primary = actions.find(action => !action.secondary) || actions[0];
  return (
    <>
      {path ? <JsonLd data={breadcrumbJsonLd([{ name: 'Home', path: '/' }, { name: crumb || title, path }], path)} /> : null}
      <section className={heroClassName ? 'hc-hero platform-hero ' + heroClassName : 'hc-hero platform-hero'}>
        <img className="hc-hero-photo" src={image} alt={imageAlt} />
        <div className="hc-hero-grad" />
        <div className="hc-hero-content">
          <div className="hc-kicker">{eyebrow}</div>
          <h1>{title}</h1>
          <p className="hc-lede">{lede}</p>
          <div className="platform-cta" data-cta-group="hero">
            {actions.slice(0, 2).map(action => (
              <Link data-cta={action.secondary ? 'secondary' : 'primary'} data-hero-primary={action.secondary ? undefined : ''} className={action.secondary ? 'button secondary' : 'button'} href={action.href} key={action.href + action.label}>{action.label}</Link>
            ))}
          </div>
          {proof ? <p className="hero-proof">{proof}</p> : null}
        </div>
      </section>
      <PhotoCredit src={image} />
      {lead ? <div className="platform-lead">{lead}</div> : null}
      <section className="asset-class">
        <div className="asset-class-inner">
          <div className="platform-points">
            {points.map(point => (
              <article key={point.title}>
                <h2>{point.title}</h2>
                <p>{point.body}</p>
              </article>
            ))}
          </div>
          <div id="area-alert">{children}</div>
          <ReviewsBlock quotes={reviewQuotes} />
        </div>
      </section>
      <MobileActionBar alertsHref={primary?.href || alertsHref} primaryLabel={primary?.label || 'Ask'} />
    </>
  );
}
