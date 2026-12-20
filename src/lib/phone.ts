/**
 * Mobile numbers are 10-digit Indian mobiles (starting 6–9), stored with the
 * country code: +919876543210. The field shows a fixed "+91" and takes exactly
 * 10 digits; a pasted "+91 98765 43210" or "098765 43210" is reduced to the 10.
 */
export type MobileResult = { ok: true; value: string | null } | { ok: false };

const INDIAN = /^[6-9]\d{9}$/;

/** Strips a +91 / 91 / 0 prefix from 11–12 digit input, leaving the 10-digit number. */
function nationalDigits(digits: string) {
  if (digits.length === 12 && digits.startsWith("91")) return digits.slice(2);
  if (digits.length === 11 && digits.startsWith("0")) return digits.slice(1);
  return digits;
}

export function normalizeMobile(raw: unknown): MobileResult {
  const text = typeof raw === "string" ? raw.trim() : "";
  if (!text) return { ok: true, value: null };
  if (/[^\d\s+().-]/.test(text)) return { ok: false };
  const digits = nationalDigits(text.replace(/\D/g, ""));
  return INDIAN.test(digits) ? { ok: true, value: `+91${digits}` } : { ok: false };
}

/**
 * What the field keeps while someone types or pastes: digits only, at most 10.
 * Pasted text like "Call me: +91 98765-43210 (after 6pm)" keeps just that number.
 */
export function sanitizeMobileInput(raw: string) {
  if (/[^\d\s()+.-]/.test(raw)) {
    const run = /\+?\d[\d\s().-]{5,18}\d/.exec(raw);
    if (run) raw = run[0];
  }
  return nationalDigits(raw.replace(/\D/g, "")).slice(0, 10);
}

/** The 10 digits to show in the field for a stored "+919876543210". */
export function mobileFieldValue(mobile: string | null | undefined) {
  return mobile ? sanitizeMobileInput(mobile) : "";
}

/** Why a typed number is not valid yet, or "" when it is fine (or empty). */
export function mobileProblem(digits: string) {
  if (!digits) return "";
  if (digits.length < 10) return `Enter all 10 digits (${digits.length} so far).`;
  if (!INDIAN.test(digits)) return "A mobile number starts with 6, 7, 8 or 9.";
  return "";
}

/** "+919876543210" → "+91 98765 43210". */
export function formatMobile(mobile: string) {
  const m = /^\+91(\d{5})(\d{5})$/.exec(mobile);
  return m ? `+91 ${m[1]} ${m[2]}` : mobile;
}

/** True when the typed search holds 3+ digits that appear in the number. */
export function mobileMatches(mobile: string | null | undefined, query: string) {
  if (!mobile) return false;
  const digits = query.replace(/\D/g, "").replace(/^0+/, "");
  return digits.length >= 3 && mobile.replace(/\D/g, "").includes(digits);
}
