import test from 'node:test'
import assert from 'node:assert/strict'
import { readAmountTable, findAmount, brokenTotals } from '../mpa/resource/pdfjs/source-amounts.mjs'

const size = { width: 600, height: 800 }
const word = (text, x, y, w = text.length * 5) => ({ text, x, y, w, h: 10 })
const line = (y, label, ...amounts) => [...label.split(' ').reduce((words, text) => [...words, word(text, (words.at(-1)?.x ?? 20) + (words.at(-1)?.w ?? 0) + 3, y)], []),
  ...amounts.map((text, i) => word(text, 470 + i * 90 - text.length * 5, y))]
const table = (header, ...rows) => readAmountTable([...line(20, 'Đơn vị báo cáo: Công ty X'), ...line(35, 'Đơn vị tính: VND'), ...line(60, '', ...header).filter(w => w.text), ...rows.flat()], size)
const years = ['31/12/2024', '01/01/2024']

test('the exact cell is chosen by row label and period, whatever the separators', () => {
  const page = table(years, line(100, 'Tài sản ngắn hạn', '1.234.567.000', '987.654.000'), line(120, 'Tài sản dài hạn', '1.234.567.000', '55.555.000'))
  for (const value of ['1234567000', '1,234,567,000', '1.234.567.000 VND']) {
    const found = findAmount(page, { value, labels: ['Tài sản dài hạn'] })
    assert.equal(found.status, 'match'); assert.ok(Math.abs(found.bbox.y - 118.8 / 800) < .002)
  }
  assert.equal(findAmount(page, { value: '1234567000' }).status, 'ambiguous')
})

test('a value from the previous period is reported, in either column order', () => {
  for (const [header, cells] of [[years, ['1.234.567.000', '987.654.000']], [[...years].reverse(), ['987.654.000', '1.234.567.000']], [['2023', '2024'], ['987.654.000', '1.234.567.000']]]) {
    const page = table(header, line(100, 'Tổng cộng tài sản', ...cells))
    const wrong = findAmount(page, { value: '987654000', labels: ['Tổng tài sản'] })
    assert.equal(wrong.status, 'prior'); assert.equal(wrong.expected.text, '1.234.567.000')
    assert.equal(findAmount(page, { value: '1234567000', labels: ['Tổng tài sản'] }).status, 'match')
  }
})

test('missing zeros, wrong digits, signs and units are told apart', () => {
  const page = table(years, line(100, 'Hàng tồn kho', '(1.234.567.000)', '987.654.000'))
  const status = (value, options) => findAmount(page, { value, labels: ['Hàng tồn kho'], ...options }).status
  assert.equal(status('-1234567000'), 'match'); assert.equal(status('1234567000'), 'sign')
  assert.equal(status('-123456700'), 'digits'); assert.equal(status('-1234567'), 'digits')
  assert.equal(status('-1234568000'), 'digits'); assert.equal(status('-5555555555'), 'differs')
  assert.equal(status('-1234567000', { unit: 'MILLION' }), 'unit')
  assert.equal(findAmount(page, { value: '5555555555', labels: ['Vốn chủ sở hữu'] }).status, 'missing')
})

test('amounts split into pieces are joined but neighbouring columns are not', () => {
  const page = readAmountTable([word('1.234', 100, 100, 25), word('.567', 125, 100, 20), word('1', 300, 100, 5), word('234', 308, 100, 15), word('567', 326, 100, 15), word('890', 350, 100, 15)], size)
  assert.deepEqual(page.amounts.map(a => a.text), ['1.234.567', '1.234.567', '890'])
})

test('accounting totals that do not add up are listed', () => {
  assert.deepEqual(brokenTotals({ total_assets: '300.000', current_assets: '100.000', non_current_assets: '200.000' }), [])
  assert.deepEqual(brokenTotals({ total_assets: '300.000', current_assets: '100.000', non_current_assets: '20.000' }), [['total_assets', 'current_assets', 'non_current_assets']])
  assert.deepEqual(brokenTotals({ gross_profit: '70.000', revenue: '100.000', cost_of_goods_sold: '(30.000)' }), [])
})
