// Account desk tab selection from the query string.
// Safe to import from client components: no secrets and no I/O.

export function accountTabFromQuery(query = {}) {
  const mode = String(query.mode || query.tab || '').trim().toLowerCase();
  if (mode === 'signin' || mode === 'sign-in' || mode === 'login' || mode === 'log-in') return 'signin';
  return 'create';
}

export function accountSignInHref() {
  return '/account/?mode=signin';
}
