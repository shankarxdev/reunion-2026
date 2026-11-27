import { inflateSync } from 'node:zlib'
import gifenc from 'gifenc'
import sprites from './countdown-sprites.js'

const { GIFEncoder } = gifenc

const {
  palette: SPRITE_PALETTE,
  digitW: DIGIT_W,
  digitH: DIGIT_H,
  digitGap: DIGIT_GAP = 4,
  labelW: LABEL_W,
  labelH: LABEL_H,
  digits: DIGIT_B64,
  labels: LABEL_B64,
  gifWidth = 984,
  gifHeight = 272,
  cornerRadius = 40,
  displayWidth = 492,
  displayHeight = 136,
} = sprites

export const PALETTE = SPRITE_PALETTE.map((rgb) => [...rgb])

const BG = 0
const GOLD = 2
const PANEL = 4
const DIV = 5
const BORDER_SOFT = PALETTE.length - 1

const CORNER_RADIUS = cornerRadius

/** Intrinsic GIF pixel size (2× for sharper downscale in mail clients). */
export const GIF_WIDTH = gifWidth
export const GIF_HEIGHT = gifHeight
/** Layout size used in email `<img width/height>` / CSS max-width. */
export const DISPLAY_WIDTH = displayWidth
export const DISPLAY_HEIGHT = displayHeight
export const FRAME_COUNT = 60
export const FRAME_DELAY_MS = 1000

const digitCache = Object.create(null)
const labelCache = Object.create(null)

function inflateSprite(b64) {
  return inflateSync(Buffer.from(b64, 'base64'))
}

function getDigit(ch) {
  if (!digitCache[ch]) digitCache[ch] = inflateSprite(DIGIT_B64[ch])
  return digitCache[ch]
}

function getLabel(word) {
  if (!labelCache[word]) labelCache[word] = inflateSprite(LABEL_B64[word])
  return labelCache[word]
}

function pad2(n) {
  return String(Math.max(0, Math.floor(n))).padStart(2, '0')
}

export function formatRemaining(ms) {
  const totalSec = Math.max(0, Math.floor(ms / 1000))
  if (ms <= 0) {
    return { expired: true, days: 0, hours: 0, minutes: 0, seconds: 0 }
  }
  return {
    expired: false,
    days: Math.floor(totalSec / 86400),
    hours: Math.floor((totalSec % 86400) / 3600),
    minutes: Math.floor((totalSec % 3600) / 60),
    seconds: totalSec % 60,
  }
}

function fillRect(buf, width, height, x0, y0, w, h, color) {
  const x1 = Math.min(width, x0 + w)
  const y1 = Math.min(height, y0 + h)
  for (let y = Math.max(0, y0); y < y1; y++) {
    const row = y * width
    for (let x = Math.max(0, x0); x < x1; x++) buf[row + x] = color
  }
}

function blitIndexed(buf, width, height, sprite, sw, sh, ox, oy) {
  for (let y = 0; y < sh; y++) {
    const dy = oy + y
    if (dy < 0 || dy >= height) continue
    const srcRow = y * sw
    const dstRow = dy * width
    for (let x = 0; x < sw; x++) {
      const dx = ox + x
      if (dx < 0 || dx >= width) continue
      const color = sprite[srcRow + x]
      if (color === PANEL) continue
      buf[dstRow + dx] = color
    }
  }
}

function drawPair(buf, width, height, text, cx, oy) {
  const pairW = 2 * DIGIT_W + DIGIT_GAP
  let x = cx - Math.floor(pairW / 2)
  for (const ch of text) {
    blitIndexed(buf, width, height, getDigit(ch), DIGIT_W, DIGIT_H, x, oy)
    x += DIGIT_W + DIGIT_GAP
  }
}

function drawLabel(buf, width, height, word, cx, oy) {
  blitIndexed(buf, width, height, getLabel(word), LABEL_W, LABEL_H, cx - Math.floor(LABEL_W / 2), oy)
}

function inRoundedRect(x, y, w, h, r) {
  if (x >= r && x < w - r) return y >= 0 && y < h
  if (y >= r && y < h - r) return x >= 0 && x < w
  const cx = x < r ? r : w - 1 - r
  const cy = y < r ? r : h - 1 - r
  const dx = x - cx
  const dy = y - cy
  return dx * dx + dy * dy <= r * r
}

function applyRoundedCard(buf, width, height, radius) {
  const r = radius
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (!inRoundedRect(x, y, width, height, r)) {
        buf[y * width + x] = BG
        continue
      }
      const inCorner =
        (x < r && y < r) ||
        (x >= width - r && y < r) ||
        (x < r && y >= height - r) ||
        (x >= width - r && y >= height - r)
      if (!inCorner) continue
      const cx = x < r ? r : width - 1 - r
      const cy = y < r ? r : height - 1 - r
      const dist = Math.sqrt((x - cx) * (x - cx) + (y - cy) * (y - cy))
      if (dist > r - 0.35) buf[y * width + x] = BG
      else if (dist > r - 1.6) buf[y * width + x] = BORDER_SOFT
    }
  }
}

function renderFrame(remainingMs) {
  const width = GIF_WIDTH
  const height = GIF_HEIGHT
  const buf = new Uint8Array(width * height)
  buf.fill(PANEL)

  const parts = formatRemaining(remainingMs)
  const digitY = 32
  const labelY = digitY + DIGIT_H + 12
  const colW = Math.floor(width / 4)

  if (parts.expired) {
    drawLabel(buf, width, height, 'ITS TONIGHT', Math.floor(width / 2), Math.floor((height - LABEL_H) / 2))
  } else {
    const values = [pad2(parts.days), pad2(parts.hours), pad2(parts.minutes), pad2(parts.seconds)]
    const labels = ['DAYS', 'HOURS', 'MINS', 'SECS']

    for (let i = 0; i < 4; i++) {
      // Equal 4-col grid (mirrors site `grid grid-cols-4`)
      const cx = Math.floor(colW * i + colW / 2)
      if (i > 0) fillRect(buf, width, height, colW * i, 36, 1, height - 72, DIV)
      drawPair(buf, width, height, values[i], cx, digitY)
      drawLabel(buf, width, height, labels[i], cx, labelY)
    }
  }

  applyRoundedCard(buf, width, height, CORNER_RADIUS)
  fillRect(buf, width, height, CORNER_RADIUS, 0, width - CORNER_RADIUS * 2, 2, GOLD)

  return buf
}

/**
 * 60-frame animated countdown GIF (1 fps, infinite loop).
 * @param {number} targetMs
 * @param {number} [nowMs]
 * @returns {Uint8Array}
 */
export function encodeCountdownGif(targetMs, nowMs = Date.now()) {
  const gif = GIFEncoder()
  const width = GIF_WIDTH
  const height = GIF_HEIGHT

  for (let i = 0; i < FRAME_COUNT; i++) {
    const remaining = targetMs - (nowMs + i * 1000)
    const index = renderFrame(remaining)
    const opts =
      i === 0
        ? { palette: PALETTE, delay: FRAME_DELAY_MS, repeat: 0 }
        : { delay: FRAME_DELAY_MS }
    gif.writeFrame(index, width, height, opts)
  }

  gif.finish()
  return gif.bytes()
}
