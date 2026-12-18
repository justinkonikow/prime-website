// Logos verified on justinkonikow.com on Dec 16, 2026. Order matches that banner.
// dark: white artwork that needs a black ink filter on a light background.
// badge: tall mark that the source crops narrower than the other logos.

export const CREDIBILITY_LOGOS = [
  { file: 'a-and-e.svg', alt: 'A&E', caption: 'Lakefront Luxury' },
  { file: 'amazon-prime-video.svg', alt: 'Amazon Prime Video', caption: 'Lakefront Luxury' },
  { file: 'crave.png', alt: 'Crave', caption: 'Lakefront Luxury' },
  { file: 'cottage-life.png', alt: 'Cottage Life', caption: 'Lakefront Luxury' },
  { file: 'citytv-plus.svg', alt: 'Citytv+', caption: 'Lakefront Luxury' },
  { file: 'global-tv.svg', alt: 'Global TV', caption: 'Lakefront Luxury', dark: true },
  { file: 'lifetime.png', alt: 'Lifetime', caption: 'Lakefront Luxury' },
  { file: 'bravo.svg', alt: 'Bravo', caption: 'Lakefront Luxury' },
  { file: 'rogers-tv.png', alt: 'Rogers TV', caption: 'Television appearances' },
  { file: 'london-free-press.svg', alt: 'The London Free Press', caption: 'Featured in' },
  { file: 'business-london.png', alt: 'Business London', caption: 'Featured in' },
  { file: 'bam.webp', alt: 'BAM', caption: 'Over Ask, featured guest' },
  { file: 'rem-real-estate-magazine.png', alt: 'REM Real Estate Magazine', caption: 'Writer' },
  { file: 'buzz.png', alt: 'BUZZ', caption: 'Writer and speaker', dark: true },
  { file: 'sell-it.svg', alt: 'Sell It', caption: 'Ambassador' },
  { file: 'mcgillivray-trusted.png', alt: 'McGillivray Trusted', caption: 'Justin and Shannon', dark: true },
  { file: 'consumer-choice-award.png', alt: 'Consumer Choice Award', caption: 'Commercial Brokerage of the Year' },
  { file: 'twenty-under-forty.png', alt: 'Twenty Under Forty', caption: 'Justin, class of 2021' },
  { file: 'best-places-to-work-2021.png', alt: 'Best Places to Work', caption: 'PRIME, 2021', badge: true },
  { file: 'prime-people.jpg', alt: 'PRIME People', caption: 'Podcast host' },
  { file: 'prime-real-estate.png', alt: 'PRIME Real Estate', caption: '' },
];

export function credibilityLogo(file) {
  return CREDIBILITY_LOGOS.find(logo => logo.file === file) || null;
}
