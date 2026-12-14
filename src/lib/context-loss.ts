/** Listen once for context loss, and detach when the renderer is retired. */
export function listenForContextLoss(canvas: EventTarget, recover: () => void) {
  const onLost = (event: Event) => {
    event.preventDefault();
    recover();
  };
  canvas.addEventListener("webglcontextlost", onLost, { once: true });
  return () => canvas.removeEventListener("webglcontextlost", onLost);
}
