// Minimal PNG generator (no native deps) for the extension's icons.
// Produces a solid rounded square with a subtle inner glyph area.
import { writeFileSync, mkdirSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import zlib from 'node:zlib'

const __dirname = dirname(fileURLToPath(import.meta.url))
const outDir = resolve(__dirname, '..', 'public', 'icons')

function crc32(buf) {
  let table = crc32.table
  if (!table) {
    table = Array(256)
    for (let n = 0; n < 256; n++) {
      let c = n
      for (let k = 0; k < 8; k++) {
        c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
      }
      table[n] = c >>> 0
    }
    crc32.table = table
  }
  let crc = 0xffffffff
  for (let i = 0; i < buf.length; i++) {
    crc = table[(crc ^ buf[i]) & 0xff] ^ (crc >>> 8)
  }
  return (crc ^ 0xffffffff) >>> 0
}

function chunk(type, data) {
  const len = Buffer.alloc(4)
  len.writeUInt32BE(data.length, 0)
  const typeBuf = Buffer.from(type, 'ascii')
  const crcBuf = Buffer.alloc(4)
  crcBuf.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0)
  return Buffer.concat([len, typeBuf, data, crcBuf])
}

function makePng(size, { r, g, b }) {
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])
  const ihdr = Buffer.alloc(13)
  ihdr.writeUInt32BE(size, 0)
  ihdr.writeUInt32BE(size, 4)
  ihdr[8] = 8 // bit depth
  ihdr[9] = 6 // color type RGBA
  ihdr[10] = 0
  ihdr[11] = 0
  ihdr[12] = 0

  const radius = Math.round(size * 0.22)
  const cx = size / 2
  const cy = size / 2

  const raw = Buffer.alloc(size * (size * 4 + 1))
  for (let y = 0; y < size; y++) {
    raw[y * (size * 4 + 1)] = 0 // filter byte
    for (let x = 0; x < size; x++) {
      // rounded-square mask
      const dx = Math.min(x, size - 1 - x)
      const dy = Math.min(y, size - 1 - y)
      const insideCorner = dx < radius && dy < radius
      const inCorner =
        insideCorner &&
        Math.hypot(radius - dx, radius - dy) > radius
      let alpha = 255
      if (inCorner) alpha = 0

      // draw a simple "文" glyph-ish white mark in the center
      const relX = x - cx
      const relY = y - cy
      const onMark =
        size >= 32 &&
        (Math.abs(relY) < size * 0.04 && Math.abs(relX) < size * 0.28) || // horizontal bar
        (Math.abs(relX) < size * 0.04 && Math.abs(relY) < size * 0.22) // vertical bar
      const rr = onMark ? 255 : r
      const gg = onMark ? 255 : g
      const bb = onMark ? 255 : b
      const off = y * (size * 4 + 1) + 1 + x * 4
      raw[off] = rr
      raw[off + 1] = gg
      raw[off + 2] = bb
      raw[off + 3] = alpha
    }
  }

  const idat = zlib.deflateSync(raw)
  return Buffer.concat([
    sig,
    chunk('IHDR', ihdr),
    chunk('IDAT', idat),
    chunk('IEND', Buffer.alloc(0)),
  ])
}

mkdirSync(outDir, { recursive: true })
const green = { r: 0x07, g: 0xc1, b: 0x60 }
for (const size of [16, 32, 48, 128]) {
  const png = makePng(size, green)
  writeFileSync(resolve(outDir, `icon-${size}.png`), png)
  console.log(`wrote icon-${size}.png (${png.length} bytes)`)
}
