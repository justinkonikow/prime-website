import Link from 'next/link';
import { pageMeta } from '../../components/seo';
import { ASSET_CLASSES, MAJOR_MARKETS, marketImageSources } from '../../lib/community-markets.mjs';
import { ccCreditsFor } from '../../lib/photo-credits.mjs';

export const metadata = pageMeta(
  'Southwestern Ontario Communities | PRIME Real Estate',
  'Browse PRIME major markets across Southwestern Ontario, from London and Middlesex to Lake Huron, Lake Erie, and Chatham-Kent.',
  '/communities',
);

export default function CommunitiesPage() {
  const credits = ccCreditsFor(marketImageSources());
  return (
    <main className="page communities-page">
      <div className="eyebrow">Southwestern Ontario</div>
      <h1>Communities across the region.</h1>
      <p className="communities-lead">Start with a major market, then open a town or county for local notes and a PRIME specialist.</p>

      <section className="major-markets" aria-labelledby="major-markets-heading">
        <h2 id="major-markets-heading">Major markets</h2>
        <ul>
          {MAJOR_MARKETS.map(market => (
            <li key={market.href}>
              <article className="market-card">
                <Link className="market-card-link" href={market.href}>
                  <img src={market.image} alt={market.alt} />
                  <span className="market-copy">
                    <strong>{market.name}</strong>
                    <span>{market.note}</span>
                  </span>
                </Link>
                <ul className="market-submarkets">
                  {market.submarkets.map(place => (
                    <li key={place.name}>
                      {place.href ? <Link href={place.href}>{place.name}</Link> : <span>{place.name}</span>}
                    </li>
                  ))}
                </ul>
              </article>
            </li>
          ))}
        </ul>
      </section>

      <section className="asset-class-explore" aria-labelledby="asset-class-explore-heading">
        <h2 id="asset-class-explore-heading">Explore by Asset Class</h2>
        <p>Waterfront, luxury, and other property types sit here, separate from the geographic markets above.</p>
        <ul>
          {ASSET_CLASSES.map(item => (
            <li key={item.name}>
              <article className="asset-explore-card">
                <Link href={item.href}>
                  <img src={item.image} alt={item.alt} />
                  <span className="market-copy">
                    <strong>{item.name}</strong>
                    <span>{item.note}</span>
                  </span>
                </Link>
                {item.links ? (
                  <p className="asset-explore-links">
                    {item.links.map(link => (
                      <Link key={link.href} href={link.href}>{link.name}</Link>
                    ))}
                  </p>
                ) : null}
              </article>
            </li>
          ))}
        </ul>
      </section>

      {credits.length ? (
        <footer className="photo-attribution">
          <p>Local landmark photographs on this page are used under Creative Commons licences.</p>
          <ul>
            {credits.map(credit => (
              <li key={credit.image}>
                {credit.landmark}: {credit.author}, {credit.license}
                {credit.commonsPage ? (
                  <>
                    {' '}
                    <a href={credit.commonsPage} rel="noopener noreferrer">Wikimedia Commons</a>
                  </>
                ) : null}
              </li>
            ))}
          </ul>
        </footer>
      ) : null}
    </main>
  );
}
