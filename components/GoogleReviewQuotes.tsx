type CuratedQuote = {
  id: string;
  name: string;
  when: string;
  text: string;
};

export function GoogleReviewQuotes({ quotes }: { quotes: CuratedQuote[] }) {
  if (!quotes.length) return null;
  return (
    <ol className="google-review-list">
      {quotes.map(quote => (
        <li key={quote.id}>
          <blockquote>
            <p>{quote.text}</p>
          </blockquote>
          <p>{quote.name}, {quote.when}. Google review.</p>
        </li>
      ))}
    </ol>
  );
}
