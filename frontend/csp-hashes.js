import { createHash } from 'node:crypto'

export const cspHash = value => `'sha256-${createHash('sha256').update(value).digest('base64')}'`

export function inlineCspHashes(html) {
  // Browsers normalize HTML newlines before checking inline script hashes.
  const source = html.replace(/\r\n?/g, '\n')
  const hashes = new Set()
  for (const match of source.matchAll(/<script(?![^>]*\bsrc\s*=)[^>]*>([\s\S]*?)<\/script>/gi)) hashes.add(cspHash(match[1]))
  for (const match of source.matchAll(/\bon[a-z-]+\s*=\s*(['"])([\s\S]*?)\1/gi)) hashes.add(cspHash(match[2]))
  return [...hashes]
}
