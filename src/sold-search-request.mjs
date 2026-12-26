// Bound both the request and response-body read; never cache sold records.
export async function requestSoldSearch(url, {fetchImpl = fetch, timeoutMs = 30000} = {}) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetchImpl(url, {
      credentials: 'same-origin', cache: 'no-store', signal: controller.signal,
    });
    const data = await response.json();
    return {response, data};
  } catch (error) {
    if (controller.signal.aborted) {
      throw new Error('The search took too long. Check your connection and try again.');
    }
    throw error;
  } finally {
    clearTimeout(timer);
  }
}
