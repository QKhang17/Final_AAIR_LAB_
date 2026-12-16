import test from 'node:test'
import assert from 'node:assert/strict'
import { normalizeBbox, findTextBbox } from '../mpa/resource/pdfjs/source-geometry.mjs'
import { findOcrBbox } from '../mpa/resource/pdfjs/source-ocr.mjs'

function toNormalizedBbox(bbox, pageSize) {
  const x = Number(bbox.x)
  const y = Number(bbox.y)
  const w = Number(bbox.w)
  const h = Number(bbox.h)
  const unit = bbox.unit || 'normalized'
  const width = unit === 'points' ? pageSize.width : 1
  const height = unit === 'points' ? pageSize.height : 1
  let result = { x: x / width, y: y / height, w: w / width, h: h / height }
  if (bbox.origin === 'bottom-left' || bbox.origin === 'pdf') result.y = 1 - result.y - result.h
  return result
}

test('normalized bbox remains the same page percentage', () => {
  const bbox = toNormalizedBbox({ x: 0.19, y: 0.37, w: 0.12, h: 0.04 }, { width: 595, height: 842 })
  assert.deepEqual(bbox, { x: 0.19, y: 0.37, w: 0.12, h: 0.04 })
})

test('bottom-left PDF coordinates are converted to top-left coordinates', () => {
  const bbox = toNormalizedBbox({ x: 113.05, y: 496.78, w: 71.4, h: 33.68, unit: 'points', origin: 'bottom-left' }, { width: 595, height: 842 })
  assert.equal(Number(bbox.x.toFixed(4)), 0.19)
  assert.equal(Number(bbox.y.toFixed(4)), 0.37)
  assert.equal(Number(bbox.w.toFixed(4)), 0.12)
  assert.equal(Number(bbox.h.toFixed(4)), 0.04)
})

test('viewer normalizes saved PDF coordinates and rejects invalid boxes', () => {
  const pageSize = { width: 595, height: 842 }
  assert.deepEqual(normalizeBbox({ x: 113.05, y: 496.78, w: 71.4, h: 33.68, unit: 'points', origin: 'bottom-left' }, pageSize), toNormalizedBbox({ x: 113.05, y: 496.78, w: 71.4, h: 33.68, unit: 'points', origin: 'bottom-left' }, pageSize))
  assert.equal(normalizeBbox({ x: 2, y: 2, w: 3, h: 3, unit: 'normalized' }, pageSize), null)
  assert.equal(normalizeBbox('invalid JSON', pageSize), null)
  assert.deepEqual(normalizeBbox({ type: 'jsonb', value: '{"x":0.2,"y":0.3,"w":0.1,"h":0.04}' }, pageSize), { x: .2, y: .3, w: .1, h: .04 })
})

test('viewer finds a source phrase in PDF text items', () => {
  const viewport = { width: 600, height: 800, transform: [1, 0, 0, 1, 0, 0] }
  const items = [{ str: 'Doanh thu', transform: [1, 0, 0, 1, 120, 220], width: 72, height: 12 }, { str: 'thuần', transform: [1, 0, 0, 1, 198, 220], width: 35, height: 12 }]
  const box = findTextBbox(items, 'Doanh thu thuần', viewport, (a, b) => b)
  assert.ok(box)
  assert.ok(box.x < .21 && box.x > .19)
  assert.ok(box.w > .18)
  assert.equal(findTextBbox(items, 'Không có trong PDF', viewport, (a, b) => b), null)
})

test('OCR finds a formatted financial value on the scanned page', () => {
  const header = 'level\tpage_num\tblock_num\tpar_num\tline_num\tword_num\tleft\ttop\twidth\theight\tconf\ttext'
  const row = (word, x, text, line = 1) => `5\t1\t1\t1\t${line}\t${word}\t${x}\t400\t70\t25\t95\t${text}`
  const tsv = [header, row(1, 100, 'Doanh'), row(2, 180, 'thu'), row(3, 450, '691.624.639.904'), row(1, 450, '621.099.746.309', 2)].join('\n')
  const box = findOcrBbox(tsv, '691624639904 VND', { width: 1200, height: 1600 })
  assert.ok(box)
  assert.equal(box.x, 450 / 1200)
  assert.equal(box.y, 400 / 1600)
  assert.equal(findOcrBbox(tsv, '999999999999 VND', { width: 1200, height: 1600 }), null)
})

test('OCR matches unit-scaled numbers and slightly noisy Vietnamese labels', () => {
  const header = 'level\tpage_num\tblock_num\tpar_num\tline_num\tword_num\tleft\ttop\twidth\theight\tconf\ttext'
  const row = (word, x, text, line = 1) => `5\t1\t1\t1\t${line}\t${word}\t${x}\t${200 * line}\t80\t24\t92\t${text}`
  const tsv = [
    header,
    row(1, 100, 'Ngành', 1), row(2, 185, 'nghề', 1), row(3, 270, 'kinh', 1), row(4, 355, 'd0anh', 1), row(5, 440, 'và', 1), row(6, 525, 'hoạt', 1), row(7, 610, 'động', 1), row(8, 695, 'chính', 1),
    row(1, 100, 'Doanh', 2), row(2, 185, 'thu', 2), row(3, 480, '32.682.854', 2),
  ].join('\n')
  const labelBox = findOcrBbox(tsv, 'NGÀNH NGHỀ KINH DOANH VÀ HOẠT ĐỘNG CHÍNH', { width: 1200, height: 1600 })
  assert.ok(labelBox)
  assert.equal(labelBox.x, 100 / 1200)
  const scaledNumberBox = findOcrBbox(tsv, '32682854000000 VND', { width: 1200, height: 1600 })
  assert.ok(scaledNumberBox)
  assert.equal(scaledNumberBox.x, 480 / 1200)
})
