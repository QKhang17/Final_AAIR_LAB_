import test from 'node:test'
import assert from 'node:assert/strict'
import { readAmountTable, findAmount, amountInRegion, brokenTotals } from '../mpa/resource/pdfjs/source-amounts.mjs'
import { amountInVnd, financialNumber, malformedAmount } from '../mpa/resource/pdfjs/source-evidence.mjs'

const size = { width: 600, height: 800 }
const word = (text, x, y, w = text.length * 5) => ({ text, x, y, w, h: 10 })
const line = (y, label, ...amounts) => [...label.split(' ').reduce((words, text) => [...words, word(text, (words.at(-1)?.x ?? 20) + (words.at(-1)?.w ?? 0) + 3, y)], []),
  ...amounts.map((text, i) => word(text, 470 + i * 90 - text.length * 5, y))]
const table = (header, ...rows) => readAmountTable([...line(20, 'Đơn vị báo cáo: Công ty X'), ...line(35, 'Đơn vị tính: VND'), ...line(60, '', ...header).filter(w => w.text), ...rows.flat()], size)
// Column names of two words, above the amounts.
const namedTable = (...rows) => readAmountTable([...line(35, 'Đơn vị tính: VND'), word('Năm', 420, 60), word('nay', 438, 60), word('Năm', 505, 60), word('trước', 523, 60), ...rows.flat()], size)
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

test('an amount that OCR broke still leads to the current-period cell of its row', () => {
  const page = namedTable(line(100, 'Giá vốn hàng bán', '28.614.015.913', '37.407.069.635'),
    line(120, 'Lợi nhuận gộp về bán hàng và cung cấp dịch vụ', '9.150.383.762', '10.094.582.494'))
  const find = value => findAmount(page, { value, labels: [value, 'Gross profit', 'Lợi nhuận gộp'] })
  for (const value of ['10.094.582.49,{', '10.094.582.49']) {
    assert.equal(malformedAmount(value), true); assert.equal(financialNumber(value), null)
    assert.equal(find(value).status, 'prior'); assert.equal(find(value).expected.text, '9.150.383.762')
  }
  assert.equal(find('9.150.383.7,{').status, 'digits')
  assert.equal(find('9150383702').expected.text, '9.150.383.762')
  for (const text of ['31/12/2025', '31.12.2025', '0101234567-001', 'Công ty 1.234', '9.150.383.762', '1.234.567,89', '']) assert.equal(malformedAmount(text), false, text)
})

test('binding marks and a stamp in the margin do not merge the rows beside them', () => {
  const page = namedTable(line(100, 'Doanh thu thuần', '37.764.399.675', '47.501.652.129'), line(118, 'Giá vốn hàng bán', '28.614.015.913', '37.407.069.635'),
    line(136, 'Lợi nhuận gộp', '9.150.383.762', '10.094.582.494'), [{ text: 'L', x: 2, y: 90, w: 8, h: 60 }, { text: 'rr', x: 8, y: 95, w: 9, h: 24 }, { text: 'TY', x: 580, y: 80, w: 15, h: 90 }])
  assert.equal(page.rows.filter(row => row.amounts.length).length, 3)
  assert.equal(findAmount(page, { value: '28614015913', labels: ['Giá vốn hàng bán'] }).status, 'match')
  assert.equal(findAmount(page, { value: '37764399615', labels: ['Doanh thu thuần'] }).expected.text, '37.764.399.675')
})

test('a similar row that holds the same number does not win over the named row', () => {
  const page = namedTable(line(100, 'Tiền và tương đương tiền đầu kỳ', '5.371.392.847', '6.317.814.332'), line(120, 'Tiền và tương đương tiền cuối kỳ', '2.113.786.995', '5.371.392.847'))
  const find = (value, end) => findAmount(page, { value, labels: [`Tiền và tương đương tiền ${end} kỳ`] })
  assert.equal(find('5371392847', 'cuối').status, 'prior'); assert.equal(find('5371392847', 'cuối').expected.text, '2.113.786.995')
  assert.equal(find('5371392847', 'đầu').status, 'match'); assert.equal(find('6317814332', 'cuối').expected.text, '2.113.786.995')
})

test('a marked region gives its amount, and the current one when it is in the prior column', () => {
  const page = namedTable(line(120, 'Lợi nhuận gộp', '9.150.383.762', '10.094.582.494'))
  const region = x => ({ x: x / 600, y: 115 / 800, w: 80 / 600, h: 20 / 800 })
  assert.equal(amountInRegion(page, region(400)).text, '9.150.383.762'); assert.equal(amountInRegion(page, region(400)).expected, undefined)
  assert.equal(amountInRegion(page, region(485)).text, '10.094.582.494'); assert.equal(amountInRegion(page, region(485)).expected.text, '9.150.383.762')
  assert.equal(amountInRegion(page, { x: 0, y: 0, w: 1, h: 1 }), null)
  assert.equal(amountInVnd('1.234,5', 'MILLION'), '1234500000'); assert.equal(amountInVnd('(1.003.430.000)', 'VND'), '-1003430000')
})

test('accounting totals that do not add up are listed', () => {
  assert.deepEqual(brokenTotals({ total_assets: '300.000', current_assets: '100.000', non_current_assets: '200.000' }), [])
  assert.deepEqual(brokenTotals({ total_assets: '300.000', current_assets: '100.000', non_current_assets: '20.000' }), [['total_assets', 'current_assets', 'non_current_assets']])
  assert.deepEqual(brokenTotals({ gross_profit: '70.000', revenue: '100.000', cost_of_goods_sold: '(30.000)' }), [])
})
