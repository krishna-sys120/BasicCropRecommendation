import { readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const codes = ['en', 'kn', 'hi', 'ta', 'te']

const icons = [
  { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
  { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
  {
    src: '/icons/icon-maskable-512.png',
    sizes: '512x512',
    type: 'image/png',
    purpose: 'maskable',
  },
]

for (const code of codes) {
  const data = JSON.parse(
    readFileSync(join(root, 'src', 'locales', `${code}.json`), 'utf8'),
  )

  const manifest = {
    id: '/',
    name: data.meta.title,
    short_name: data.common.appName,
    description: data.meta.description,
    lang: code,
    dir: 'ltr',
    start_url: '/dashboard',
    scope: '/',
    display: 'standalone',
    background_color: '#FBF8F0',
    theme_color: '#0A241A',
    icons,
    shortcuts: [
      {
        name: data.common.nav.newRecommendation,
        short_name: data.common.appName,
        url: '/recommend',
        icons: [{ src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' }],
      },
    ],
  }

  const target = join(root, 'public', `manifest.${code}.webmanifest`)
  writeFileSync(target, `${JSON.stringify(manifest, null, 2)}\n`)
  console.log(`wrote public/manifest.${code}.webmanifest`)
}
