import { existsSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs'
import { dirname, join, relative, sep } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const distDir = join(root, 'dist')

if (!existsSync(distDir)) {
  console.error('dist/ not found — run "vite build" first.')
  process.exit(1)
}

function walk(directory) {
  return readdirSync(directory).flatMap((entry) => {
    const full = join(directory, entry)
    return statSync(full).isDirectory() ? walk(full) : [full]
  })
}

const files = walk(distDir)
  .map((file) => relative(distDir, file).split(sep).join('/'))
  .filter((file) => file !== 'sw.js' && !file.endsWith('.map'))

// The app shell goes first so it is cached before anything else.
files.sort((a, b) => (a === 'index.html' ? -1 : b === 'index.html' ? 1 : a.localeCompare(b)))

const urls = files.map((file) => `/${file}`)
const template = readFileSync(join(root, 'scripts', 'sw-template.js'), 'utf8')
const version = new Date().toISOString().replace(/[^0-9]/g, '').slice(0, 14)

const output = template
  .replace('__VERSION__', version)
  .replace('__PRECACHE__', JSON.stringify(urls, null, 2))

writeFileSync(join(distDir, 'sw.js'), output)
console.log(`wrote dist/sw.js (${urls.length} precached files, version ${version})`)
