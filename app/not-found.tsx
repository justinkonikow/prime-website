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
      </Wave4Hero>
      <section className="page not-found-links">
        <h2>Quick links</h2>
        <ul className="platform-links">
          <li><Link href="/">Home</Link></li>
          <li><Link href="/listings/">Search homes</Link></li>
          <li><Link href="/communities/">Communities</Link></li>
          <li><Link href="/our-team/">Our Team</Link></li>
          <li><Link href="/contact-us/">Contact</Link></li>
          <li><Link href="/home-valuation/">Home valuation</Link></li>
        </ul>
      </section>
    </main>
  );
}
