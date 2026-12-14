import JoinPage from '../join/page';
import { pageMeta } from '../../components/seo';
import { Founders } from '../../components/Founders';

export const metadata = pageMeta(
  'About PRIME | PRIME Real Estate',
  'A brokerage built on compensation, cloud tools and community.',
  '/about',
);

export default function AboutPage() {
  return (
    <>
      <JoinPage />
      <Founders />
    </>
  );
}
