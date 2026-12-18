import { pageMeta } from '../../components/seo';
import { ChecklistPage } from '../../components/ChecklistPage';

export const metadata = pageMeta(
  "Buyer's Checklist | PRIME Real Estate",
  "The PRIME Buyer's First-Conversation Checklist from PRIME Real Estate Brokerage. What to have ready before you look.",
  '/buyer-checklist',
  false,
);

export default function BuyerChecklistPage() {
  return <ChecklistPage file="buyer-checklist.md" kicker="PRIME Real Estate Brokerage" />;
}
