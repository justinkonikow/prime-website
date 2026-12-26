export async function requestMember(route, body, {fetchImpl = fetch, timeoutMs = 30000} = {}) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetchImpl('/api/member/' + route, {
      credentials:'same-origin', cache:'no-store', signal:controller.signal,
      ...(body ? {method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)} : {}),
    });
    let result;
    try { result = await response.json(); }
    catch (error) {
      if (controller.signal.aborted) throw error;
      throw Error('Member workspace returned an unreadable response. Please retry.');
    }
    if (!response.ok) throw Object.assign(Error(result?.error || 'Member workspace is unavailable.'), {status:response.status});
    return result;
  } catch (error) {
    if (controller.signal.aborted) throw Error(body
      ? 'The connection timed out before we could confirm the result. If you were setting a password, setup may have completed. Reload and try signing in with that password before requesting another invitation.'
      : 'The connection took too long. Check your connection and retry.');
    throw error;
  } finally { clearTimeout(timer); }
}
