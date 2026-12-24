import test from 'node:test'
import assert from 'node:assert/strict'
import { cspHash, inlineCspHashes } from '../csp-hashes.js'

test('inline CSP hashes match browser-normalized LF, CRLF and CR HTML', () => {
  const html = '<script>\nconst a = 1;\n</script><button onclick="run()">Run</button><script src="app.js"></script>'
  const expected = [cspHash('\nconst a = 1;\n'), cspHash('run()')]
  for (const newline of ['\n', '\r\n', '\r']) assert.deepEqual(inlineCspHashes(html.replaceAll('\n', newline)), expected)
})
