import { pageMeta } from '../../components/seo';
import { PrivacyPolicy } from '../../components/PrivacyPolicy';

export const metadata = pageMeta(
  'Privacy Notice | PRIME Real Estate',
  'How PRIME collects, uses, and discloses personal information.',
  '/prime-privacy-policy/',
  false,
);

export default function PrivacyPage() {
  return <PrivacyPolicy />;
}
