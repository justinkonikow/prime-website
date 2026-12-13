import { pageMeta } from '../../components/seo';

export const metadata = pageMeta(
  'Unsubscribe | PRIME Real Estate',
  'Stop market updates from PRIME Real Estate Brokerage.',
  '/unsubscribe',
  false,
);

export default function UnsubscribeLayout({ children }: { children: React.ReactNode }) {
  return children;
}
