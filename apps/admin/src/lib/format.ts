/** Formats an amount as whole Philippine pesos, e.g. ₱12,500. */
export function peso(amount: number): string {
  return `₱${Math.round(amount).toLocaleString()}`;
}
