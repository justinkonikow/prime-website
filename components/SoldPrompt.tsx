import Link from 'next/link';

export function SoldPrompt({ area = '' }: { area?: string }) {
  const query = area ? '&area=' + encodeURIComponent(area) : '';
  return (
    <aside className="sold-prompt">
      <p>See what similar homes sold for.</p>
      <p><Link className="button btn btn--primary" href={'/account/?intent=sold' + query}>Create free account</Link></p>
    </aside>
  );
}
