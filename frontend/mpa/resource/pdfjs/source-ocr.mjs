import { normalizeBbox } from './source-geometry.mjs';

const digits = value => String(value || '').replace(/\D/g, '');
const words = value => String(value || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/gi, 'd').toLocaleLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();

export function nearEqualToken(a, b) {
  if (a === b) return true;
  if (a.length < 4 || b.length < 4 || Math.abs(a.length - b.length) > 1) return false;
  let i = 0, j = 0, diffs = 0;
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) { i++; j++; continue; }
    if (++diffs > 1) return false;
    if (a.length > b.length) i++;
    else if (b.length > a.length) j++;
    else { i++; j++; }
  }
  return diffs + (a.length - i) + (b.length - j) <= 1;
}

function numericVariants(rawDigits) {
  const variants = [];
  if (rawDigits.length >= 5) variants.push({ value: rawDigits, rank: 0 });
  if (rawDigits.endsWith('000000') && rawDigits.length >= 10) variants.push({ value: rawDigits.slice(0, -6), rank: 1 });
  if (rawDigits.endsWith('000') && rawDigits.length >= 7) variants.push({ value: rawDigits.slice(0, -3), rank: 1 });
  return variants;
}

export function findOcrBbox(tsv, query, imageSize) {
  if (!tsv || !imageSize?.width || !imageSize?.height) return null;
  const targetDigits = digits(query);
  const targetWords = words(query);
  if (targetDigits.length < 5 && targetWords.length < 4) return null;
  const digitTargets = numericVariants(targetDigits);
  const targetTokens = targetWords ? targetWords.split(' ').filter(Boolean) : [];
  const lines = new Map();
  for (const row of String(tsv).split(/\r?\n/).slice(1)) {
    const cells = row.split('\t');
    if (cells.length < 12 || cells[0] !== '5' || !cells.slice(11).join('\t').trim()) continue;
    const [left, top, width, height, confidence] = [6, 7, 8, 9, 10].map(index => Number(cells[index]));
    if (![left, top, width, height, confidence].every(Number.isFinite) || width <= 0 || height <= 0 || confidence < 0) continue;
    const key = cells.slice(1, 5).join(':');
    if (!lines.has(key)) lines.set(key, []);
    lines.get(key).push({ text: cells.slice(11).join('\t').trim(), left, top, right: left + width, bottom: top + height });
  }
  const candidates = [];
  const spanLimit = Math.min(20, Math.max(12, targetTokens.length + 4));
  for (const line of lines.values()) {
    for (let start = 0; start < line.length; start++) {
      for (let end = start; end < Math.min(line.length, start + spanLimit); end++) {
        const slice = line.slice(start, end + 1);
        const text = slice.map(item => item.text).join(' ');
        let rank = -1;
        if (digitTargets.length) {
          const compactDigits = digits(text);
          const hit = digitTargets.find(variant => compactDigits === variant.value);
          if (hit) rank = hit.rank;
        } else {
          const normalized = words(text);
          if (normalized === targetWords) {
            rank = 0;
          } else if (targetTokens.length >= 2) {
            const sliceTokens = normalized ? normalized.split(' ').filter(Boolean) : [];
            if (sliceTokens.length >= Math.max(2, Math.floor(targetTokens.length * 0.6))
                && sliceTokens.length <= targetTokens.length + 3) {
              let matched = 0;
              let cursor = 0;
              for (const token of sliceTokens) {
                for (let index = cursor; index < targetTokens.length; index++) {
                  if (nearEqualToken(token, targetTokens[index])) {
                    matched++;
                    cursor = index + 1;
                    break;
                  }
                }
              }
              const recall = matched / targetTokens.length;
              const precision = matched / sliceTokens.length;
              if (matched >= 2 && recall >= 0.7 && precision >= 0.7) {
                rank = 2 - recall - precision * 0.1;
              }
            }
          }
        }
        if (rank < 0) continue;
        const bounds = { left: Math.min(...slice.map(item => item.left)), top: Math.min(...slice.map(item => item.top)), right: Math.max(...slice.map(item => item.right)), bottom: Math.max(...slice.map(item => item.bottom)) };
        candidates.push({ bounds, rank, length: slice.length });
      }
    }
  }
  candidates.sort((a, b) => a.rank - b.rank || a.length - b.length || a.bounds.top - b.bounds.top);
  const match = candidates[0]?.bounds;
  if (!match) return null;
  return normalizeBbox({ x: match.left / imageSize.width, y: match.top / imageSize.height, w: (match.right - match.left) / imageSize.width, h: (match.bottom - match.top) / imageSize.height }, imageSize);
}
