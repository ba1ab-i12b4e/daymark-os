/* ==========================================================================
   money.js: South African rand (ZAR) helpers, shared by Finance and the Dashboard.
   Amounts are stored as whole CENTS (integers) so adding them up never gives
   odd results like 0.30000000000000004. 12345 means R 123,45.
   ========================================================================== */

export const MAX_CENTS = 100_000_000_00;   // R 100 million: more than any sensible entry

const whole = new Intl.NumberFormat('en-ZA', { style: 'currency', currency: 'ZAR', minimumFractionDigits: 0, maximumFractionDigits: 0 });
const exact = new Intl.NumberFormat('en-ZA', { style: 'currency', currency: 'ZAR', minimumFractionDigits: 2, maximumFractionDigits: 2 });

/* Privacy: when on, formatZar shows "R ••••" instead of the amount. */
let masked = false;
export function setMasked(on) { masked = !!on; }
export function isMasked() { return masked; }
export const MASK_TEXT = 'R \u2022\u2022\u2022\u2022';

/* 123456 -> "R 1 234,56"; 120000 -> "R 1 200" (cents only when there are some).
   Hidden as "R ••••" while privacy mode is on. */
export function formatZar(cents) {
  return masked ? MASK_TEXT : formatZarReal(cents);
}

/* Always the real amount: for what you copy into an AI prompt or type into a box. */
export function formatZarReal(cents) {
  const n = Math.round(Number(cents) || 0);
  const text = (n % 100 === 0 ? whole : exact).format(n / 100);
  return text.replace(/\u00a0/g, ' ').replace('-', '\u2212');
}

/* What you typed -> whole cents, or null when it is not a usable amount.
   Accepts "1234", "1234.50", "1 234,50", "R1,234.50", "1.234,50". */
export function parseAmount(input) {
  if (typeof input === 'number') input = String(input);
  if (typeof input !== 'string') return null;
  let s = input.replace(/[\sR\u00a0]/gi, '');
  if (!s || /[^0-9.,]/.test(s)) return null;
  const lastDot = s.lastIndexOf('.');
  const lastComma = s.lastIndexOf(',');
  const sep = Math.max(lastDot, lastComma);
  let intPart = s, frac = '';
  if (sep !== -1) {
    const after = s.length - sep - 1;
    // one separator with exactly 3 digits after it and no other: a thousands mark ("1,234")
    const sameCount = (s.match(new RegExp(s[sep] === '.' ? '\\.' : ',', 'g')) || []).length;
    const other = s[sep] === '.' ? lastComma : lastDot;
    const isThousands = after === 3 && other === -1 && sameCount >= 1 && (sameCount > 1 || s.slice(0, sep).length > 0) && sameCount > 1;
    if (!isThousands && after <= 2 && sameCount === 1) { intPart = s.slice(0, sep); frac = s.slice(sep + 1); }
    else if (after === 3 && sameCount === 1 && other === -1) { intPart = s; }   // "1,234" is one thousand two hundred and thirty-four
    else if (after <= 2 && other !== -1) { intPart = s.slice(0, sep); frac = s.slice(sep + 1); }
    else return null;
  }
  intPart = intPart.replace(/[.,]/g, '');
  if (!/^\d+$/.test(intPart || '0') || (frac && !/^\d{1,2}$/.test(frac))) return null;
  const cents = Number(intPart || '0') * 100 + Number((frac + '00').slice(0, 2));
  return cents > 0 && cents <= MAX_CENTS ? cents : null;
}

/* For putting an amount back into an input: 12345 -> "123,45"; 12000 -> "120". */
export function amountToInput(cents) {
  const n = Math.round(cents);
  return n % 100 === 0 ? String(n / 100) : (n / 100).toFixed(2).replace('.', ',');
}
