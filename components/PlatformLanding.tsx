import Link from 'next/link';
import { VOW_BONA_FIDE_NOTICE, VOW_COPYRIGHT_NOTICE, VOW_NOT_FULL_ACCESS_NOTICE, VOW_RELIABLE_NOTICE } from '../lib/vow-policy.mjs';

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
}: {
  image: string;
  imageAlt: string;
  eyebrow: string;
  title: string;
  lede: string;
  actions: Action[];
  points: Point[];
  children?: React.ReactNode;
}) {
  return (
    <>
      <section className="hc-hero platform-hero">
        <img className="hc-hero-photo" src={image} alt={imageAlt} />
        <div className="hc-hero-grad" />
        <div className="hc-hero-content">
          <div className="hc-kicker">{eyebrow}</div>
          <h1>{title}</h1>
          <p className="hc-lede">{lede}</p>
          <div className="platform-cta">
            {actions.map(action => (
              <Link className={action.secondary ? 'button secondary' : 'button'} href={action.href} key={action.href}>{action.label}</Link>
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
          {children}
        </div>
      </section>
      <section className="page platform-notices">
        <p className="notice">{VOW_RELIABLE_NOTICE}</p>
        <p className="notice">{VOW_BONA_FIDE_NOTICE}</p>
        <p className="notice">{VOW_NOT_FULL_ACCESS_NOTICE}</p>
        <p className="notice">{VOW_COPYRIGHT_NOTICE}</p>
      </section>
    </>
  );
}
