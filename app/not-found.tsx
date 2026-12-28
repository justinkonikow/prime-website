import Link from 'next/link';
import { HomeSearch } from '../components/HomeSearch';
import { Wave4Hero } from '../components/Wave4Hero';

export default function NotFound() {
  return (
    <main className="not-found-page">
      <Wave4Hero
        image="/images/areas/area-london.jpg"
        imageAlt="Downtown London streetscape photographed by PRIME Media"
        kicker="404"
        title="That page is not on this site."
        lede="Search current listings, or use a quick link to keep moving."
      >
        <HomeSearch status="" showValue={false} />
        <ul className="platform-links not-found-quick">
          <li><Link href="/listings/?view=map">Map Search</Link></li>
          <li><Link href="/sellers/">Sellers</Link></li>
          <li><Link href="/communities/">Communities</Link></li>
          <li><Link href="/contact-us/">Contact</Link></li>
        </ul>
      </Wave4Hero>
    </main>
  );
}
