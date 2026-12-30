import { sessionGet } from '../../../../lib/vow-member-routes.mjs';

export function GET(request: Request) {
  return sessionGet(request, process.env);
}
