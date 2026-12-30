import Link from 'next/link';

export function PageClose({
  title,
  body,
  primaryHref,
  primaryLabel,
  secondaryHref,
  secondaryLabel,
}: {
  title: string;
  body: string;
  primaryHref: string;
  primaryLabel: string;
  secondaryHref: string;
  secondaryLabel: string;
}) {
  return (
    <section className="page-close">
      <h2>{title}</h2>
      <p>{body}</p>
      <p>
        <Link className="button" href={primaryHref}>{primaryLabel}</Link>
        {' '}
        <Link className="button secondary" href={secondaryHref}>{secondaryLabel}</Link>
      </p>
    </section>
  );
}
