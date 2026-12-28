import Link from 'next/link';

export function AssetHubSearch({
  heading,
  lede,
  mapHref,
  hidden = {},
  placeholder = 'Search city, street, or MLS...',
}: {
  heading: string;
  lede: string;
  mapHref: string;
  hidden?: Record<string, string>;
  placeholder?: string;
}) {
  return (
    <section className="asset-hub-search" aria-labelledby="asset-hub-search-heading">
      <div>
        <p className="eyebrow">Search this asset class</p>
        <h2 id="asset-hub-search-heading">{heading}</h2>
        <p>{lede}</p>
      </div>
      <form className="asset-hub-search-form" action="/listings/" method="get">
        {Object.entries(hidden).map(([name, value]) => (
          <input key={name} type="hidden" name={name} value={value} />
        ))}
        <label className="asset-hub-search-field">
          <span className="sr-only">Search listings</span>
          <input name="q" aria-label="Search listings" placeholder={placeholder} />
        </label>
        <button className="button" type="submit">Search</button>
        <Link className="button secondary" href={mapHref}>Open map search</Link>
      </form>
    </section>
  );
}
