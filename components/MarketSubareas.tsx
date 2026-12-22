import Link from 'next/link';
import { MAJOR_MARKETS } from '../lib/community-markets.mjs';

export function MarketSubareas({ path }: { path: string }) {
  const market = MAJOR_MARKETS.find(item => item.href === path);
  if (!market) return null;
  return (
    <nav className="market-subarea-nav" aria-labelledby="market-subareas-heading">
      <h2 id="market-subareas-heading">Towns and neighbourhoods</h2>
      <ul>
        {market.submarkets.map(place => (
          <li key={place.href}>
            <Link href={place.href}>{place.name}</Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
