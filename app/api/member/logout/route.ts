import { logoutPost } from '../../../../lib/vow-member-routes.mjs';

export function POST(request: Request) {
  return logoutPost(request, process.env);
}
