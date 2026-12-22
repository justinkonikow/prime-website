import type { Metadata } from 'next';
import '../src/responsive.css';
import './claude.css';
import 'maplibre-gl/dist/maplibre-gl.css';
import { Chrome } from '../components/Chrome';
import { LegalFinePrint } from '../components/LegalFinePrint';
import { JsonLd } from '../components/JsonLd';
import { AccountActivity } from '../components/AccountActivity';
import { Analytics } from '../components/Analytics';
import { MeasureEvents } from '../components/MeasureEvents';
import { TrackingBridge } from '../components/TrackingBridge';
import { ConsentBanner } from '../components/ConsentBanner';
import { organizationJsonLd, websiteJsonLd } from '../lib/structured-data.mjs';

export const metadata: Metadata = {
  metadataBase: new URL('https://www.primebrokerage.ca'),
  title: { default: 'PRIME Real Estate Brokerage | Southwestern Ontario', template: '%s' },
  description: 'Search available Southwestern Ontario properties and contact PRIME about buying, selling or a home valuation.',
  robots: process.env.PRIME_PUBLIC === '1' ? { index: true, follow: true } : { index: false, follow: false },
  verification: process.env.GSC_VERIFICATION ? { google: process.env.GSC_VERIFICATION } : undefined,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-CA">
      <body>
        <JsonLd data={organizationJsonLd()} />
        <JsonLd data={websiteJsonLd()} />
        <AccountActivity />
        <Analytics />
        <TrackingBridge publicSite={process.env.PRIME_PUBLIC === '1'} />
        <MeasureEvents />
        <ConsentBanner />
        <Chrome notices={<LegalFinePrint />}>{children}</Chrome>
      </body>
    </html>
  );
}
