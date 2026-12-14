import Link from 'next/link';

export function SoldPrompt({ area = '' }: { area?: string }) {
  const query = area ? '&area=' + encodeURIComponent(area) : '';
  return (
    <aside className="sold-prompt">
      <p>See what similar homes sold for.</p>
      <p><Link className="button" href={'/account/?intent=sold' + query}>Sign in free to see sold prices nearby</Link></p>
    </aside>
  );
}
