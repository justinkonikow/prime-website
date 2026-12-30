import { createElement } from 'react';

export function MemberSoldSignIn({ error = '' } = {}) {
  return createElement(
    'section',
    { className: 'sold-gate-card', 'data-sold-gate': 'member' },
    createElement('p', { className: 'sold-gate-badge' }, 'Member access'),
    createElement(
      'form',
      { className: 'sold-gate-form', action: '/api/member/login', method: 'post' },
      createElement('h2', null, 'Member sign-in'),
      createElement('p', null, 'Sold prices stay with signed-in members. Sign in to review a residential sale, how long it took to sell, and the nearby comparisons that help a pricing conversation.'),
      createElement(
        'ul',
        { className: 'sold-gate-benefits' },
        createElement('li', null, 'The sold price and the sale date'),
        createElement('li', null, 'Days on market, so you can see how the home actually traded'),
        createElement('li', null, 'Nearby sales you can use when you buy or sell'),
      ),
      error ? createElement('p', { className: 'notice', role: 'alert' }, error) : null,
      createElement('label', null, 'Email', createElement('input', { name: 'email', type: 'email', required: true, autoComplete: 'username' })),
      createElement('label', null, 'Password', createElement('input', { name: 'password', type: 'password', required: true, autoComplete: 'current-password' })),
      createElement('button', { className: 'btn btn--primary', type: 'submit' }, 'Sign in'),
    ),
    createElement('p', { className: 'sold-gate-create' }, 'New to PRIME? ', createElement('a', { href: '/account/?intent=sold' }, 'Create a free account')),
    createElement('p', { className: 'sold-gate-session' }, 'The session ends after 60 minutes without activity.'),
  );
}

export function SoldPreviewGrid() {
  const cards = [
    { area: 'Byron', detail: '3 bed detached', photo: '/images/areas/area-byron.jpg', alt: 'Byron neighbourhood streetscape' },
    { area: 'London', detail: '4 bed detached', photo: '/images/areas/area-london.jpg', alt: 'Downtown London streetscape' },
    { area: 'Lambton Shores', detail: 'Waterfront class', photo: '/images/areas/area-grand-bend.jpg', alt: 'Grand Bend pier' },
    { area: 'Elgin County', detail: 'Residential sale', photo: '/images/areas/area-port-stanley.jpg', alt: 'Port Stanley Main Beach' },
  ];
  return createElement(
    'section',
    { className: 'sold-preview', 'data-sold-preview': 'locked', 'aria-label': 'Locked sold preview' },
    createElement('div', { className: 'sold-preview-head' },
      createElement('p', { className: 'eyebrow' }, 'Member preview'),
      createElement('h2', null, 'See the sale, then sign in for the price'),
      createElement('p', null, 'These cards are synthetic previews. Addresses, sale dates, and sold prices stay with signed-in members.'),
    ),
    createElement(
      'div',
      { className: 'sold-preview-grid' },
      ...cards.map(card => createElement(
        'article',
        { className: 'sold-preview-card', key: card.area },
        createElement('img', { src: card.photo, alt: card.alt }),
        createElement(
          'div',
          { className: 'sold-preview-copy' },
          createElement('strong', null, card.area),
          createElement('span', null, card.detail),
          createElement('em', { className: 'sold-price-badge' }, 'Sold price locked'),
        ),
      )),
    ),
  );
}

export function SoldGatePlaceholder({ area = '', noun = 'homes' } = {}) {
  const place = area || 'this area';
  const subject = noun === 'properties' ? 'properties' : 'homes';
  return createElement(
    'aside',
    { className: 'sold-nearby sold-nearby-locked', 'data-sold-gate': 'signed-out' },
    createElement('h2', null, 'Recently sold nearby'),
    createElement('p', null, 'See what similar ' + subject + ' sold for.'),
    createElement(
      'div',
      { className: 'sold-blur', 'aria-hidden': 'true' },
      createElement('span'),
      createElement('span'),
      createElement('span'),
    ),
    createElement(
      'p',
      null,
      createElement(
        'a',
        { className: 'button btn btn--primary', href: '/account/?intent=sold&area=' + encodeURIComponent(place) },
        'Create free account',
      ),
      ' ',
      createElement(
        'a',
        { className: 'button secondary', href: '/account/' },
        'Log in',
      ),
    ),
  );
}
