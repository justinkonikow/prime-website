import Link from 'next/link';
import type { ReactNode } from 'react';
import { MobileActionBar } from './MobileActionBar';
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
}) {
  const reviewQuotes = reviewSlot ? quotesFor(reviewSlot) : [];
  if (listingsFirst) {
    return (
      <>
        {path ? <JsonLd data={breadcrumbJsonLd([{ name: 'Home', path: '/' }, { name: crumb || title, path }], path)} /> : null}
        <section className="area-fold">
          <p className="hc-kicker">{eyebrow}</p>
          <h1>{title}</h1>
          <p className="hc-lede">{lede}</p>
        </section>
        {children}
        <section className="area-about">
          <img className="hc-hero-photo" src={image} alt={imageAlt} />
          <div className="platform-points">
            {points.map(point => (
              <article key={point.title}>
                <h2>{point.title}</h2>
                <p>{point.body}</p>
              </article>
            ))}
          </div>
        </section>
        <ReviewsBlock quotes={reviewQuotes} />
        <MobileActionBar alertsHref="#area-alert" primaryLabel="Watch this area" />
      </>
    );
  }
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
              <Link data-cta={action.secondary ? 'secondary' : 'primary'} data-hero-primary={action.secondary ? undefined : ''} className={action.secondary ? 'button secondary' : 'button'} href={action.href} key={action.href}>{action.label}</Link>
            ))}
          </div>
          <p className="hero-proof">Better pricing · Better marketing · Better negotiation · Better results</p>
        </div>
      </section>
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
      <MobileActionBar alertsHref={(actions.find(action => !action.secondary) || actions[0])?.href || alertsHref} primaryLabel={(actions.find(action => !action.secondary) || actions[0])?.label || 'Ask'} />
    </>
  );
}
