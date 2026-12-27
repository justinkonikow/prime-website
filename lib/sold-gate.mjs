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
