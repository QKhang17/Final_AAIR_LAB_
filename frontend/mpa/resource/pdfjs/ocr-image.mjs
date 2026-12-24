// Improve contrast for scanned text while preserving small Vietnamese marks.
export function prepareOcrPixels(rgba, width, height, binary = false) {
  if (rgba.length !== width * height * 4 || width < 1 || height < 1) throw new Error('Invalid image');
  const histogram = new Uint32Array(256), gray = new Uint8Array(width * height);
  for (let i=0;i<gray.length;i++) {
    const p=i*4, alpha=rgba[p+3]/255;
    const value=Math.round((.299*rgba[p]+.587*rgba[p+1]+.114*rgba[p+2])*alpha+255*(1-alpha));
    gray[i]=value; histogram[value]++;
  }
  const quantile = fraction => {
    let count=0;
    for(let i=0;i<256;i++){count+=histogram[i];if(count>=gray.length*fraction)return i;}
    return 255;
  };
  const low=quantile(.01), high=quantile(.98), range=Math.max(24,high-low);
  let threshold=128;
  if(binary){
    let sum=0;for(let i=0;i<256;i++)sum+=i*histogram[i];
    let weight=0,partial=0,best=-1;
    for(let i=0;i<255;i++){
      weight+=histogram[i];partial+=i*histogram[i];
      if(!weight||weight===gray.length)continue;
      const delta=partial/weight-(sum-partial)/(gray.length-weight);
      const variance=weight*(gray.length-weight)*delta*delta;
      if(variance>best){best=variance;threshold=i;}
    }
  }
  const out=new Uint8ClampedArray(rgba.length);
  for(let i=0;i<gray.length;i++){
    const value=binary?(gray[i]<=threshold?0:255):Math.max(0,Math.min(255,Math.round((gray[i]-low)*255/range)));
    const p=i*4;out[p]=out[p+1]=out[p+2]=value;out[p+3]=255;
  }
  return out;
}

// Whole scanned pages: remove uneven lighting by dividing by the local paper
// brightness. A single page-wide threshold loses text in the darker areas.
export function flattenOcrPage(rgba, width, height) {
  if (rgba.length !== width * height * 4 || width < 1 || height < 1) throw new Error('Invalid image');
  const gray = new Uint8Array(width * height);
  for (let i = 0; i < gray.length; i++) {
    const p = i * 4, alpha = rgba[p + 3];
    gray[i] = ((rgba[p] * 77 + rgba[p + 1] * 150 + rgba[p + 2] * 29) * alpha / 255 + 65280 * (255 - alpha) / 255) >> 8;
  }
  const tile = Math.max(16, Math.round(width / 40)), columns = Math.ceil(width / tile), rows = Math.ceil(height / tile);
  const paper = new Float32Array(columns * rows);
  for (let row = 0; row < rows; row++) for (let column = 0; column < columns; column++) {
    const histogram = new Uint32Array(256); let count = 0;
    for (let y = row * tile; y < Math.min(height, (row + 1) * tile); y += 2)
      for (let x = column * tile; x < Math.min(width, (column + 1) * tile); x += 2) { histogram[gray[y * width + x]]++; count++; }
    let level = 0, seen = histogram[0];
    while (level < 255 && seen < count * .7) seen += histogram[++level];
    paper[row * columns + column] = Math.max(40, level);
  }
  const histogram = new Uint32Array(256);
  for (let y = 0; y < height; y++) {
    const fy = Math.min(rows - 1, Math.max(0, y / tile - .5)), y0 = Math.floor(fy), y1 = Math.min(rows - 1, y0 + 1), ty = fy - y0;
    for (let x = 0; x < width; x++) {
      const fx = Math.min(columns - 1, Math.max(0, x / tile - .5)), x0 = Math.floor(fx), x1 = Math.min(columns - 1, x0 + 1), tx = fx - x0;
      const level = (paper[y0 * columns + x0] * (1 - tx) + paper[y0 * columns + x1] * tx) * (1 - ty)
        + (paper[y1 * columns + x0] * (1 - tx) + paper[y1 * columns + x1] * tx) * ty;
      const i = y * width + x, value = Math.min(255, Math.floor(gray[i] * 255 / level));
      gray[i] = value; histogram[value]++;
    }
  }
  let low = 0, seen = histogram[0];
  while (low < 255 && seen < gray.length * .01) seen += histogram[++low];
  const range = Math.max(24, 235 - low);
  for (let i = 0; i < gray.length; i++) gray[i] = Math.max(0, Math.min(255, Math.round((gray[i] - low) * 255 / range)));
  return gray;
}

