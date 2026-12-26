import Link from 'next/link';
import type { ReactNode } from 'react';

export function Wave4Hero({
  image,
  imageAlt,
  kicker,
  title,
  lede,
  primaryHref,
  primaryLabel,
  secondaryHref,
  secondaryLabel,
  children,
}: {
  image: string;
  imageAlt: string;
  kicker: string;
  title: string;
  lede: string;
  primaryHref?: string;
  primaryLabel?: string;
  secondaryHref?: string;
  secondaryLabel?: string;
  children?: ReactNode;
}) {
  return (
    <section className="wave4-hero">
      <img className="wave4-hero-photo" src={image} alt={imageAlt} />
      <div className="wave4-hero-grad" />
      <div className="wave4-hero-copy">
        <p className="hc-kicker">{kicker}</p>
        <h1>{title}</h1>
        <p className="wave4-hero-lede">{lede}</p>
        {primaryHref && primaryLabel ? (
          <p className="wave4-hero-actions">
            <Link className="button" href={primaryHref}>{primaryLabel}</Link>
            {secondaryHref && secondaryLabel ? <Link className="button secondary" href={secondaryHref}>{secondaryLabel}</Link> : null}
          </p>
        ) : null}
        {children}
      </div>
    </section>
  );
}
