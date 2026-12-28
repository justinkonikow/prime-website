import { HERO_SLIDES } from '../lib/hero-slides.mjs';
import { photoCredit } from '../lib/photo-credits.mjs';

export function HeroPhotoCredits() {
  return (
    <div className="hero-photo-credits" data-hero-credits="true">
      {HERO_SLIDES.map((slide, index) => {
        const credit = photoCredit(slide.src);
        if (!credit) return null;
        return (
          <p className={'photo-credit hero-photo-credit hero-photo-credit-' + index} data-hero-credit={slide.label} key={slide.src}>
            Photo: {credit.landmark}. {credit.author}, {credit.license}
            {credit.commonsPage ? (
              <>
                {' '}
                <a href={credit.commonsPage} rel="noopener noreferrer">Wikimedia Commons</a>
              </>
            ) : null}
          </p>
        );
      })}
    </div>
  );
}
