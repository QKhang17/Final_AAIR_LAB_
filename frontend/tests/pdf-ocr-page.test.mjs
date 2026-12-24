import test from 'node:test'
import assert from 'node:assert/strict'
import { flattenOcrPage, detectSkew, removeTableLines, pageBoxFromDeskewed } from '../mpa/resource/pdfjs/ocr-image.mjs'
import { ocrRows, repairOcrAmount } from '../mpa/resource/pdfjs/source-text.mjs'
import { ocrWords, readAmountTable, findAmount } from '../mpa/resource/pdfjs/source-amounts.mjs'

const header = 'level\tpage\tblock\tpar\tline\tword\tleft\ttop\twidth\theight\tconf\ttext'
const word = (block, x, y, w, text, confidence = 90) => `5\t1\t${block}\t1\t1\t1\t${x}\t${y}\t${w}\t20\t${confidence}\t${text}`

test('page cleaning keeps text readable in shadow and bright areas', () => {
  const width = 800, height = 200, rgba = new Uint8ClampedArray(width * height * 4)
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
    const paper = 250 - x / width * 150, ink = y % 20 < 3 && x % 10 < 5
    rgba.fill(ink ? paper * .3 : paper, (y * width + x) * 4, (y * width + x) * 4 + 3)
    rgba[(y * width + x) * 4 + 3] = 255
  }
  const gray = flattenOcrPage(rgba, width, height)
  for (const x of [100, 700]) {
    assert.ok(gray[100 * width + x] < 80, `ink at ${x}`)
    assert.ok(gray[110 * width + x] > 220, `paper at ${x}`)
  }
  assert.throws(() => flattenOcrPage(rgba, 1, 1))
})

test('tilt is measured and boxes map back to the original scan', () => {
  const width = 800, height = 1000, gray = new Uint8Array(width * height).fill(255)
  for (let row = 100; row < 900; row += 40) for (let x = 60; x < 740; x++) {
    if (x % 14 > 8) continue
    const y = Math.round(row + (x - 400) * Math.tan(3 * Math.PI / 180))
    for (let k = 0; k < 8; k++) gray[(y + k) * width + x] = 0
  }
  assert.ok(Math.abs(detectSkew(gray, width, height) - 3) <= .2)
  assert.equal(detectSkew(new Uint8Array(width * height).fill(255), width, height), 0)
  const box = { x: .8, y: .5, w: .02, h: .01 }
  assert.deepEqual(pageBoxFromDeskewed(box, 0, width, height), box)
  const mapped = pageBoxFromDeskewed(box, 3, width, height)
  const expected = .505 + .31 * width * Math.sin(3 * Math.PI / 180) / height
  assert.ok(Math.abs(mapped.y + mapped.h / 2 - expected) < .002)
})

test('table borders are erased but letter strokes stay', () => {
  const width = 600, height = 300, gray = new Uint8Array(width * height).fill(255)
  for (let x = 20; x < 580; x++) for (let k = 0; k < 4; k++) gray[(100 + k) * width + x] = 0
  for (let y = 20; y < 280; y++) for (let k = 0; k < 4; k++) gray[y * width + 300 + k] = 0
  for (let y = 150; y < 185; y++) for (let k = 0; k < 5; k++) gray[y * width + 100 + k] = 0
  assert.ok(removeTableLines(gray, width, height) > 0)
  assert.equal(gray[101 * width + 200], 255); assert.equal(gray[200 * width + 301], 255)
  assert.equal(gray[101 * width + 301], 255); assert.equal(gray[165 * width + 102], 0)
})

test('rows and amount context join labels and numbers from separate OCR blocks', () => {
  const tsv = [header, word(1, 10, 100, 60, 'Doanh'), word(1, 75, 100, 40, 'thu'), word(1, 10, 140, 60, 'Khác'),
    word(2, 400, 102, 100, '1.234.567'), word(2, 400, 142, 100, '1.234.567'), word(3, 300, 100, 5, '|')].join('\n')
  assert.deepEqual(ocrRows(tsv).map(row => row.map(item => item.text).join(' ')), ['Doanh thu 1.234.567', 'Khác 1.234.567'])
  assert.equal(ocrRows(tsv)[0][2].gap, true)
  const matches = findAmount(readAmountTable(ocrWords(tsv), { width: 600, height: 800 }), { value: '1234567', labels: ['Doanh thu'] }).matches
  assert.equal(matches.length, 2); assert.equal(matches[0].score, 1); assert.equal(matches[1].score, 0)
})

test('only well-formed amounts have confused letters repaired', () => {
  assert.equal(repairOcrAmount('1.234.56O'), '1.234.560')
  assert.equal(repairOcrAmount('(l2.345.678)'), '(12.345.678)')
  for (const text of ['SOS', 'B01', 'Q1', '12.3O', 'BIBICA', '2.O24.S']) assert.equal(repairOcrAmount(text), text)
})