// Angle in degrees of the text rows (positive: rows descend to the right).
// Rows line up in the fewest projection bins when the angle is right.
export function detectSkew(gray, width, height, limit = 6) {
  const factor = Math.max(1, Math.round(width / 800)), w = Math.floor(width / factor), h = Math.floor(height / factor);
  if (w < 40 || h < 40) return 0;
  const small = new Uint8Array(w * h).fill(255);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) for (let k = 0; k < factor; k++) {
    const value = gray[(y * factor + k) * width + x * factor + k];
    if (value < small[y * w + x]) small[y * w + x] = value;
  }
  const xs = [], ys = [];
  for (let y = 1; y < h; y++) for (let x = 0; x < w; x++)
    if (small[y * w + x] < 128 && small[(y - 1) * w + x] >= 128) { xs.push(x); ys.push(y); }
  if (xs.length < 50) return 0;
  const score = angle => {
    const slope = Math.tan(angle * Math.PI / 180), offset = Math.ceil(w * Math.tan((limit + 1) * Math.PI / 180));
    const bins = new Uint32Array(h + offset * 2 + 2);
    for (let i = 0; i < xs.length; i++) bins[Math.round(ys[i] - xs[i] * slope) + offset]++;
    let sum = 0; for (const count of bins) sum += count * count;
    return sum;
  };
  let best = 0, bestScore = score(0) * 1.05;
  const consider = angle => { const value = score(angle); if (value > bestScore) { bestScore = value; best = angle; } };
  for (let angle = -limit; angle <= limit; angle += .5) consider(angle);
  const coarse = best;
  if (coarse) for (let step = -4; step <= 4; step++) consider(coarse + step / 10);
  return Math.round(best * 10) / 10;
}

// Erase thin ruled lines (table borders). Tesseract otherwise reads them as
// characters or drops whole cells. Edits the grayscale page in place.
export function removeTableLines(gray, width, height, dpi = 300) {
  const minimum = Math.round(dpi * .45), thickness = Math.max(3, Math.round(dpi * .04)), gap = 3;
  // Bit 1/2: part of a horizontal/vertical ruled line. Bit 4: erase.
  const marks = new Uint8Array(gray.length);
  const trace = (outer, inner, at, bit) => {
    const near = (o, i) => gray[at(o, i)] < 150 || (o > 0 && gray[at(o - 1, i)] < 150) || (o + 1 < outer && gray[at(o + 1, i)] < 150);
    for (let o = 0; o < outer; o++) {
      let start = -1, last = -1;
      for (let i = 0; i <= inner; i++) {
        if (i < inner && near(o, i)) { if (start < 0) start = i; last = i; continue; }
        if (start < 0 || (i < inner && i - last <= gap)) continue;
        if (last - start >= minimum) for (let k = start; k <= last; k++) {
          let from = o, to = o;
          while (from > 0 && o - from <= thickness && gray[at(from - 1, k)] < 170) from--;
          while (to + 1 < outer && to - o <= thickness && gray[at(to + 1, k)] < 170) to++;
          marks[at(o, k)] |= bit;
          // A taller dark run is a letter touching the line: keep it.
          if (to - from >= thickness) continue;
          // Include the soft edge that scanning leaves beside the line.
          for (let q = Math.max(0, from - 2); q <= Math.min(outer - 1, to + 2); q++) marks[at(q, k)] |= 4;
        }
        start = -1;
      }
    }
  };
  trace(height, width, (o, i) => o * width + i, 1);
  trace(width, height, (o, i) => i * width + o, 2);
  let erased = 0;
  for (let i = 0; i < gray.length; i++) if (marks[i] & 4 || (marks[i] & 3) === 3) { gray[i] = 255; erased++; }
  return erased;
}

// Map a normalized box found on the straightened page back to the scan.
export function pageBoxFromDeskewed(box, angle, width, height) {
  if (!box || !angle) return box;
  const radians = angle * Math.PI / 180, cos = Math.cos(radians), sin = Math.sin(radians);
  const points = [[box.x, box.y], [box.x + box.w, box.y], [box.x, box.y + box.h], [box.x + box.w, box.y + box.h]].map(([x, y]) => {
    const dx = (x - .5) * width, dy = (y - .5) * height;
    return [(dx * cos - dy * sin) / width + .5, (dx * sin + dy * cos) / height + .5];
  });
  const clamp = value => Math.max(0, Math.min(1, value));
  const x = clamp(Math.min(...points.map(p => p[0]))), y = clamp(Math.min(...points.map(p => p[1])));
  const w = clamp(Math.max(...points.map(p => p[0]))) - x, h = clamp(Math.max(...points.map(p => p[1]))) - y;
  return w > 0 && h > 0 ? { ...box, x, y, w, h } : null;
}
