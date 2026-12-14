import Link from 'next/link';
import type { ReactNode } from 'react';
import { LegalFinePrint } from './LegalFinePrint';
import { MobileActionBar } from './MobileActionBar';
import { TeamStrip } from './TeamStrip';
import { ReviewsBlock } from './ReviewsBlock';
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
  notices = true,
  path = '',
  crumb = '',
  teamSlugs,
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
  notices?: boolean;
  path?: string;
  crumb?: string;
  teamSlugs?: string[];
}) {
  return (
    <>
      {path ? <JsonLd data={breadcrumbJsonLd([{ name: 'Home', path: '/' }, { name: crumb || title, path }], path)} /> : null}
      <section className="hc-hero platform-hero">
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
          <ReviewsBlock />
          <TeamStrip slugs={teamSlugs} />
        </div>
      </section>
      {notices ? <section className="page platform-notices"><LegalFinePrint /></section> : null}
      <MobileActionBar alertsHref={(actions.find(action => !action.secondary) || actions[0])?.href || alertsHref} primaryLabel={(actions.find(action => !action.secondary) || actions[0])?.label || 'Ask'} />
    </>
  );
}
