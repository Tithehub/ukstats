/** Only explicitly settled Checkout Sessions can unlock a report. */
export function isSettledReportPayment(status: unknown): boolean {
  return status === "paid" || status === "no_payment_required";
}
