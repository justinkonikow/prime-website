import { pageMeta } from '../../components/seo';
import { ReviewsBlock } from '../../components/ReviewsBlock';
import { EndorsementsShowcase } from '../../components/EndorsementsShowcase';
import { credibilityLogo } from '../../lib/credibility.mjs';
import { quotesFor } from '../../lib/review-quotes.mjs';
import { Wave4Hero } from '../../components/Wave4Hero';
import { PageClose } from '../../components/PageClose';

export const metadata = pageMeta(
  'Media, Awards and Recognition | PRIME Real Estate',
  'Where PRIME and its founders have been featured, recognized and connected.',
  '/accreditations/',
);

const SHOW = [
  ['a-and-e.svg', 'A&E', 'Lakefront Luxury', 'https://www.aetv.com/shows/lakefront-luxury'],
  ['crave.png', 'Crave', 'Lakefront Luxury', 'https://www.crave.ca/en/play/lakefront-luxury/peter-gillian-s3e1-2859582'],
  ['cottage-life.png', 'Cottage Life', 'Lakefront Luxury', 'https://tv.cottagelife.com/show/lakefront-luxury/'],
  ['citytv-plus.svg', 'Citytv+', 'Lakefront Luxury', 'https://www.citytv.com/'],
  ['global-tv.svg', 'Global TV', 'Lakefront Luxury', 'https://www.globaltv.com/'],
  ['amazon-prime-video.svg', 'Amazon Prime Video', 'Lakefront Luxury', 'https://app.primevideo.com/detail?gti=amzn1.dv.gti.e321cd1b-2f75-45a0-82d9-abbea74af4c9'],
  ['lifetime.png', 'Lifetime', 'Lakefront Luxury', 'https://www.mylifetime.com/shows/lakefront-luxury'],
  ['bravo.svg', 'Bravo', 'Lakefront Luxury', 'https://blueantmedia.com/wp-content/uploads/2023/03/BAI-New-Releases-Catalogue-2023.pdf'],
];

const PRESS = [
  ['rogers-tv.png', 'Rogers TV', 'Interviews on Rogers TV.', 'https://www.rogerstv.com/'],
  ['london-free-press.svg', 'The London Free Press', 'Real estate in the headlines.', 'https://lfpress.com/news/local-news/showpiece-downtown-london-mansion-damaged-in-fire-hits-market'],
  ['business-london.png', 'Business London', 'Business London profile.', 'https://lfpress.com/business-london/features/and-you-are-justin-konikow'],
  ['bam.webp', 'BAM', 'Justin on Over Ask.', 'https://www.youtube.com/watch?v=2XX97hIEPtc'],
];

const AWARDS = [
  ['consumer-choice-award.png', 'PRIME · Consumer Choice Award', 'Commercial Brokerage of the Year.', 'https://www.linkedin.com/posts/justinkonikow_cre-commercialrealestate-realestate-activity-7261787923170099201-AhJQ'],
  ['best-places-to-work-2021.png', 'PRIME · 2021', 'Best Places to Work.', 'https://www.linkedin.com/posts/justinkonikow_we-won-one-of-the-best-places-to-work-in-activity-6821181252138278913-GCl_'],
  ['twenty-under-forty.png', 'Justin · Class of 2021', '20 Under 40.', 'https://londonincmagazine.ca/2022/03/14/20-under-40-justin-konikow/'],
];

const CONNECTIONS = [
  ['rem-real-estate-magazine.png', 'REM Real Estate Magazine', 'Writer', 'https://realestatemagazine.ca/author/justinkonikow/'],
  ['buzz.png', 'BUZZ', 'Writer', 'https://buzzbuzzmediainc.com/master-the-craft-not-the-algorithm-justin-konikow-prime-real-estate-brokerage/'],
  ['prime-people.jpg', 'PRIME People', 'Host', 'https://podcasts.apple.com/us/podcast/prime-people-the-strategies-behind-extraordinary-success/id1482027030'],
  ['sell-it.svg', 'Sell It', 'Ambassador · Founding community member', 'https://sellit.com/'],
];

function Cards({ rows }: { rows: string[][] }) {
  return (
    <div className="accr-grid">
      {rows.map(row => {
        const logo = credibilityLogo(row[0]);
        const body = (
          <>
            <span className={logo?.badge ? 'accr-logo is-badge' : 'accr-logo'}>
              <img src={'/shared/assets/credibility/' + row[0]} alt={logo?.alt || row[1]} className={logo?.dark ? 'credibility-dark-ink' : undefined} />
            </span>
            <strong>{row[1]}</strong>
            <span>{row[2]}</span>
          </>
        );
        if (!row[3]) return <article className="accr-card" key={row[0]}>{body}</article>;
        return <a className="accr-card" key={row[0]} href={row[3]} target="_blank" rel="noopener">{body}</a>;
      })}
    </div>
  );
}

export default function AccreditationsPage() {
  return (
    <main className="accr-page">
      <Wave4Hero
        image="/images/areas/area-grand-bend.jpg"
        imageAlt="Grand Bend pier at sunset photographed by PRIME Media"
        kicker="PRIME Real Estate"
        title="Media, awards and recognition"
        lede="Recognition matters when it shows the marketing, media, and preparation a buyer or seller can expect."
        primaryHref="/contact-us/"
        primaryLabel="Talk to a specialist"
        secondaryHref="/home-valuation/"
        secondaryLabel="What's my home worth?"
      />
      <div className="page">
      <p className="accr-intro">Where PRIME and its founders have been featured, recognized and connected.</p>
      <EndorsementsShowcase />
      <p>Justin and Shannon are McGillivray Trusted Agents.</p>

      <h2>Lakefront Luxury, TV and streaming</h2>
      <p>Justin Konikow on Lakefront Luxury. 18 filming days. Multiple seasons. Multiple markets.</p>
      <Cards rows={SHOW} />

      <h2>Featured in, interviews and press</h2>
      <Cards rows={PRESS} />

      <h2>Awards and recognition</h2>
      <Cards rows={AWARDS} />

      <h2>Companies, contributions and connections</h2>
      <Cards rows={CONNECTIONS} />

      <h2>Reviews</h2>
      <ReviewsBlock quotes={quotesFor('home')} />

      <PageClose
        title="Put that standard to work on your move."
        body="Ask for a home valuation, or talk with a specialist about buying or selling."
        primaryHref="/contact-us/"
        primaryLabel="Talk to a specialist"
        secondaryHref="/home-valuation/"
        secondaryLabel="What's my home worth?"
      />
      </div>
    </main>
  );
}
