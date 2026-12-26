export function slashlessApiRewrite(pathname) {
  if (pathname === '/api/health' || pathname === '/api/sold') return pathname + '/';
  return '';
}
