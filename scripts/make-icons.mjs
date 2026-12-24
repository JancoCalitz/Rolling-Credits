// Draws the app icons (dark square, three amber "credits" bars) as PNGs with no dependencies.
// Run: node scripts/make-icons.mjs
import fs from 'node:fs'
import zlib from 'node:zlib'

const BG = [0x12, 0x10, 0x14]
const ACCENT = [0xf2, 0xa5, 0x41]

function crc32(buf) {
  let c, crc = 0xffffffff
  for (let n = 0; n < buf.length; n++) {
    c = (crc ^ buf[n]) & 0xff
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
    crc = (crc >>> 8) ^ c
  }
  return (crc ^ 0xffffffff) >>> 0
}

function chunk(type, data) {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length)
  const td = Buffer.concat([Buffer.from(type), data])
  const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(td))
  return Buffer.concat([len, td, crc])
}

/** Coverage of a rounded rectangle at pixel centre (x, y), with 4x4 supersampling for smooth edges. */
function roundRect(x, y, rx, ry, w, h, r) {
  let hit = 0
  for (let sy = 0; sy < 4; sy++) for (let sx = 0; sx < 4; sx++) {
    const px = x + (sx + 0.5) / 4, py = y + (sy + 0.5) / 4
    if (px < rx || px > rx + w || py < ry || py > ry + h) continue
    const cx = Math.min(Math.max(px, rx + r), rx + w - r)
    const cy = Math.min(Math.max(py, ry + r), ry + h - r)
    if ((px - cx) ** 2 + (py - cy) ** 2 <= r * r) hit++
  }
  return hit / 16
}

function icon(size, { maskable }) {
  const s = size / 64
  // Maskable icons must keep content inside the central 80%; shrink the bars around the centre.
  const k = maskable ? 0.72 : 1
  const bar = (x, y, w, alpha) => ({ x: 32 + (x - 32) * k, y: 32 + (y - 32) * k, w: w * k, h: 5 * k, alpha })
  const bars = [bar(14, 16, 36, 1), bar(18, 28, 28, 0.75), bar(22, 40, 20, 0.5)]
  const rows = []
  for (let y = 0; y < size; y++) {
    const row = Buffer.alloc(1 + size * 4)
    for (let x = 0; x < size; x++) {
      const bgA = maskable ? 1 : roundRect(x, y, 0, 0, size, size, 14 * s)
      let [r, g, b] = BG
      for (const br of bars) {
        const a = roundRect(x, y, br.x * s, br.y * s, br.w * s, br.h * s, (br.h * s) / 2) * br.alpha
        r = r + (ACCENT[0] - r) * a; g = g + (ACCENT[1] - g) * a; b = b + (ACCENT[2] - b) * a
      }
      row.set([Math.round(r), Math.round(g), Math.round(b), Math.round(bgA * 255)], 1 + x * 4)
    }
    rows.push(row)
  }
  const ihdr = Buffer.alloc(13)
  ihdr.writeUInt32BE(size, 0); ihdr.writeUInt32BE(size, 4)
  ihdr[8] = 8; ihdr[9] = 6 // 8-bit RGBA
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', zlib.deflateSync(Buffer.concat(rows))),
    chunk('IEND', Buffer.alloc(0)),
  ])
}

const out = 'public/icons'
fs.mkdirSync(out, { recursive: true })
fs.writeFileSync(`${out}/icon-192.png`, icon(192, { maskable: false }))
fs.writeFileSync(`${out}/icon-512.png`, icon(512, { maskable: false }))
fs.writeFileSync(`${out}/maskable-512.png`, icon(512, { maskable: true }))
fs.writeFileSync(`${out}/apple-touch-icon.png`, icon(180, { maskable: true }))
console.log('icons written to', out)
