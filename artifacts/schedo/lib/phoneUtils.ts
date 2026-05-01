/**
 * Normalize a phone number to E.164 digits without the + prefix.
 * Used for wa.me deep links and WaAutoSender native module.
 *
 * Examples:
 *   +201000620843  →  201000620843
 *   00201000620843 →  201000620843
 *   01000620843    →  201000620843  (Egyptian local)
 *   1234567890     →  1234567890    (already international-ish)
 */
export function normalizePhone(raw: string): string {
  const digits = raw.replace(/[^\d+]/g, "");
  if (digits.startsWith("+")) return digits.slice(1);
  if (digits.startsWith("00")) return digits.slice(2);
  // Egyptian local: 01XXXXXXXXX (11 digits)
  if (/^01\d{9}$/.test(digits)) return `20${digits.slice(1)}`;
  return digits;
}
