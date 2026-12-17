import { ReviewFeed, type ReviewCard } from './ReviewFeed';

type CuratedQuote = {
  id: string;
  name: string;
  when: string;
  text: string;
};

export function GoogleReviewQuotes({ quotes }: { quotes: CuratedQuote[] }) {
  if (!quotes.length) return null;
  const cards: ReviewCard[] = quotes.map(quote => ({
    id: quote.id,
    name: quote.name,
    when: quote.when,
    text: quote.text,
    rating: 5,
  }));
  return <ReviewFeed cards={cards} />;
}
