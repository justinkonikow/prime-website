// Hide protected UI before contacting the server; never imply that a failed
// or malformed response revoked the server session.
export async function confirmPortalSignOut(request, hide, confirmed) {
  hide();
  const result = await request();
  if (result?.signedOut !== true)
    throw Error('Sign-out could not be confirmed. Please retry.');
  confirmed();
}
