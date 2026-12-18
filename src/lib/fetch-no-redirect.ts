/** Reject redirects without the unsupported edge redirect:"error" option. */
export async function fetchNoRedirect(
  input: RequestInfo | URL,
  init?: RequestInit,
): Promise<Response> {
  const response = await fetch(input, {
    ...init,
    redirect: "manual",
    signal: init?.signal ?? AbortSignal.timeout(20_000),
  });
  if (response.status >= 300 && response.status < 400) {
    await response.body?.cancel();
    throw new Error("The service redirected the request; check the configured address.");
  }
  return response;
}
