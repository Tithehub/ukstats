/** Release shared resources once per cleanup, even when several scene objects own a reference. */
export function createDisposer() {
  const disposed = new Set<{ dispose: () => void }>();
  return (resource: { dispose: () => void } | null | undefined) => {
    if (!resource || disposed.has(resource)) return;
    disposed.add(resource);
    resource.dispose();
  };
}
