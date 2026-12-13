import Link from 'next/link';
import { pageMeta } from '../../components/seo';

export const metadata = pageMeta(
  'Crown Homes & Landings | New Homes with PRIME',
  'Explore Crown Homes at Sunningdale Court in London and Landings Port Stanley. Contact PRIME about current options and your new-home plans.',
  '/new-development',
);

export default function NewHomesPage() {
  return (
    <main className="page">
      <div className="eyebrow">New homes & developments</div>
      <h1>A new home starts with the right questions.</h1>
      <p>Explore your options in Southwestern Ontario. Tell PRIME where you want to live, the home you have in mind and when you hope to move.</p>
      <nav className="chips" aria-label="Featured developments">
        <a className="button secondary" href="#crown-sunningdale">Crown Homes · Sunningdale</a>
        <a className="button secondary" href="#landings-port-stanley">Landings · Port Stanley</a>
      </nav>
      <section className="notice" id="crown-sunningdale">
        <div className="eyebrow">North London · Crown Homes</div>
        <h2>A home shaped around you at Sunningdale Court.</h2>
        <p>Explore custom-home options with Crown Homes in north London. Sunningdale Court sits south of Sunningdale Road, between Medway Valley and Wonderland Road. Start with the way you want to live, then compare the home design and setting that fit your plans.</p>
        <p>Sunningdale Court and Sunningdale Crossing are separate communities. Let us know which one interests you so your questions reach the right project.</p>
        <Link className="button" href="/contact">Ask PRIME about Crown Homes</Link>
      </section>
      <section className="notice" id="landings-port-stanley">
        <div className="eyebrow">Port Stanley · Domus Developments</div>
        <h2>Your next chapter at Landings Port Stanley.</h2>
        <p>The Landings Condos is a Domus Developments community in Port Stanley. Its bungalow townhome designs put everyday living on the main floor, with basement space offering flexibility. Compare the layout, garage and storage with the way you want to use your home.</p>
        <Link className="button" href="/contact">Ask PRIME about Landings</Link>
      </section>
      <p>Prices, available homes and completion dates can change. Contact PRIME for the current details of a specific home or lot before making plans. An inquiry does not reserve a property or create a representation agreement.</p>
    </main>
  );
}
