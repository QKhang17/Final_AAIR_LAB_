// Finds which table cell a financial value came from. Text-layer words and OCR
// words use the same path: rows, whole amounts, row labels, period columns.
import { compareFinancialValues, detectFinancialUnit, financialNumber, malformedAmount, unitFactors } from './source-evidence.mjs';
import { nearEqualToken } from './source-ocr.mjs';
import { groupRows, repairOcrAmount } from './source-text.mjs';

const plain = value => String(value ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/gi, 'd').toLowerCase();
const labelWords = value => [...new Set(plain(value).replace(/\([^)]*[=+][^)]*\)/g, ' ').replace(/[^a-z0-9]+/g, ' ').split(' ').filter(word => /[a-z]/.test(word) && word.length > 1))];
const right = item => item.x + item.w, bottom = item => item.y + item.h, center = item => item.x + item.w / 2;
const union = items => {
  const x = Math.min(...items.map(i => i.x)), y = Math.min(...items.map(i => i.y));
  return { x, y, w: Math.max(...items.map(right)) - x, h: Math.max(...items.map(bottom)) - y };
};
// Relative glyph widths place a number inside a longer PDF text run.
const glyph = character => /[.,:;'|!()il\s-]/.test(character) ? .3 : /[\p{Lu}mw]/u.test(character) ? .72 : .5;

export function textWords(items, viewport, transform) {
  const words = [];
  for (const item of items || []) {
    if (!item?.str?.trim() || !Array.isArray(item.transform)) continue;
    const p = transform(viewport.transform, item.transform), base = Math.hypot(p[0], p[1]) || 1, up = Math.hypot(p[2], p[3]) || 1;
    const width = Number(item.width) || 1, height = Number(item.height) || up;
    const advance = [0]; for (const character of item.str) advance.push(advance.at(-1) + glyph(character) * character.length);
    const positions = []; let unitIndex = 0;
    [...item.str].forEach((character, index) => { for (let k = 0; k < character.length; k++) positions[unitIndex++] = advance[index]; });
    positions[unitIndex] = advance.at(-1);
    for (const match of item.str.matchAll(/\S+/gu)) {
      const corners = [positions[match.index], positions[match.index + match[0].length]].flatMap(offset => [-.15, .8].map(rise => {
        const along = offset / advance.at(-1) * width;
        return [p[4] + p[0] / base * along + p[2] / up * height * rise, p[5] + p[1] / base * along + p[3] / up * height * rise];
      }));
      const xs = corners.map(c => c[0]), ys = corners.map(c => c[1]), x = Math.min(...xs), y = Math.min(...ys);
      words.push({ text: match[0], x, y, w: Math.max(...xs) - x, h: Math.max(...ys) - y });
    }
  }
  return words;
}

export function ocrWords(tsv) {
  return String(tsv || '').split(/\r?\n/).slice(1).flatMap(row => {
    const c = row.split('\t'), text = c.slice(11).join(' ').trim(), [x, y, w, h] = c.slice(6, 10).map(Number);
    return c[0] === '5' && /[\p{L}\p{N}()]/u.test(text) && w > 0 && h > 0
      ? [{ text: repairOcrAmount(text.replace(/^[|\[\]_]+|[|\[\]_]+$/g, '')), x, y, w, h }] : [];
  });
}

const numeric = /^[(\-−–+]*[\d.,]+\)?$|^[()]$/;
const grouped = /^[(\-−–+]*\d{1,3}(?:[., ]\d{3})+(?:[.,]\d{1,2})?\)?$/;
const amountShape = /^[(\-−–+]*\d+(?:[., ]\d+)*\)?$/;

// PDF writers and OCR can split one amount into several pieces.
function joinAmounts(words) {
  const joined = [];
  for (const word of words) {
    const last = joined.at(-1), gap = last ? word.x - right(last) : Infinity, height = Math.max(word.h, last?.h || 0);
    if (last && numeric.test(word.text) && numeric.test(last.text.replace(/ /g, ''))) {
      const touching = gap < height * .22 && !last.text.endsWith(')');
      const brokenGroup = gap < height * .9 && (/[.,]$/.test(last.text) && /^\d/.test(word.text) || /\d$/.test(last.text) && /^[.,]\d{3}/.test(word.text));
      const bracket = gap < height * .9 && (last.text === '(' || word.text === ')');
      const spaced = gap < height * .36 && /^[(\-−–+]*\d{1,3}(?: \d{3})*$/.test(last.text) && /^\d{3}\)?$/.test(word.text);
      if (touching || brokenGroup || bracket || spaced) {
        joined[joined.length - 1] = { ...union([last, word]), text: last.text + (spaced && !touching ? ' ' : '') + word.text };
        continue;
      }
    }
    joined.push({ ...word });
  }
  return joined;
}

function headerCells(row) {
  const cells = [];
  row.words.forEach((word, index) => {
    const text = plain(word.text), next = row.words[index + 1];
    const date = text.match(/^(\d{1,2})[/.-](\d{1,2})[/.-]((?:19|20)\d\d)\D*$/), year = text.match(/^\D?((?:19|20)\d\d)\D?$/);
    if (date) {
      const [, day, month, y] = date.map(Number);
      cells.push({ ...word, order: day === 1 && month === 1 ? y - 1 : y - 1 + month / 12 });
    } else if (year) cells.push({ ...word, order: Number(year[1]) });
    else if (next && next.x - right(word) < word.h * 1.5) {
      const pair = `${text} ${plain(next.text)}`.replace(/[^a-z ]/g, '');
      if (/^(nam nay|ky nay|quy nay|so cuoi|cuoi (nam|ky|quy)|(this|current) (year|period|quarter)|(closing|ending) balance)$/.test(pair)) cells.push({ ...union([word, next]), order: 1 });
      if (/^(nam truoc|ky truoc|so dau|dau (nam|ky|quy)|(prior|previous|last) (year|period|quarter)|(opening|beginning) balance)$/.test(pair)) cells.push({ ...union([word, next]), order: 0 });
    }
  });
  // "from 01/01/2024 to 31/12/2024" is a title, not two columns.
  if (new Set(cells.map(cell => cell.order)).size < 2 || row.words.some(word => /^(den|to|from|tu|ngay)$/.test(plain(word.text)))) return [];
  const latest = Math.max(...cells.map(cell => cell.order));
  return cells.map(cell => ({ ...cell, period: cell.order === latest ? 'current' : 'prior' }));
}

/** Words are in pixels of a page of the given size. */
export function readAmountTable(words, size) {
  const rows = groupRows(words);
  const headers = [];
  for (const row of rows) {
    row.words = joinAmounts(row.words.sort((a, b) => a.x - b.x));
    row.amounts = row.words.flatMap(word => {
      const text = word.text.replace(/(?:VND|₫|đ|\*)+$/i, '').replace(/ /g, '.');
      if (!amountShape.test(text) || !financialNumber(text)) return [];
      // Codes, notes and years are not amounts, but may still equal the value.
      const real = grouped.test(text) || (/^\D?\d{5,}\D?$/.test(text));
      return [{ text, box: word, real, row, period: null }];
    });
    const first = row.amounts.find(amount => amount.real);
    row.label = row.words.filter(word => /\p{L}/u.test(word.text) && (!first || word.x < first.box.x)).map(word => word.text).join(' ');
    row.text = row.words.map(word => word.text).join(' ');
    const cells = first ? [] : headerCells(row);
    if (cells.length) headers.push(cells);
    for (const amount of row.amounts) {
      for (const header of [...headers].reverse()) {
        const cell = [...header].sort((a, b) => Math.abs(center(a) - center(amount.box)) - Math.abs(center(b) - center(amount.box)))[0];
        if (Math.abs(center(cell) - center(amount.box)) > size.width * .1) continue;
        amount.period = cell.period; break;
      }
    }
  }
  return { rows, amounts: rows.flatMap(row => row.amounts), size, unit: rows.map(row => detectFinancialUnit(row.text)).find(Boolean) || null };
}

function similarity(label, rowText) {
  const wanted = labelWords(label), found = labelWords(rowText);
  if (!wanted.length || !found.length) return 0;
  const recall = wanted.filter(word => found.some(other => nearEqualToken(word, other))).length / wanted.length;
  const precision = found.filter(word => wanted.some(other => nearEqualToken(word, other))).length / found.length;
  // "Lợi nhuận gộp" names the row "Lợi nhuận gộp về bán hàng và cung cấp dịch vụ".
  const opens = wanted.length > 2 && wanted.every((word, index) => found[index] && nearEqualToken(word, found[index]));
  return Math.max(recall * .7 + precision * .3, opens ? .82 : 0);
}
function rowScore(table, index, labels) {
  const row = table.rows[index], near = offset => {
    const other = table.rows[index + offset];
    return other && !other.amounts.some(a => a.real) && Math.abs(other.middle - row.middle) < row.height * 2.6 ? other.label : '';
  };
  return Math.max(0, ...labels.flatMap(label => [similarity(label, row.label),
    ...(near(-1) ? [similarity(label, `${near(-1)} ${row.label}`) - .02] : []), ...(near(1) ? [similarity(label, `${row.label} ${near(1)}`) - .02] : [])]));
}

const digitsOf = text => String(text).replace(/\D/g, '').replace(/^0+/, '');
function editDistance(a, b) {
  let previous = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const current = [i];
    for (let j = 1; j <= b.length; j++) current[j] = Math.min(previous[j] + 1, current[j - 1] + 1, previous[j - 1] + (a[i - 1] !== b[j - 1]));
    previous = current;
  }
  return previous[b.length];
}
const negate = value => /^\s*[(\-−–]/.test(value) ? value.replace(/[()\-−–]/g, '') : `-${value}`;

/**
 * status: match | prior (value is in the previous period's column) | unit (not
 * scaled to VND) | sign | digits (nearly equal) | differs | ambiguous | missing
 */
export function findAmount(table, { value, labels = [], unit = null } = {}) {
  if (!financialNumber(value) && !malformedAmount(value)) return { status: 'missing', matches: [] };
  const names = labels.filter(label => labelWords(label).length), declared = unit || table.unit;
  const scores = new Map(table.rows.map((row, index) => [row, rowScore(table, index, names)]));
  const isYear = /^\s*(?:19|20)\d\d\s*$/.test(value);
  const units = declared ? [declared, ...Object.keys(unitFactors).filter(u => u !== declared)] : Object.keys(unitFactors);
  const matches = [];
  for (const amount of table.amounts) {
    const label = scores.get(amount.row);
    for (const [index, candidate] of units.entries()) {
      // Without a stated unit, or against it, only a matching row label is evidence.
      if (index && (isYear || label < .6 || !amount.real)) break;
      const same = compareFinancialValues(value, amount.text, candidate) === 'match';
      if (!same && compareFinancialValues(negate(value), amount.text, candidate) !== 'match') continue;
      const wrongUnit = Boolean(declared && index), wrongSign = !same;
      matches.push({ amount, label, unit: candidate, wrongUnit, wrongSign,
        score: label + (amount.period === 'current' ? .15 : amount.period === 'prior' ? -.15 : 0) - (index ? .1 : 0) - (wrongSign ? .05 : 0) });
      break;
    }
  }
  matches.sort((a, b) => b.score - a.score || a.amount.box.y - b.amount.box.y || a.amount.box.x - b.amount.box.x);
  const describe = (amount, candidate, label) => ({ text: amount.text, bbox: normalized(amount.box, table.size), unit: candidate, period: amount.period, context: amount.row.text, score: label });
  const listed = matches.map(match => describe(match.amount, match.unit, match.label));
  const labelled = isYear ? null : table.rows.filter(row => row.amounts.some(a => a.real)).map(row => ({ row, score: scores.get(row) })).sort((a, b) => b.score - a.score)[0];
  const currentOf = row => { const real = row.amounts.filter(a => a.real); return real.find(a => a.period === 'current') || real.find(a => !a.period) || null; };
  const target = labelled?.score >= .8 ? currentOf(labelled.row) : null;
  // The value can also stand in another row, such as the opening balance above the
  // closing balance. The row that the label names decides.
  const own = matches.find(match => match.amount.row === labelled?.row);
  const clearRow = target && matches.length && !own && labelled.score >= .9 && matches[0].label < labelled.score - .05;
  const best = target && own && labelled.score >= .9 && matches[0].label < labelled.score - .05 ? own : matches[0];
  if (best && !clearRow) {
    const chosen = describe(best.amount, best.unit, best.label), result = { ...chosen, matches: listed };
    if (best.amount.period === 'prior') {
      const current = currentOf(best.amount.row);
      if (current && current.period === 'current' && compareFinancialValues(best.amount.text, current.text) !== 'match')
        return { ...result, status: 'prior', expected: describe(current, best.unit, best.label) };
    }
    if (best.wrongUnit) return { ...result, status: 'unit', expected: { ...chosen, unit: declared } };
    if (best.wrongSign) return { ...result, status: 'sign' };
    const rival = matches.find(match => match.amount.row !== best.amount.row);
    return { ...result, status: !isYear && best.label < .5 && rival && best.score - rival.score < .05 ? 'ambiguous' : 'match' };
  }
  if (!target) return { status: 'missing', matches: listed };
  const expected = describe(target, declared || 'VND', labelled.score), a = digitsOf(value);
  const close = text => {
    const b = digitsOf(text) + '0'.repeat(String(unitFactors[declared || 'VND']).length - 1);
    return a.replace(/0+$/, '') === b.replace(/0+$/, '') || Math.min(a.length, b.length) >= 5 && editDistance(a, b) <= 2;
  };
  if (close(target.text)) return { ...expected, status: 'digits', expected, matches: listed };
  // A misread copy of the previous period, next to the cell that was wanted.
  const prior = target.period === 'current' && labelled.row.amounts.find(a => a.real && a.period === 'prior' && close(a.text));
  if (prior) return { ...describe(prior, declared || 'VND', labelled.score), status: 'prior', expected, matches: listed };
  return { ...expected, status: 'differs', expected, matches: listed };
}
/** The one amount inside a normalized region, with the current-period cell of its row when it is a prior one. */
export function amountInRegion(table, region, toPage = box => box) {
  const place = amount => ({ text: amount.text, period: amount.period, unit: table.unit || 'VND', context: amount.row.text, bbox: toPage(normalized(amount.box, table.size)) });
  const inside = table.amounts.filter(amount => amount.real).map(amount => ({ amount, ...place(amount) })).filter(({ bbox }) => {
    if (!bbox) return false;
    const x = bbox.x + bbox.w / 2, y = bbox.y + bbox.h / 2;
    return x > region.x && x < region.x + region.w && y > region.y && y < region.y + region.h;
  });
  if (inside.length !== 1) return null;
  const { amount, ...found } = inside[0];
  const current = amount.period === 'prior' && amount.row.amounts.find(other => other.real && other.period === 'current');
  return current ? { ...found, expected: place(current) } : found;
}
function normalized(box, size) {
  const pad = box.h * .12, x = Math.max(0, box.x - pad), y = Math.max(0, box.y - pad);
  return { x: x / size.width, y: y / size.height, w: (Math.min(size.width, right(box) + pad) - x) / size.width, h: (Math.min(size.height, bottom(box) + pad) - y) / size.height, unit: 'normalized', origin: 'top-left' };
}

const totals = [
  ['gross_profit', ['revenue'], ['cost_of_goods_sold']], ['total_assets', ['current_assets', 'non_current_assets'], []],
  ['total_assets', ['total_liabilities', 'equity'], []], ['total_liabilities', ['current_liabilities', 'long_term_liabilities'], []],
  ['net_cash_flow', ['cfo', 'cfi', 'cff'], []],
];
/** Accounting identities that the values break, as lists of indicator keys. */
export function brokenTotals(values) {
  const amount = key => { const parsed = financialNumber(values[key]); return parsed && parsed.numerator / parsed.denominator; };
  const absolute = value => value < 0n ? -value : value;
  return totals.filter(([total, plus, minus]) => {
    const all = [total, ...plus, ...minus].map(amount);
    if (all.some(value => value === null)) return false;
    const sum = plus.reduce((result, key) => result + amount(key), 0n) - minus.reduce((result, key) => result + absolute(amount(key)), 0n);
    return absolute(sum - amount(total)) > absolute(amount(total)) / 100000n + 10n;
  }).map(([total, plus, minus]) => [total, ...plus, ...minus]);
}
