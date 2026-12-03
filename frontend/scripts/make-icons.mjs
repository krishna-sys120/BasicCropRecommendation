import { deflateSync } from 'node:zlib'
import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const outputDir = join(root, 'public', 'icons')

const CRC_TABLE = new Uint32Array(256)
for (let n = 0; n < 256; n += 1) {
  let c = n
  for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
  CRC_TABLE[n] = c >>> 0
}

function crc32(buffer) {
  let c = 0xffffffff
  for (let i = 0; i < buffer.length; i += 1) c = CRC_TABLE[(c ^ buffer[i]) & 0xff] ^ (c >>> 8)
  return (c ^ 0xffffffff) >>> 0
}

function chunk(type, data) {
  const length = Buffer.alloc(4)
  length.writeUInt32BE(data.length, 0)
  const body = Buffer.concat([Buffer.from(type, 'ascii'), data])
  const crc = Buffer.alloc(4)
  crc.writeUInt32BE(crc32(body), 0)
  return Buffer.concat([length, body, crc])
}

function encodePng(size, pixels) {
  const stride = size * 4
  const raw = Buffer.alloc((stride + 1) * size)
  for (let y = 0; y < size; y += 1) {
    raw[y * (stride + 1)] = 0
    pixels.copy(raw, y * (stride + 1) + 1, y * stride, (y + 1) * stride)
  }
  const header = Buffer.alloc(13)
  header.writeUInt32BE(size, 0)
  header.writeUInt32BE(size, 4)
  header[8] = 8 // bit depth
  header[9] = 6 // RGBA
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', header),
    chunk('IDAT', deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ])
}

const hex = (value) => [
  parseInt(value.slice(1, 3), 16),
  parseInt(value.slice(3, 5), 16),
  parseInt(value.slice(5, 7), 16),
]

const FOREST = hex('#0A241A')
const FOREST_SOFT = hex('#123528')
const LEAF_LIGHT = hex('#8FD183')
const LEAF_DARK = hex('#63BC56')
const VEIN = hex('#DDF3D7')

const LEAF_CENTER_Y = 0.455
const LEAF_RADIUS = 0.269
const LEAF_OFFSET = 0.099
const VEIN_HALF_WIDTH = 0.015

/** Rounded-square background test in normalised 0..1 coordinates. */
function insideRoundedSquare(u, v, radius) {
  const x = Math.min(u, 1 - u)
  const y = Math.min(v, 1 - v)
  if (x >= radius || y >= radius) return true
  return (radius - x) ** 2 + (radius - y) ** 2 <= radius * radius
}

function mix(a, b, t) {
  return [
    Math.round(a[0] + (b[0] - a[0]) * t),
    Math.round(a[1] + (b[1] - a[1]) * t),
    Math.round(a[2] + (b[2] - a[2]) * t),
  ]
}

/** Colour at one sample point. Returns [r, g, b] or null for transparency. */
function sample(u, v, maskable) {
  if (maskable) {
    // Full-bleed background, artwork kept inside the maskable safe zone.
    u = (u - 0.5) / 0.78 + 0.5
    v = (v - 0.5) / 0.78 + 0.5
  } else if (!insideRoundedSquare(u, v, 0.22)) {
    return null
  }

  let color = mix(FOREST, FOREST_SOFT, v)

  const x = u - 0.5
  const y = v - LEAF_CENTER_Y
  const inLeaf =
    Math.hypot(x - LEAF_OFFSET, y) <= LEAF_RADIUS &&
    Math.hypot(x + LEAF_OFFSET, y) <= LEAF_RADIUS

  if (inLeaf) {
    color = x < 0 ? LEAF_LIGHT : LEAF_DARK
    if (Math.abs(x) <= VEIN_HALF_WIDTH && y >= -0.2 && y <= 0.235) color = VEIN
  }

  return color
}

function render(size, { maskable = false } = {}) {
  const samples = 4
  const pixels = Buffer.alloc(size * size * 4)
  for (let py = 0; py < size; py += 1) {
    for (let px = 0; px < size; px += 1) {
      let r = 0
      let g = 0
      let b = 0
      let hits = 0
      for (let sy = 0; sy < samples; sy += 1) {
        for (let sx = 0; sx < samples; sx += 1) {
          const u = (px + (sx + 0.5) / samples) / size
          const v = (py + (sy + 0.5) / samples) / size
          const color = sample(u, v, maskable)
          if (!color) continue
          r += color[0]
          g += color[1]
          b += color[2]
          hits += 1
        }
      }
      const total = samples * samples
      const offset = (py * size + px) * 4
      if (hits) {
        pixels[offset] = Math.round(r / hits)
        pixels[offset + 1] = Math.round(g / hits)
        pixels[offset + 2] = Math.round(b / hits)
        pixels[offset + 3] = Math.round((hits / total) * 255)
      }
    }
  }
  return encodePng(size, pixels)
}

mkdirSync(outputDir, { recursive: true })
const outputs = [
  ['icon-180.png', 180, {}],
  ['icon-192.png', 192, {}],
  ['icon-512.png', 512, {}],
  ['icon-maskable-512.png', 512, { maskable: true }],
]

for (const [name, size, options] of outputs) {
  writeFileSync(join(outputDir, name), render(size, options))
  console.log(`wrote public/icons/${name} (${size}x${size})`)
}
