/** A webhook must not acknowledge an unsuccessful database operation. */
export async function checkedWebhookQuery<T>(
  query: PromiseLike<{ data: T; error: unknown }>,
): Promise<T> {
  const result = await query;
  if (result.error) {
    throw new Error("Payment webhook database operation failed", { cause: result.error });
  }
  return result.data;
}

/** Cancellation may revoke only an existing subscription with matching ownership. */
export function reportCancellationIdentity(
  subscriptionId: string,
  customerId: string,
  userId: string,
  environment: "sandbox" | "live",
) {
  if (!subscriptionId || !customerId || !userId) {
    throw new Error("Report cancellation identity requires reconciliation");
  }
  return { subscriptionId, customerId, userId, environment };
}
