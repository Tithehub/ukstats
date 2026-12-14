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
