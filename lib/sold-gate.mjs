import { createElement } from 'react';

export function MemberSoldSignIn({ error = '' } = {}) {
  return createElement(
    'form',
    { className: 'notice', action: '/api/member/login', method: 'post' },
    createElement('h2', null, 'Member sign-in'),
    createElement('p', null, 'Sold search stays behind a member session. Sign in with your PRIME work email and the password issued for your account. The session ends after 60 minutes without activity. A PropTx reviewer uses the separate account configured on this server.'),
    error ? createElement('p', { className: 'notice', role: 'alert' }, error) : null,
    createElement('label', null, 'Work email', createElement('input', { name: 'email', type: 'email', required: true, autoComplete: 'username' })),
    createElement('label', null, 'Password', createElement('input', { name: 'password', type: 'password', required: true, autoComplete: 'current-password' })),
    createElement('button', { type: 'submit' }, 'Sign in'),
  );
}

export function SoldGatePlaceholder({ area = '' } = {}) {
  const place = area || 'this area';
  return createElement(
    'aside',
    { className: 'sold-nearby sold-nearby-locked', 'data-sold-gate': 'signed-out' },
    createElement('h2', null, 'Recently sold nearby'),
    createElement('p', null, 'See what similar homes sold for.'),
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
        { className: 'button', href: '/account/?intent=sold&area=' + encodeURIComponent(place) },
        'Sign in free to see sold prices nearby',
      ),
    ),
  );
}
