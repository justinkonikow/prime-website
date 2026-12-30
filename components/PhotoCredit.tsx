import { photoCredit } from '../lib/photo-credits.mjs';

export function PhotoCredit({ src }: { src: string }) {
  const credit = photoCredit(src);
  if (!credit) return null;
  return (
    <p className="photo-credit">
      Photo: {credit.landmark}. {credit.author}, {credit.license}
      {credit.commonsPage ? (
        <>
          {' '}
          <a href={credit.commonsPage} rel="noopener noreferrer">Wikimedia Commons</a>
        </>
      ) : null}
    </p>
  );
}
