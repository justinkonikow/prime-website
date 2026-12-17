export const GOOGLE_QUOTES = [
  {
    id: 'q1',
    name: 'Nikko Esguerra',
    when: 'May 2023',
    text: "I've been very impressed with the team at Prime! They have an expert in every field - residential, commercial, investing & new development. Everyone is knowledgeable and very friendly. They'll go above & beyond to ensure you're satisfied!",
  },
  {
    id: 'q2',
    name: 'Ifan Hadi Kusuma',
    when: 'May 2023',
    text: 'They helped us to sell our house in London when the real-estate market very hard for the seller but still they succeeded to sell our house at better price, more than average house prices in the area, they fought to get the top dollar for our house, THANK YOU VERY MUCH. They are very knowledgeable, always available to answer any questions we need.',
  },
  {
    id: 'q3',
    name: 'Christian Vemb',
    when: 'July 2023',
    text: "I have just completed my 4th transaction with the Prime Real Estate Team and it's been yet another amazing experience. Their professionalism, expertise and commitment to client satisfaction were outstanding. They listened to my needs, provided comprehensive information and guided me through the entire process with clarity.",
  },
  {
    id: 'q4',
    name: 'Terri Legault',
    when: 'October 2023',
    text: 'Justin and the team at prime brokerage are top notch. They truly care about you and your experience and help make you feel confident in the biggest decisions you make when buying your home. Justin and his team have gone above and beyond for me in my real estate investing journey.',
  },
  {
    id: 'q5',
    name: 'Peggy Lawford',
    when: 'September 2023',
    text: 'We have bought and sold residences and have been put through the wringer by many agents too many times over the years .Justin Konikow and his team at Prime put together this recent deal for us with an absolute minimum of hassle, in record time , maximized our sale price and looked after so many details....',
  },
];

const SLOTS = {
  home: ['q1', 'q2', 'q3', 'q4', 'q5'],
  sellers: ['q2', 'q5'],
  commercial: ['q4'],
  about: ['q3'],
};

export function quotesFor(slot) {
  const ids = SLOTS[slot] || [];
  return ids.map(id => GOOGLE_QUOTES.find(quote => quote.id === id)).filter(Boolean);
}

export function reviewCards(liveReviews, curated) {
  const cards = [];
  const names = new Set();
  for (const review of liveReviews || []) {
    const name = String(review?.authorName || '').trim();
    if (!name || names.has(name.toLowerCase())) continue;
    names.add(name.toLowerCase());
    cards.push({
      id: String(review.id || name),
      name,
      when: String(review.when || ''),
      text: String(review.text || ''),
      rating: Number(review.rating) || 5,
    });
  }
  const extras = curated && curated.length ? curated : GOOGLE_QUOTES;
  for (const quote of extras) {
    if (!quote || names.has(quote.name.toLowerCase())) continue;
    names.add(quote.name.toLowerCase());
    cards.push({ id: quote.id, name: quote.name, when: quote.when, text: quote.text, rating: 5 });
  }
  return cards;
}
