import { pageMeta } from '../../components/seo';
import { AccountDesk } from '../../components/AccountDesk';
import { VowAccountBar } from '../../components/VowAccountBar';
import { accountTabFromQuery } from '../../lib/account-tab.mjs';

export const dynamic = 'force-dynamic';

export const metadata = pageMeta(
  'Free account | PRIME Real Estate',
  'Create a free consumer account to see residential sold prices and save homes. Email verification is required.',
  '/account',
  false,
);

const memberBenefits = [
  ['Saved homes', 'Keep the homes you mark from search or a listing page in one place.'],
  ['Saved searches', 'Ask PRIME to watch an area. A specialist follows up. The watch does not send automated listing emails.'],
  ['Price alerts', 'Start a search watch when you want a local advisor to follow new matches and price changes with you.'],
];

export default async function AccountPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const query = await searchParams;
  const preview = query.preview === 'signup' || query.preview === 'terms' || query.preview === 'welcome' ? query.preview : '';
  const area = typeof query.area === 'string' ? query.area.slice(0, 80) : '';
  const asset = typeof query.asset === 'string' ? query.asset.slice(0, 40) : '';
  const sourcePage = typeof query.source === 'string' && query.source.startsWith('/') ? query.source.slice(0, 200) : '/account/';
  const initialTab = accountTabFromQuery({
    mode: typeof query.mode === 'string' ? query.mode : '',
    tab: typeof query.tab === 'string' ? query.tab : '',
  });
  const welcome = preview === 'welcome';
  return (
    <main className="page form-page lead-page account-page account-luxury">
      <section className="account-hero" aria-labelledby="account-heading">
        <img src="/images/areas/area-london.jpg" alt="Downtown London streetscape photographed by PRIME Media" />
        <div className="account-hero-copy">
          <p className="eyebrow">Consumer account</p>
          <h1 id="account-heading">{welcome ? 'Your member desk.' : 'A private place for the homes you are watching.'}</h1>
          <p>{welcome ? 'Saved homes, watched searches, and price alerts stay with your PRIME account.' : 'Create a free account to see sold prices nearby and save homes. Active listings stay open without an account.'}</p>
          <VowAccountBar />
        </div>
      </section>
      <div className={welcome ? 'account-shell is-member' : 'account-shell'}>
        {welcome ? null : (
          <aside className="account-value" aria-label="Member benefits">
            {memberBenefits.map(([title, body]) => (
              <article key={title}>
                <h2>{title}</h2>
                <p>{body}</p>
              </article>
            ))}
          </aside>
        )}
        <AccountDesk preview={preview} area={area} asset={asset} sourcePage={sourcePage} initialTab={initialTab} />
      </div>
    </main>
  );
}
