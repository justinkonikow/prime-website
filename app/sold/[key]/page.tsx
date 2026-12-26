import { cookies, headers } from 'next/headers';
import { pageMeta } from '../../../components/seo';
import { ListingDetailView } from '../../../components/ListingDetailView';
import { VowSessionTouch } from '../../../components/VowSessionTouch';
import { VowAccountBar } from '../../../components/VowAccountBar';
import { clientAddress } from '../../../lib/client-address.mjs';
import { readActiveMemberSession } from '../../../lib/member-session.mjs';
import { getMemberSoldListing } from '../../../lib/sold-search.mjs';
import { VowError } from '../../../lib/vow-client.mjs';
import { appendVowAudit, auditDirectory } from '../../../lib/vow-audit.mjs';
import { assertVowRateLimit } from '../../../lib/vow-rate-limit.mjs';
import { VOW_BONA_FIDE_NOTICE, VOW_COPYRIGHT_NOTICE, VOW_NOT_FULL_ACCESS_NOTICE, VOW_RELIABLE_NOTICE } from '../../../lib/vow-policy.mjs';
import { MemberSoldSignIn } from '../../../lib/sold-gate.mjs';
import { specialistArea } from '../../../lib/specialist-routing.mjs';

export const dynamic = 'force-dynamic';
export const metadata = pageMeta(
  'Sold listing | PRIME Real Estate',
  'Signed-in PRIME members can review a residential sale. This is not a public listing page.',
  '/sold',
  false,
);

function Notices() {
  return (
    <>
      <p className="notice">{VOW_RELIABLE_NOTICE}</p>
      <p className="notice">{VOW_BONA_FIDE_NOTICE}</p>
      <p className="notice">{VOW_NOT_FULL_ACCESS_NOTICE}</p>
      <p className="notice">{VOW_COPYRIGHT_NOTICE}</p>
    </>
  );
}

export default async function SoldDetailPage({ params }: { params: Promise<{ key: string }> }) {
  const { key } = await params;
  const jar = await cookies();
  const session = await readActiveMemberSession(jar.get('prime_member')?.value, process.env, Date.now());
  if (!session) {
    return (
      <main className="page">
        <div className="eyebrow">Members · residential sold data</div>
        <VowAccountBar />
        <h1>Sold listing</h1>
        <MemberSoldSignIn />
        <Notices />
      </main>
    );
  }
  const ip = clientAddress({ headers: await headers() });
  try {
    assertVowRateLimit({ key: 'detail:' + (session.email || 'member'), limit: 30, windowMs: 10 * 60 * 1000 });
    const result = await getMemberSoldListing(decodeURIComponent(key), { session, env: process.env });
    await appendVowAudit({
      directory: auditDirectory(),
      action: 'vow.detail',
      actor: session.email || '',
      role: session.role || '',
      detail: { listingKey: decodeURIComponent(key), count: result.listing ? 1 : 0, ip, sessionId: session.sid || '' },
    });
    if (!result.listing) {
      return (
        <main className="page">
          <VowSessionTouch />
          <h1>Sale unavailable</h1>
          <p role="alert">{result.error || 'That sale is not available.'}</p>
          <p><a href="/sold/">Back to sold search</a></p>
          <Notices />
        </main>
      );
    }
    const listing = {
      ...result.listing,
      id: result.listing.id,
      listPrice: result.listing.listPrice,
      address: result.listing.address,
      city: result.listing.city,
      beds: result.listing.beds,
      baths: result.listing.baths,
      propertyType: result.listing.propertyType,
      listOfficeName: result.listing.listOfficeName || '',
      listAgentName: result.listing.listAgentName,
      openHouses: [],
      rooms: (result.listing.rooms || []).filter(Boolean),
    };
    return (
      <>
        <VowSessionTouch />
        <ListingDetailView
          listing={listing}
          photos={result.listing.photos || []}
          similar={[]}
          specialist={specialistArea('residential')}
          sold
          back={<p><a href="/sold/">Back to sold search</a></p>}
          notices={<Notices />}
        />
      </>
    );
  } catch (error) {
    const message = error instanceof VowError ? error.message : 'Sold search is unavailable.';
    return (
      <main className="page">
        <h1>Sold listing</h1>
        <p className="note" role="alert">{message}</p>
        <Notices />
      </main>
    );
  }
}
