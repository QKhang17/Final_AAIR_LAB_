import test from 'node:test'
import assert from 'node:assert/strict'
import { selectedTextWords, suspiciousWords, ocrWordConfidence, ocrWordsInRegion } from '../mpa/resource/pdfjs/source-text.mjs'

const transform = (_, item) => item
test('selection uses whole word centers and excludes the adjacent line', () => {
  const viewport = { width:100, height:100, transform:[] }
  const items = [
    { str:'Company name', transform:[10,0,0,-10,10,20], width:40, height:10 },
    { str:'Báo cáo tài chính', transform:[10,0,0,-10,10,30], width:48, height:10 },
  ]
  assert.deepEqual(selectedTextWords(items,viewport,{x:.1,y:.1,w:.4,h:.1},transform),['Company','name'])
  assert.deepEqual(selectedTextWords(items,viewport,{x:.1,y:.19,w:.4,h:.02},transform),[])
})
test('flags corrupt Vietnamese text and retains OCR confidence', () => {
  assert.ok(suspiciousWords('CONG TY CP BAo Bi RI,qU NU6C 860 cio tii chinh').some(w=>w.suspicious))
  assert.ok(suspiciousWords('CONG TY BAO BI').some(w=>w.suspicious))
  assert.ok(!suspiciousWords('CÔNG TY CP BAO BÌ').some(w=>w.suspicious))
  assert.deepEqual(suspiciousWords('CÔNG TY CO PHAN ĐỒNG Á').filter(w=>w.suspicious).map(w=>w.text),['CO','PHAN'])
  assert.ok(!suspiciousWords('Doanh thu bán hàng').some(w=>w.suspicious))
  const tsv='level\tpage\tblock\tpar\tline\tword\tleft\ttop\twidth\theight\tconf\ttext\n5\t1\t1\t1\t1\t1\t0\t0\t10\t10\t72.4\tCÔNG'
  assert.deepEqual(ocrWordConfidence(tsv),[{text:'CÔNG',confidence:72.4}])
  assert.deepEqual(ocrWordsInRegion(tsv+'\n5\t1\t1\t2\t1\t1\t0\t12\t10\t10\t90\tBÁO',
    {x:0,y:0,w:10,h:10}),[{text:'CÔNG',confidence:72.4}])
})
