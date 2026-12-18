import { pageMeta } from '../../components/seo';
import { TeamGrid } from '../../components/TeamGrid';

export const metadata = pageMeta(
  'Our Team | PRIME Real Estate',
  'Meet the people at PRIME Real Estate, Brokerage.',
  '/our-team/',
);

export default function AgentsIndex() {
  return <TeamGrid />;
}
