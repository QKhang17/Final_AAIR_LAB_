import test from 'node:test';
import assert from 'node:assert/strict';
import { financialNumber, compareFinancialValues, detectFinancialUnit, rotateBox } from '../mpa/resource/pdfjs/source-evidence.mjs';
import { textWords, ocrWords, readAmountTable, findAmount } from '../mpa/resource/pdfjs/source-amounts.mjs';
import { prepareOcrPixels } from '../mpa/resource/pdfjs/ocr-image.mjs';

test('OCR preparation preserves opaque grayscale and separates dark text from paper',()=>{
  const pixels=new Uint8ClampedArray([20,20,20,255, 80,80,80,255, 220,220,220,255, 250,250,250,255]);
  for(const binary of [false,true]){
    const out=prepareOcrPixels(pixels,4,1,binary);
    assert.equal(out.length,16);assert.equal(out[3],255);assert.equal(out[15],255);
    assert.ok(out[0]<out[12]);assert.equal(out[0],out[1]);
  }
  assert.throws(()=>prepareOcrPixels(pixels,1,1));
});

test('financial comparison handles parentheses, separators, units and large amounts exactly',()=>{
  assert.equal(compareFinancialValues('-2778721534','(2.778.721.534)'),'match');
  assert.equal(compareFinancialValues('1234500000','1.234,5','MILLION'),'match');
  assert.equal(compareFinancialValues('9007199254740993','9.007.199.254.740.993'),'match');
  assert.equal(compareFinancialValues('100','(100)'),'different');
  assert.equal(compareFinancialValues('100','100 200'),'unknown');
  assert.equal(financialNumber('No amount'),null);
  assert.equal(financialNumber('CONG TY CP BAo Bi BIA RI,qU NU6C GIAI IAIAT'),null);
  assert.equal(compareFinancialValues('CONG TY NU6C','CONG TY NU6C'),'unknown');
  assert.equal(compareFinancialValues('Company 2025','2025'),'unknown');
  assert.equal(compareFinancialValues('1.234 VND','1.234 đ'),'match');
  assert.equal(detectFinancialUnit('Đơn vị tính: triệu đồng'),'MILLION');
  assert.equal(detectFinancialUnit('Doanh thu 123'),null);
  assert.equal(detectFinancialUnit('Đơn vị báo cáo: Công ty CP X'),null);
  assert.equal(detectFinancialUnit('Đơn vị báo cáo: Công ty X. Đơn vị tính: VND'),'VND');
  assert.equal(detectFinancialUnit('ĐVT: 1.000.000 đồng'),'MILLION');
  assert.equal(detectFinancialUnit('Đơn vị tính: tỷ đồng'),'BILLION');
  assert.equal(compareFinancialValues('1234567','1 234 567 đồng'),'match');
});

test('rotating normalized evidence round trips',()=>{
  const box={x:.1,y:.2,w:.3,h:.1};
  const result=rotateBox(rotateBox(box,90),270);
  for(const k of ['x','y','w','h'])assert.ok(Math.abs(result[k]-box[k])<1e-10);
});

test('text and OCR search retain multiple matches with row context',()=>{
  const viewport={width:600,height:800,transform:[1,0,0,1,0,0]};
  const item=(str,x,y,width)=>({str,transform:[1,0,0,1,x,y],width,height:12});
  const items=[item('Revenue',10,100,50),item('1.234',100,100,35),item('Other',10,200,40),item('1.234',100,200,35)];
  const matches=findAmount(readAmountTable(textWords(items,viewport,(_a,b)=>b),viewport),{value:'1234',labels:['Revenue']}).matches;
  assert.equal(matches.length,2);assert.match(matches[0].context,/Revenue/);
  const header='level\tpage_num\tblock_num\tpar_num\tline_num\tword_num\tleft\ttop\twidth\theight\tconf\ttext';
  const row=(line,text)=>`5\t1\t1\t1\t${line}\t1\t100\t${line*100}\t50\t20\t90\t${text}`;
  assert.equal(findAmount(readAmountTable(ocrWords([header,row(1,'1.234'),row(2,'1.234')].join('\n')),{width:600,height:800}),{value:'1234'}).matches.length,2);
});
