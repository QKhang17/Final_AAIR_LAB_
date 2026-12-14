import { normalizeBbox } from './source-geometry.mjs';

const digits = value => String(value || '').replace(/\D/g, '');
const words = value => String(value || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/gi, 'd').toLocaleLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();

export function findOcrBbox(tsv, query, imageSize) {
  if (!tsv || !imageSize?.width || !imageSize?.height) return null;
  const targetDigits = digits(query);
  const targetWords = words(query);
  if (targetDigits.length < 5 && targetWords.length < 4) return null;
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
  for (const line of lines.values()) {
    for (let start = 0; start < line.length; start++) {
      for (let end = start; end < Math.min(line.length, start + 12); end++) {
        const slice = line.slice(start, end + 1);
        const text = slice.map(item => item.text).join(' ');
        const compactDigits = digits(text);
        const numericMatch = targetDigits.length >= 5 && compactDigits === targetDigits;
        const textMatch = targetDigits.length < 5 && words(text) === targetWords;
        if (!numericMatch && !textMatch) continue;
        const bounds = { left: Math.min(...slice.map(item => item.left)), top: Math.min(...slice.map(item => item.top)), right: Math.max(...slice.map(item => item.right)), bottom: Math.max(...slice.map(item => item.bottom)) };
        candidates.push({ bounds, length: slice.length });
      }
    }
  }
  candidates.sort((a, b) => a.length - b.length || a.bounds.top - b.bounds.top);
  const match = candidates[0]?.bounds;
  if (!match) return null;
  return normalizeBbox({ x: match.left / imageSize.width, y: match.top / imageSize.height, w: (match.right - match.left) / imageSize.width, h: (match.bottom - match.top) / imageSize.height }, imageSize);
}
