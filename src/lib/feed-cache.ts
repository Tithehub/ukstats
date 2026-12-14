/** Share concurrent refreshes and retain dated last-good data during outages. */
export function feedCache<T>(load: () => Promise<T>, ttl: number, retryDelay: number) {
  let value: { at: number; items: T } | null = null;
  let pending: Promise<{ at: number; items: T } | null> | null = null;
  let retryAt = 0;
  return () => {
    if ((value && Date.now() - value.at < ttl) || Date.now() < retryAt)
      return Promise.resolve(value);
    if (pending) return pending;
    pending = (async () => {
      try {
        value = { at: Date.now(), items: await Promise.resolve().then(load) };
      } catch {
        retryAt = Date.now() + retryDelay;
      } finally {
        pending = null;
      }
      return value;
    })();
    return pending;
  };
}
