export function EditorialGuide({
  place,
  lifestyle,
  schools,
  commute,
}: {
  place: string;
  lifestyle: string;
  schools: string;
  commute: string;
}) {
  return (
    <section className="editorial-guide" aria-labelledby="editorial-guide-heading">
      <h2 id="editorial-guide-heading">Living in {place}</h2>
      <div className="editorial-guide-grid">
        <article>
          <h3>Lifestyle</h3>
          <p>{lifestyle}</p>
        </article>
        <article>
          <h3>Schools</h3>
          <p>{schools}</p>
        </article>
        <article>
          <h3>Commute</h3>
          <p>{commute}</p>
        </article>
        <article>
          <h3>Price snapshot</h3>
          <p>Ask PRIME for a current local price snapshot for {place}. A specialist will use the properties and dates that match your search, not a regional average.</p>
        </article>
      </div>
    </section>
  );
}
