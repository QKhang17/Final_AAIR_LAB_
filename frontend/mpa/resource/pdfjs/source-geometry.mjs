export function normalizeBbox(input, pageSize) {
  let box = input;
  if (typeof box === 'string') { try { box = JSON.parse(box); } catch { return null; } }
  if (box && typeof box === 'object' && typeof box.value === 'string' && box.x == null && box.left == null) {
    try { box = JSON.parse(box.value); } catch { return null; }
  }
  if (!box || typeof box !== 'object' || Array.isArray(box)) return null;
  let x = Number(box.x ?? box.left), y = Number(box.y ?? box.top);
  let w = Number(box.w ?? box.width), h = Number(box.h ?? box.height);
  if (![x, y, w, h].every(Number.isFinite) || w <= 0 || h <= 0) return null;
  const unit = box.unit || ([x, y, w, h].every(value => value >= 0 && value <= 1) ? 'normalized' : 'points');
  if (unit === 'percent') { x /= 100; y /= 100; w /= 100; h /= 100; }
  else if (['points', 'pixel', 'pixels'].includes(unit)) {
    const width = Number(box.pageWidth || pageSize.width), height = Number(box.pageHeight || pageSize.height);
    if (!(width > 0 && height > 0)) return null;
    x /= width; y /= height; w /= width; h /= height;
  } else if (unit !== 'normalized') return null;
  if (box.origin === 'bottom-left' || box.origin === 'pdf') y = 1 - y - h;
  if (x < 0 || y < 0 || x >= 1 || y >= 1 || x + w > 1.01 || y + h > 1.01) return null;
  return { x, y, w: Math.min(w, 1 - x), h: Math.min(h, 1 - y) };
}

const comparable = value => String(value || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/gi, 'd').replace(/\s+/g, ' ').trim().toLocaleLowerCase();

export function findTextBbox(items, query, viewport, transform) {
  const phrase = comparable(query).slice(0, 90);
  if (phrase.length < 3 || !Array.isArray(items)) return null;
  const words = items.map(item => comparable(item.str));
  const joined = words.join(' ');
  const start = joined.indexOf(phrase);
  if (start < 0) return null;
  const end = start + phrase.length;
  let cursor = 0, bounds = null;
  for (let index = 0; index < items.length; index++) {
    const itemStart = cursor, itemEnd = cursor + words[index].length;
    cursor = itemEnd + 1;
    if (itemEnd <= start || itemStart >= end) continue;
    const item = items[index];
    if (!Array.isArray(item.transform)) continue;
    const point = transform(viewport.transform, item.transform);
    const height = Math.max(1, Number(item.height) || Math.hypot(point[2], point[3]));
    const width = Math.max(1, Number(item.width) || 1);
    const rect = { x: point[4] / viewport.width, y: (point[5] - height) / viewport.height, right: (point[4] + width) / viewport.width, bottom: point[5] / viewport.height };
    bounds = bounds ? { x: Math.min(bounds.x, rect.x), y: Math.min(bounds.y, rect.y), right: Math.max(bounds.right, rect.right), bottom: Math.max(bounds.bottom, rect.bottom) } : rect;
  }
  if (!bounds) return null;
  return normalizeBbox({ x: Math.max(0, bounds.x - .005), y: Math.max(0, bounds.y - .005), w: Math.min(1, bounds.right + .005) - Math.max(0, bounds.x - .005), h: Math.min(1, bounds.bottom + .005) - Math.max(0, bounds.y - .005) }, { width: 1, height: 1 });
}
