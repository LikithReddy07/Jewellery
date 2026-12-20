// Rupee amounts (design 6.5). All amounts are whole rupees. Indian grouping is written out rather
// than taken from Intl, so the build, the browser and every WebView print the same text. Pure.

/** Indian digit grouping without the symbol: 1898 → "1,898", 1752750 → "17,52,750". Copy strings carry their own ₹. */
export function groupINR(amount: number): string {
  const sign = amount < 0 ? "-" : "";
  const digits = String(Math.round(Math.abs(amount)));
  if (digits.length <= 3) return sign + digits;
  const head = digits.slice(0, -3);
  const pairs = head.length % 2 === 1 ? [head.slice(0, 1)] : [];
  for (let i = head.length % 2; i < head.length; i += 2) pairs.push(head.slice(i, i + 2));
  return `${sign}${pairs.join(",")},${digits.slice(-3)}`;
}

/** With the symbol: 1898 → "₹1,898", 100000 → "₹1,00,000". */
export function formatINR(amount: number): string {
  return `₹${groupINR(amount)}`;
}
