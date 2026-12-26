const plain = value => String(value ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/gi, 'd').toLowerCase();
export const unitFactors = { VND: 1n, THOUSAND: 1000n, MILLION: 1000000n, BILLION: 1000000000n };

// "Đơn vị báo cáo: Công ty …" names the company: only accept a unit directly
// after the heading, and never read "ty" in "công ty" as billion.
export function detectFinancialUnit(text) {
  const value = plain(text);
  const heading = /(?:\b(?:don vi|dvt)(?: tinh| tien te)?|\bunits?(?: of measure(?:ment)?)?|\bcurrency)\s*[:：-]?\s*\(?\s*(?:(?:vnd|in)\s+)?(1[.,]000[.,]000[.,]000|1[.,]000[.,]000|1[.,]000|ty|ti|billions?|trieu|millions?|nghin|ngan|thousands?|dong|vnd|vn dong|viet nam dong)\b/g;
  for (const [, unit] of value.matchAll(heading)) {
    if (/^(?:1[.,]000[.,]000[.,]000|ty|ti|billion)/.test(unit)) return 'BILLION';
    if (/^(?:1[.,]000[.,]000|trieu|million)/.test(unit)) return 'MILLION';
    if (/^(?:1[.,]000|nghin|ngan|thousand)/.test(unit)) return 'THOUSAND';
    return 'VND';
  }
  return null;
}

// Keep decimal values exact, including amounts beyond Number.MAX_SAFE_INTEGER.
export function financialNumber(text, unit = 'VND') {
  if (!unitFactors[unit]) return null;
  const raw = String(text ?? '').trim().replace(/−|–/g, '-').replace(/^(?:VND|₫|đ)\s*|\s*(?:VND|₫|đồng|đ)$/giu, '').trim()
    // Spaces may group thousands. Two groups alone could be two columns.
    .replace(/^\(?\s*[+-]?\d{1,3}(?:\s\d{3}){2,}\s*\)?$/, amount => amount.replace(/(\d)\s(?=\d)/g, '$1.'));
  // Never interpret digits inside company names or OCR noise as financial values.
  if (!/^\(?\s*[+-]?\d+(?:[.,]\d+)*\s*\)?$/.test(raw) || raw.startsWith('(') !== raw.endsWith(')')) return null;
  const matches = [...raw.matchAll(/\(?\s*[+-]?\d+(?:[.,]\d+)*\s*\)?/g)];
  if (matches.length !== 1) return null;
  let token = matches[0][0].trim();
  const negative = token.includes('-') || (token.startsWith('(') && token.endsWith(')'));
  token = token.replace(/[()+-]/g, '');
  // "10.094.582.49" lost a digit. It is not a fraction.
  if (/([.,])\d{3}\1\d{1,2}$/.test(token)) return null;
  const parts = token.split(/[.,]/);
  let fraction = '';
  if (parts.length > 1 && !(parts.slice(1).every(part => part.length === 3))) {
    if (parts.at(-1).length > 2 || parts.slice(1, -1).some(part => part.length !== 3)) return null;
    fraction = parts.pop();
  }
  const digits = parts.join('') + fraction;
  if (!digits || digits.length > 40) return null;
  return { numerator: BigInt(digits) * unitFactors[unit] * (negative ? -1n : 1n), denominator: 10n ** BigInt(fraction.length) };
}

/** The amount as it should be stored: whole VND with a minus sign and no separators. */
export function amountInVnd(text, unit = 'VND') {
  const amount = financialNumber(text, unit);
  return amount && amount.numerator % amount.denominator === 0n ? String(amount.numerator / amount.denominator) : text;
}

/** An amount that OCR broke, such as "10.094.582.49,{". It has no value, but its row can still be found. */
export function malformedAmount(text) {
  const raw = String(text ?? '').replace(/\s/g, ''), digits = raw.replace(/\D/g, '').length;
  return !financialNumber(raw) && /\d[.,]\d{3}(?!\d)/.test(raw) && digits >= 5 && digits >= raw.length * .6 && !/[\p{L}/]{2}/u.test(raw);
}

export function compareFinancialValues(definition, source, sourceUnit = 'VND') {
  const a = financialNumber(definition), b = financialNumber(source, sourceUnit);
  if (!a || !b) return 'unknown';
  return a.numerator * b.denominator === b.numerator * a.denominator ? 'match' : 'different';
}

export function rotateBox(box, degrees) {
  if (!box) return null;
  const {x,y,w,h}=box;
  switch (((degrees%360)+360)%360) {
    case 90: return {...box,x:1-y-h,y:x,w:h,h:w};
    case 180: return {...box,x:1-x-w,y:1-y-h,w,h};
    case 270: return {...box,x:y,y:1-x-w,w:h,h:w};
    default: return {...box};
  }
}
