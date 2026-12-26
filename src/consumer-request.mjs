export async function requestConsumer(route, body, {fetchImpl = fetch, timeoutMs = 30000} = {}) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetchImpl('/api/portal/' + route, {
      credentials:'same-origin', cache:'no-store', signal:controller.signal,
      ...(body ? {method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)} : {}),
    });
    let result;
    try { result = await response.json(); }
    catch (error) {
      if (controller.signal.aborted) throw error;
      throw Error('The portal returned an unreadable response. Please retry.');
    }
    if (!response.ok) throw Object.assign(Error(result?.error || 'The portal is unavailable.'), {status:response.status});
    return result;
  } catch (error) {
    if (controller.signal.aborted) throw Error(body
      ? 'The connection timed out before we could confirm the result. Your account request may have completed. Check your inbox if you requested an email. If you were saving a password, reload and try signing in before requesting another verification email.'
      : 'The connection took too long. Check your connection and retry.');
    throw error;
  } finally { clearTimeout(timer); }
}
