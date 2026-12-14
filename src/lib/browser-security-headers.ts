/** Apply a conservative baseline to browser documents, including SSR errors. */
export function withBrowserSecurityHeaders(response: Response): Response {
  const mediaType = response.headers.get("content-type")?.split(";")[0]?.trim().toLowerCase();
  if (mediaType !== "text/html" || response.status < 200 || response.status > 599) return response;

  const headers = new Headers(response.headers);
  if (!headers.has("x-content-type-options")) headers.set("x-content-type-options", "nosniff");
  if (!headers.has("referrer-policy"))
    headers.set("referrer-policy", "strict-origin-when-cross-origin");

  // Response headers can be immutable on the edge; retain the streaming body,
  // status, cookies and existing policies. Do not block legitimate embeds.
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}
