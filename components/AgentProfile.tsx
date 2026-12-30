import Link from 'next/link';
import { EndorsementsShowcase } from './EndorsementsShowcase';
import { ReviewsBlock } from './ReviewsBlock';
import { SpecialistInquiry } from './SpecialistInquiry';
import { ActiveClassList } from './ActiveClassList';
import { quotesFor } from '../lib/review-quotes.mjs';
import { MobileActionBar } from './MobileActionBar';

type Card = {
  id: string;
  address: string | null;
  city: string | null;
  listPrice: number | null;
  listOfficeName: string;
};

export function AgentProfile({
  profile,
  listings,
}: {
  profile: {
    slug: string;
    name: string;
    title: string;
    photo: string;
    specialties: string[];
    areas: string[];
    benefits: string[];
    bio: string | null;
  };
  listings: Card[];
}) {
  return (
    <main className="page agent-luxury">
      <nav className="wave4-breadcrumb" aria-label="Breadcrumb">
        <Link href="/agents/">Agents</Link>
        <span aria-hidden="true"> / </span>
        <span>{profile.name}</span>
      </nav>
      <section className="agent-profile-hero">
        <img className="agent-portrait" src={profile.photo} alt={profile.name} />
        <div>
          <p className="eyebrow">{profile.title}</p>
          <h1>{profile.name}</h1>
          <p>{profile.bio || profile.name + ' helps buyers and sellers through PRIME Real Estate Brokerage.'}</p>
          <p className="agent-areas-label">Areas served</p>
          <ul className="agent-area-chips" aria-label="Areas served">
            {profile.areas.map(item => <li key={item}>{item}</li>)}
          </ul>
          <ul className="agent-benefit-list">
            {profile.benefits.map(item => <li key={item}>{item}</li>)}
          </ul>
        </div>
        <aside className="agent-contact-card" id="agent-contact">
          <p className="eyebrow">Consultation</p>
          <h2>Talk with PRIME</h2>
          <p>Inquiries go through the brokerage. A specialist follows up by email.</p>
          <p><a className="button" data-hero-primary="" href="#agent-consult">Book a consultation</a></p>
          <p><a className="button secondary" href="tel:+15194739992">Call 519-473-9992</a></p>
        </aside>
      </section>
      <section className="agent-profile-meta">
        <article>
          <h2>Specialties</h2>
          <ul>{profile.specialties.map(item => <li key={item}>{item}</li>)}</ul>
        </article>
        <article>
          <h2>Areas served</h2>
          <ul>{profile.areas.map(item => <li key={item}>{item}</li>)}</ul>
        </article>
      </section>
      <section className="agent-consult" id="agent-consult">
        <SpecialistInquiry sourcePage={'/agents/' + profile.slug + '/'} assetClass="residential" heading="Book a consultation" showAgreement submitLabel="Send to PRIME" />
      </section>
      <ActiveClassList listings={listings} heading="Active listings to review with this specialist" />
      <section className="agent-sold-note">
        <h2>Sold context</h2>
        <p>Signed-in clients can review residential sold data with a free account. Ask for recent sales that match the street, property class, and timing you care about.</p>
        <p><Link className="button secondary" href="/account/">Create a free account</Link></p>
      </section>
      {profile.slug === 'justin-konikow' ? <EndorsementsShowcase /> : null}
      <ReviewsBlock quotes={quotesFor('about')} />
      <p className="agent-profile-back"><Link href="/our-team/">See the full PRIME team</Link></p>
      <MobileActionBar alertsHref="#agent-contact" primaryLabel="Book a consultation" />
    </main>
  );
}
