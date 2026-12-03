import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'

const here = dirname(fileURLToPath(import.meta.url))
const codes = ['en', 'kn', 'hi', 'ta', 'te']

function flatten(value, prefix = '', out = []) {
  for (const [key, child] of Object.entries(value)) {
    const path = prefix ? `${prefix}.${key}` : key
    if (child && typeof child === 'object' && !Array.isArray(child)) {
      flatten(child, path, out)
    } else {
      out.push(path)
    }
  }
  return out
}

const keysByCode = {}
for (const code of codes) {
  const data = JSON.parse(
    readFileSync(join(here, '..', 'src', 'locales', `${code}.json`), 'utf8'),
  )
  keysByCode[code] = new Set(flatten(data))
}

const reference = keysByCode.en
let failed = false

for (const code of codes.filter((value) => value !== 'en')) {
  const keys = keysByCode[code]
  const missing = [...reference].filter((key) => !keys.has(key))
  const extra = [...keys].filter((key) => !reference.has(key))
  if (missing.length || extra.length) {
    failed = true
    console.error(`${code}: ${missing.length} missing, ${extra.length} extra`)
    for (const key of missing.slice(0, 20)) console.error(`  missing ${key}`)
    for (const key of extra.slice(0, 20)) console.error(`  extra   ${key}`)
  } else {
    console.log(`${code}: complete (${keys.size} keys)`)
  }
}

if (failed) process.exit(1)
console.log(`All ${codes.length} languages have identical keys.`)
