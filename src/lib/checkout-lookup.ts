/** Never treat a failed payment eligibility lookup as an empty successful result. */
export function checkedCheckoutValue<T>(result: { data: T; error: unknown }): T {
  if (result.error) throw new Error("Unable to verify checkout eligibility. Please try again.");
  return result.data;
}

export function checkedCheckoutCount(result: { count: number | null; error: unknown }): number {
  if (result.error || result.count === null)
    throw new Error("Unable to verify checkout eligibility. Please try again.");
  return result.count;
}
