// Bound the lifetime of protected results already held by an open browser tab.
// This does not poll the feed or claim that source removals are instantaneous.
export const SOLD_RESULT_MAX_AGE_MS = 15 * 60 * 1000;
export function watchSoldResultLifetime(onExpire, {target = window, now = Date.now,
  setTimer = setTimeout, clearTimer = clearTimeout} = {}) {
  const loadedAt = now();
  let disposed = false, timer;
  const events = ['focus', 'pageshow', 'visibilitychange'];
  function dispose() {
    disposed = true;
    clearTimer(timer);
    for (const event of events) target.removeEventListener(event, check);
  }
  function check() {
    if (disposed) return;
    const age = now() - loadedAt;
    // Also clear if the browser clock moved backward: age is then uncertain.
    if (age < 0 || age >= SOLD_RESULT_MAX_AGE_MS) {
      dispose();
      onExpire();
    }
  }
  for (const event of events) target.addEventListener(event, check);
  timer = setTimer(() => {
    if (disposed) return;
    dispose();
    onExpire();
  }, SOLD_RESULT_MAX_AGE_MS);
  return dispose;
}
