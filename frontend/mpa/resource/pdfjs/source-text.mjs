// PDF text items can span multiple words and adjacent lines can intersect a selection.
// Select whole words by their centers in the rendered page coordinates.
export function selectedTextWords(items, viewport, box, transform) {
  const words = [];
  for (const item of items || []) {
    if (!item?.str || !Array.isArray(item.transform)) continue;
    const p = transform(viewport.transform, item.transform);
    const width = Number(item.width) || 1, height = Number(item.height) || 1;
    const base = Math.hypot(p[0],p[1]) || 1, up = Math.hypot(p[2],p[3]) || 1;
    for (const match of item.str.matchAll(/\S+/gu)) {
      const fraction = (match.index + match[0].length / 2) / item.str.length;
      const x = (p[4] + p[0]/base*width*fraction + p[2]/up*height/2) / viewport.width;
      const y = (p[5] + p[1]/base*width*fraction + p[3]/up*height/2) / viewport.height;
      if (x >= box.x && x <= box.x+box.w && y >= box.y && y <= box.y+box.h) words.push(match[0]);
    }
  }
  return words;
}

export function suspiciousWords(text) {
  const words = String(text || '').normalize('NFC').match(/\S+/gu) || [];
  const unaccented = words.filter(w => /^[a-zA-Z]{2,}$/u.test(w)).length;
  const vietnameseCue = words.some(w=>/^(cong|bao|tai|chinh|nuoc|giai|luong|thue|doanh|thu|tien|von)$/iu.test(w));
  const accentless = words.length >= 4 && unaccented >= 3 && vietnameseCue && !/[\u0300-\u036f]/u.test(String(text).normalize('NFD'));
  // OCR can report high confidence while dropping accents in otherwise accented text.
  // Flag common Vietnamese financial phrases for human review in that case.
  const phrases = [
    ['cong','ty'], ['co','phan'], ['bao','cao'], ['tai','chinh'],
    ['luu','chuyen'], ['tien','te'], ['loi','nhuan'], ['chu','so','huu'],
    ['tai','san'], ['thue','thu','nhap'], ['hoat','dong'],
  ];
  const plain = words.map(w=>w.toLowerCase().replace(/^[^\p{L}]+|[^\p{L}]+$/gu,''));
  const flagged = new Set();
  for (const phrase of phrases) for (let i=0;i<=plain.length-phrase.length;i++) {
    if (phrase.every((word,j)=>plain[i+j]===word)) {
      for(let j=0;j<phrase.length;j++) flagged.add(i+j);
    }
  }
  return words.map((word,index) => ({
    text: word,
    suspicious: flagged.has(index) || /[�\u0000-\u001f]|[\p{L}]\d|\d[\p{L}]|[\p{L}][,;][\p{L}]|[a-z][A-Z][a-z]/u.test(word)
      || (accentless && /^[a-z]{2,}$/iu.test(word))
      || (words.length > 2 && /^\d{2,}$/u.test(word) && words.some(w => /\p{L}/u.test(w))),
  }));
}

// Restore digits that OCR commonly confuses with letters, but only when the
// result is a well-formed grouped amount. Callers must flag it for review.
export function repairOcrAmount(text) {
  const value = String(text || '');
  if (!/[OoIlSB|]/.test(value) || (value.match(/\d/g) || []).length < value.replace(/[^\p{L}\p{N}|]/gu, '').length * .6) return value;
  const repaired = value.replace(/[Oo]/g, '0').replace(/[Il|]/g, '1').replace(/S/g, '5').replace(/B/g, '8');
  return /^\(?[-−–]?\d{1,3}([.,]\d{3})(?:[.,]\d{3})*\)?$/.test(repaired) ? repaired : value;
}

// Rebuild visual rows from page OCR. Tesseract often splits a table into one
// block per column, which separates each label from its amounts.
/** Words ({x,y,w,h}) as rows from top to bottom. Tall marks, such as binding marks
 *  or a stamp in the margin, must not pull several rows into one. */
export function groupRows(words) {
  const heights = words.map(word => word.h).sort((a, b) => a - b), usual = heights[Math.floor(heights.length / 2)] || 0;
  const rows = [], center = word => word.y + word.h / 2, height = word => Math.min(word.h, usual * 1.6);
  for (const word of words.filter(item => item.h <= usual * 2.2 || item.h < item.w).sort((a, b) => center(a) - center(b))) {
    const row = rows.at(-1);
    if (row && center(word) - row.middle <= Math.max(row.height, height(word)) * .5) {
      row.words.push(word); row.middle += (center(word) - row.middle) / row.words.length; row.height = Math.max(row.height, height(word));
    } else rows.push({ words: [word], middle: center(word), height: height(word) });
  }
  return rows;
}

export function ocrRows(tsv) {
  const words = String(tsv || '').split(/\r?\n/).slice(1).flatMap(row => {
    const c = row.split('\t'), confidence = Number(c[10]), text = c.slice(11).join(' ').trim();
    const [left, top, width, height] = c.slice(6, 10).map(Number);
    return c[0] === '5' && /[\p{L}\p{N}]/u.test(text) && confidence >= 0 && width > 0 && height > 0
      ? [{ text, confidence, x: left, y: top, w: width, h: height }] : [];
  });
  return groupRows(words).map(row => {
    row.words.sort((a, b) => a.x - b.x);
    return row.words.map((word, index) => ({
      text: word.text, confidence: word.confidence,
      gap: index > 0 && word.x - row.words[index - 1].x - row.words[index - 1].w > row.height * 2,
    }));
  });
}

export function ocrWordConfidence(tsv) {
  return String(tsv || '').split(/\r?\n/).slice(1).flatMap(row => {
    const c = row.split('\t'), confidence = Number(c[10]), text = c.slice(11).join(' ').trim();
    return c[0] === '5' && text && Number.isFinite(confidence) && confidence >= 0 ? [{text, confidence}] : [];
  });
}

export function ocrWordsInRegion(tsv, bounds) {
  return String(tsv || '').split(/\r?\n/).slice(1).flatMap(row => {
    const c=row.split('\t'), confidence=Number(c[10]), text=c.slice(11).join(' ').trim();
    const [left,top,width,height]=c.slice(6,10).map(Number);
    const x=left+width/2, y=top+height/2;
    return c[0]==='5' && text && Number.isFinite(confidence) && confidence>=0 &&
      x>=bounds.x && x<=bounds.x+bounds.w && y>=bounds.y && y<=bounds.y+bounds.h
      ? [{text,confidence}] : [];
  });
}
