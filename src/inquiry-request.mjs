const uncertain = 'We could not confirm whether your inquiry was received. It may already have reached PRIME. Please call 519 473 9992 before sending it again.';

export async function submitInquiry(body, {fetchImpl = fetch, timeoutMs = 30000} = {}) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    let response, data;
    try {
      response = await fetchImpl('/api/leads', {
        method: 'POST', credentials: 'same-origin', cache: 'no-store',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify(body), signal: controller.signal,
      });
      data = await response.json();
    } catch { throw new Error(uncertain); }
    if (!response.ok) throw new Error(data?.error || uncertain);
    if (data?.ok !== true) throw new Error(uncertain);
    return data;
  } finally { clearTimeout(timer); }
}
