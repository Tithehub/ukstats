/** A retry key is scoped to the authenticated account, environment and checkout attempt. */
export function reportCheckoutKey(
  userId: string,
  environment: "live" | "sandbox",
  attemptId: string,
  product: "report" | "sponsor" | "rent" = "report",
) {
  if (!/^[a-zA-Z0-9_-]{1,128}$/.test(userId)) throw new Error("Invalid user ID");
  if (!/^[\da-f]{8}-[\da-f]{4}-4[\da-f]{3}-[89ab][\da-f]{3}-[\da-f]{12}$/i.test(attemptId)) {
    throw new Error("Invalid checkout attempt");
  }
  return `${product}-checkout:${environment}:${userId}:${attemptId.toLowerCase()}`;
}
