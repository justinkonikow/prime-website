import { pageMeta } from '../../components/seo';
import { PrivacyPolicy } from '../../components/PrivacyPolicy';

export const metadata = pageMeta(
  'Privacy Notice | PRIME Real Estate',
  'How PRIME collects, uses, and discloses personal information.',
  '/privacy-policy/',
  false,
);

export default function PrivacyPolicyPage() {
  return <PrivacyPolicy />;
}
