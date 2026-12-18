import { soldGet } from '../../../lib/vow-member-routes.mjs';

export function GET(request: Request) {
  return soldGet(request, process.env);
}
