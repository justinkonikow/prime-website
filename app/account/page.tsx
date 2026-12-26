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
  return (
    <main className="page narrow form-page lead-page account-page">
      <p className="eyebrow">Consumer account</p>
      <VowAccountBar />
      <AccountDesk preview={preview} area={area} asset={asset} sourcePage={sourcePage} initialTab={initialTab} />
    </main>
  );
}
