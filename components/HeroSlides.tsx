const slides = [
  { src: '/images/homepage/asset-residential.jpg', label: 'Residential' },
  { src: '/images/homepage/hero-glendon-twilight.jpg', label: 'Luxury' },
  { src: '/images/homepage/asset-farms.jpg', label: 'Farms & Land' },
  { src: '/images/homepage/asset-commercial.jpg', label: 'Commercial & Investments' },
  { src: '/images/homepage/asset-recreational.jpg', label: 'Recreational' },
  { src: '/images/homepage/asset-new-development.jpg', label: 'New Development' },
];

export function HeroSlides() {
  return (
    <>
      <div className="hc-hero-slides">
        {slides.map((slide, index) => (
          <img key={slide.src} className={'hc-hero-photo hc-hero-photo-' + index} src={slide.src} alt="" />
        ))}
      </div>
      <div className="hero-indicator">
        <div className="hero-live-labels" aria-hidden="true">
          {slides.map((slide, index) => (
            <span className={'hero-live-label hero-live-label-' + index} key={slide.label}>{slide.label}</span>
          ))}
        </div>
        <div className="hero-dots" role="group" aria-label="Preview a property class">
          {slides.map((slide, index) => (
            <span key={slide.label}>
              <input className="hero-dot-input" type="radio" name="hero-class" id={'hero-class-' + index} />
              <label className={'hero-dot hero-dot-' + index} htmlFor={'hero-class-' + index}>{slide.label}</label>
            </span>
          ))}
        </div>
      </div>
    </>
  );
}
