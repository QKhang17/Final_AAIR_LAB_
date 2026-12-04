import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { JSDOM } from 'jsdom'

const source = readFileSync(resolve(import.meta.dirname, '../mpa/main/JavaScript/pdfViewer.js'), 'utf8')
const deferred = () => { let resolve, reject; const promise = new Promise((yes, no) => { resolve = yes; reject = no }); return { promise, resolve, reject } }
function setup(factory) {
  const dom = new JSDOM('<div id="pdf"></div>', { url: 'http://localhost:5173/', runScripts: 'outside-only' })
  const w = dom.window, host = w.document.getElementById('pdf'), calls = []
  const app = { load: async (data, options) => { calls.push({data:Array.from(data),options}); return {numPages:12} }, clear: async()=>calls.push('clear') }
  const engine = { mount:async()=>app, openDocument:async data=>({numPages:data.length}) }
  // Replace only module transport; production loading and cancellation run unchanged.
  w.__loadPdfModule = factory ? () => factory(engine) : async () => engine
  w.URL.createObjectURL = () => { throw new Error('PDF rendering must consume bytes without blob URL fetches') }
  w.fetch = () => { throw new Error('The PDF loader must not bypass authenticated page requests') }
  w.eval(source.replace("import('/resource/pdfjs/workspace-viewer.mjs')", 'window.__loadPdfModule()'))
  return {w,host,calls,app,dom}
}

test('workspace PDF loader passes document bytes directly and exposes the loaded viewer',async()=>{
  const c=setup()
  try {
    const pdf=await c.w.AAIRPdfViewer.load(c.host,new c.w.Blob(['%PDF-1.7']),{title:'Report.pdf',page:3,scale:'page-width'})
    assert.equal(pdf.numPages,12)
    assert.deepEqual(c.calls[0].data,[37,80,68,70,45,49,46,55])
    assert.deepEqual(c.calls[0].options,{title:'Report.pdf',page:3,scale:'page-width'})
    assert.equal(c.w.AAIRPdfViewer.get(c.host),c.app)
    assert.equal(c.host.getAttribute('aria-busy'),'false')
    const reviewDocument=await c.w.AAIRPdfViewer.openDocument(new c.w.Blob(['%PDF']))
    assert.equal(reviewDocument.numPages,4)
  } finally {c.w.close()}
})

test('switching documents ignores a slower previous byte read',async()=>{
  const c=setup(), first=deferred()
  try {
    const stale=c.w.AAIRPdfViewer.load(c.host,{arrayBuffer:()=>first.promise},{title:'Old.pdf'})
    await c.w.AAIRPdfViewer.load(c.host,new c.w.Blob(['new']),{title:'New.pdf'})
    first.resolve(new Uint8Array([1,2,3]).buffer)
    assert.equal(await stale,null)
    assert.equal(c.calls.length,1)
    assert.equal(c.calls[0].options.title,'New.pdf')
    assert.equal(c.host.getAttribute('aria-busy'),'false')
  } finally {c.w.close()}
})

test('clearing a viewer cancels a pending module load',async()=>{
  const module=deferred(),c=setup(engine=>module.promise.then(()=>engine))
  try {
    const pending=c.w.AAIRPdfViewer.load(c.host,{arrayBuffer:async()=>new Uint8Array([1]).buffer})
    c.w.AAIRPdfViewer.clear(c.host)
    module.resolve()
    assert.equal(await pending,null)
    assert.equal(c.w.AAIRPdfViewer.get(c.host),null)
    assert.deepEqual(c.calls,[])
  } finally {c.w.close()}
})

test('clearing a viewer ignores a PDF result already being parsed',async()=>{
  const c=setup(), parsed=deferred()
  try {
    c.app.load=()=>parsed.promise
    const pending=c.w.AAIRPdfViewer.load(c.host,new c.w.Blob(['%PDF']))
    while(!c.w.AAIRPdfViewer.get(c.host))await new Promise(resolve=>setImmediate(resolve))
    c.w.AAIRPdfViewer.clear(c.host)
    parsed.resolve({numPages:99})
    assert.equal(await pending,null)
    assert.equal(c.host.getAttribute('aria-busy'),'false')
  } finally {c.w.close()}
})

test('a failed module load can be retried and releases the loading state',async()=>{
  let attempts=0
  const c=setup(engine=>++attempts===1?Promise.reject(new Error('Module unavailable')):Promise.resolve(engine))
  try {
    await assert.rejects(c.w.AAIRPdfViewer.load(c.host,new c.w.Blob(['%PDF'])),/Module unavailable/)
    assert.equal(c.host.getAttribute('aria-busy'),'false')
    assert.equal((await c.w.AAIRPdfViewer.load(c.host,new c.w.Blob(['%PDF']))).numPages,12)
    assert.equal(attempts,2)
  } finally {c.w.close()}
})
