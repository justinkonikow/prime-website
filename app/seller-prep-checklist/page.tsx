import { pageMeta } from '../../components/seo';
import { ChecklistPage } from '../../components/ChecklistPage';

export const metadata = pageMeta(
  'Seller Prep Checklist | PRIME Real Estate',
  'The PRIME Seller Prep Checklist from PRIME Real Estate Brokerage. Paperwork, prep, and what to leave alone before you list.',
  '/seller-prep-checklist',
  false,
);

export default function SellerChecklistPage() {
  return (
    <ChecklistPage
      file="seller-prep-checklist.md"
      kicker="PRIME Real Estate Brokerage"
      close={{
        primaryHref: '/home-valuation/',
        primaryLabel: "What's my home worth?",
        secondaryHref: '/contact-us/',
        secondaryLabel: 'Talk to a specialist',
      }}
    />
  );
}
