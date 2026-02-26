/**
 * Generates PNG app icons using only Node.js built-ins.
 * No extra npm packages required — output is written straight to public/.
 *
 * Design: accent-green background with a centred white cross (+),
 * evoking a map marker / grid intersection — appropriate for a field app.
 *
 * Run with:  node scripts/gen-icons.mjs
 */

import { deflateSync } from 'zlib'
import { writeFileSync } from 'fs'

// ── PNG primitives ─────────────────────────────────────────────────

function uint32BE(n) {
  const b = Buffer.alloc(4)
  b.writeUInt32BE(n, 0)
  return b
}

function pngCRC(data) {
  let crc = 0xFFFFFFFF
  for (const byte of data) {
    crc ^= byte
    for (let i = 0; i < 8; i++) {
      crc = (crc & 1) ? (crc >>> 1) ^ 0xEDB88320 : crc >>> 1
    }
  }
  return (crc ^ 0xFFFFFFFF) >>> 0
}

function pngChunk(type, data) {
  const typeBytes = Buffer.from(type, 'ascii')
  const crcInput  = Buffer.concat([typeBytes, data])
  return Buffer.concat([uint32BE(data.length), typeBytes, data, uint32BE(pngCRC(crcInput))])
}

// ── Icon renderer ──────────────────────────────────────────────────

function makeIcon(size) {
  const BG = [0x3A, 0x6B, 0x4F]  // --accent  #3A6B4F
  const FG = [0xFF, 0xFF, 0xFF]  // white

  const cx = Math.floor(size / 2)
  const cy = Math.floor(size / 2)
  const armLen   = Math.round(size * 0.26)  // half-length of each arm
  const armThick = Math.max(3, Math.round(size * 0.065))  // half-thickness

  const rowStride = 1 + size * 3   // PNG filter byte + RGB per pixel
  const raw = Buffer.alloc(size * rowStride)

  for (let row = 0; row < size; row++) {
    raw[row * rowStride] = 0  // filter type: None
    for (let col = 0; col < size; col++) {
      const dx = Math.abs(col - cx)
      const dy = Math.abs(row - cy)
      const inCross = (dx <= armLen && dy <= armThick) || (dy <= armLen && dx <= armThick)
      const [r, g, b] = inCross ? FG : BG
      const off = row * rowStride + 1 + col * 3
      raw[off] = r; raw[off + 1] = g; raw[off + 2] = b
    }
  }

  const sig      = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])
  const ihdrData = Buffer.concat([uint32BE(size), uint32BE(size), Buffer.from([8, 2, 0, 0, 0])])

  return Buffer.concat([
    sig,
    pngChunk('IHDR', ihdrData),
    pngChunk('IDAT', deflateSync(raw)),
    pngChunk('IEND', Buffer.alloc(0)),
  ])
}

// ── Generate files ─────────────────────────────────────────────────

const targets = [
  ['public/pwa-192x192.png',       192],
  ['public/pwa-512x512.png',       512],
  ['public/apple-touch-icon.png',  180],
]

for (const [path, size] of targets) {
  writeFileSync(path, makeIcon(size))
  console.log(`  ✓  ${path}  (${size}×${size})`)
}
