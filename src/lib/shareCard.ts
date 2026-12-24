import type { Game } from '../types'
import type { YearReview } from './review'
import { sizedCover } from '../data/autoCover'
import { formatGameDate } from './dates'
import { formatHours } from './hours'
import { hue } from '../components/Cover'

const W = 1080
const H = 1350
const FONT = 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif'
const ACCENT = '#f2a541'
const GOLD = '#e9c46a'

function loadImage(url: string | null): Promise<HTMLImageElement | null> {
  if (!url) return Promise.resolve(null)
  return new Promise((resolve) => {
    const img = new Image()
    img.crossOrigin = 'anonymous' // RAWG sends Access-Control-Allow-Origin: *
    img.onload = () => resolve(img)
    img.onerror = () => resolve(null)
    img.src = sizedCover(url, 640)
  })
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath()
  ctx.moveTo(x + r, y)
  ctx.arcTo(x + w, y, x + w, y + h, r)
  ctx.arcTo(x + w, y + h, x, y + h, r)
  ctx.arcTo(x, y + h, x, y, r)
  ctx.arcTo(x, y, x + w, y, r)
  ctx.closePath()
}

/** Draw an image cropped to fill a box (like object-fit: cover). */
function drawCover(ctx: CanvasRenderingContext2D, img: HTMLImageElement, x: number, y: number, w: number, h: number) {
  const scale = Math.max(w / img.width, h / img.height)
  const sw = w / scale
  const sh = h / scale
  ctx.drawImage(img, (img.width - sw) / 2, (img.height - sh) / 2, sw, sh, x, y, w, h)
}

/** Blurred backdrop: shrink the image to a few pixels and scale it back up (works in every browser). */
function backdrop(ctx: CanvasRenderingContext2D, img: HTMLImageElement | null, title: string) {
  if (img) {
    const small = document.createElement('canvas')
    small.width = 18
    small.height = 22
    const s = small.getContext('2d')!
    drawCover(s, img, 0, 0, small.width, small.height)
    ctx.imageSmoothingEnabled = true
    ctx.imageSmoothingQuality = 'high'
    ctx.drawImage(small, -60, -60, W + 120, H + 120)
  } else {
    const h = hue(title)
    const g = ctx.createLinearGradient(0, 0, W, H)
    g.addColorStop(0, `hsl(${h} 35% 26%)`)
    g.addColorStop(1, `hsl(${(h + 40) % 360} 30% 10%)`)
    ctx.fillStyle = g
    ctx.fillRect(0, 0, W, H)
  }
  const shade = ctx.createLinearGradient(0, 0, 0, H)
  shade.addColorStop(0, 'rgba(10,9,12,0.35)')
  shade.addColorStop(0.55, 'rgba(10,9,12,0.65)')
  shade.addColorStop(1, 'rgba(10,9,12,0.95)')
  ctx.fillStyle = shade
  ctx.fillRect(0, 0, W, H)
}

/** A cover with rounded corners and a shadow, or a title card when there is no image. */
function coverBox(ctx: CanvasRenderingContext2D, img: HTMLImageElement | null, title: string, x: number, y: number, w: number, h: number, gold = false) {
  ctx.save()
  ctx.shadowColor = gold ? 'rgba(233,196,106,0.55)' : 'rgba(0,0,0,0.6)'
  ctx.shadowBlur = gold ? 60 : 50
  ctx.shadowOffsetY = gold ? 0 : 20
  roundRect(ctx, x, y, w, h, 24)
  ctx.fillStyle = '#1c191f'
  ctx.fill()
  ctx.restore()
  ctx.save()
  roundRect(ctx, x, y, w, h, 24)
  ctx.clip()
  if (img) drawCover(ctx, img, x, y, w, h)
  else {
    const hh = hue(title)
    const g = ctx.createLinearGradient(x, y, x + w, y + h)
    g.addColorStop(0, `hsl(${hh} 35% 30%)`)
    g.addColorStop(1, `hsl(${(hh + 40) % 360} 30% 14%)`)
    ctx.fillStyle = g
    ctx.fillRect(x, y, w, h)
    ctx.fillStyle = '#fff'
    ctx.font = `800 ${Math.round(w / 9)}px ${FONT}`
    ctx.textAlign = 'left'
    wrap(ctx, title, x + w * 0.08, y + h * 0.78, w * 0.84, Math.round(w / 8), 3)
  }
  ctx.restore()
  if (gold) {
    roundRect(ctx, x, y, w, h, 24)
    ctx.lineWidth = 6
    ctx.strokeStyle = GOLD
    ctx.stroke()
  }
}

/** Write text over up to maxLines lines, centred on x unless textAlign says otherwise. Returns the y after the text. */
function wrap(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, maxW: number, lineH: number, maxLines: number): number {
  const words = text.split(/\s+/)
  const lines: string[] = []
  let line = ''
  for (const word of words) {
    const test = line ? `${line} ${word}` : word
    if (ctx.measureText(test).width > maxW && line) { lines.push(line); line = word } else line = test
  }
  if (line) lines.push(line)
  if (lines.length > maxLines) {
    lines.length = maxLines
    let last = lines[maxLines - 1]
    while (ctx.measureText(`${last}…`).width > maxW && last.length) last = last.slice(0, -1)
    lines[maxLines - 1] = `${last}…`
  }
  lines.forEach((l, i) => ctx.fillText(l, x, y + i * lineH))
  return y + lines.length * lineH
}

function footer(ctx: CanvasRenderingContext2D) {
  ctx.textAlign = 'center'
  ctx.font = `800 40px ${FONT}`
  const a = 'Rolling '
  const b = 'Credits'
  const total = ctx.measureText(a + b).width
  const start = W / 2 - total / 2
  ctx.textAlign = 'left'
  ctx.fillStyle = '#f1ede8'
  ctx.fillText(a, start, H - 92)
  ctx.fillStyle = ACCENT
  ctx.fillText(b, start + ctx.measureText(a).width, H - 92)
  ctx.textAlign = 'center'
  ctx.fillStyle = 'rgba(241,237,232,0.5)'
  ctx.font = `400 24px ${FONT}`
  ctx.fillText('Cover art from rawg.io', W / 2, H - 52)
}

function newCanvas(): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas')
  canvas.width = W
  canvas.height = H
  return [canvas, canvas.getContext('2d')!]
}

function toBlob(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('Could not create image'))), 'image/png'))
}

export async function gameCard(game: Game): Promise<Blob> {
  const [canvas, ctx] = newCanvas()
  const img = await loadImage(game.cover_url)
  backdrop(ctx, img, game.title)

  const cw = 500
  const ch = 667
  const cx = (W - cw) / 2
  const cy = 110
  coverBox(ctx, img, game.title, cx, cy, cw, ch, game.fun_rating === 10)

  if (game.status === 'finished') {
    ctx.save()
    ctx.translate(cx + cw - 40, cy + ch - 60)
    ctx.rotate((-14 * Math.PI) / 180)
    ctx.font = `900 48px ${FONT}`
    const label = 'COMPLETED'
    const tw = ctx.measureText(label).width
    roundRect(ctx, -tw / 2 - 26, -42, tw + 52, 76, 12)
    ctx.fillStyle = 'rgba(18,16,20,0.75)'
    ctx.fill()
    ctx.lineWidth = 6
    ctx.strokeStyle = ACCENT
    ctx.stroke()
    ctx.fillStyle = ACCENT
    ctx.textAlign = 'center'
    ctx.fillText(label, 0, 14)
    ctx.restore()
  }

  ctx.textAlign = 'center'
  ctx.fillStyle = '#ffffff'
  ctx.font = `800 68px ${FONT}`
  let y = wrap(ctx, game.title, W / 2, 880, W - 160, 78, 2)

  const stats = [game.fun_rating != null && `★ ${game.fun_rating} / 10`, game.hours != null && formatHours(game.hours)].filter(Boolean).join('   ·   ')
  if (stats) {
    ctx.fillStyle = ACCENT
    ctx.font = `700 48px ${FONT}`
    ctx.fillText(stats, W / 2, y + 30)
    y += 80
  }
  const dates = [formatGameDate(game.started_on, game.started_precision), formatGameDate(game.finished_on, game.finished_precision)]
    .filter(Boolean)
    .join(' – ')
  if (dates) {
    ctx.fillStyle = 'rgba(241,237,232,0.7)'
    ctx.font = `400 34px ${FONT}`
    ctx.fillText(dates, W / 2, y + 20)
  }
  footer(ctx)
  return toBlob(canvas)
}

export async function yearCard(r: YearReview): Promise<Blob> {
  const [canvas, ctx] = newCanvas()
  const featured = r.top ?? r.games[0]
  const others = r.ranked.filter((g) => g.id !== featured?.id).slice(0, 5)
  const [topImg, ...otherImgs] = await Promise.all([featured, ...others].map((g) => loadImage(g?.cover_url ?? null)))
  backdrop(ctx, topImg, featured?.title ?? String(r.year))

  ctx.textAlign = 'center'
  ctx.fillStyle = 'rgba(241,237,232,0.8)'
  ctx.font = `600 32px ${FONT}`
  ctx.fillText('M Y   Y E A R   I N   G A M E S', W / 2, 120)
  ctx.fillStyle = '#ffffff'
  ctx.font = `900 220px ${FONT}`
  ctx.fillText(String(r.year), W / 2, 330)

  const stats = [
    `${r.games.length} ${r.games.length === 1 ? 'game' : 'games'}`,
    r.hours > 0 && `${Math.round(r.hours)} hours`,
    r.averageRating != null && `★ ${r.averageRating} avg`,
  ].filter(Boolean).join('   ·   ')
  ctx.fillStyle = ACCENT
  ctx.font = `700 46px ${FONT}`
  ctx.fillText(stats, W / 2, 420)

  if (featured) {
    const cw = 300
    const ch = 400
    const cx = (W - cw) / 2
    coverBox(ctx, topImg, featured.title, cx, 475, cw, ch, featured.fun_rating === 10)
    ctx.fillStyle = 'rgba(241,237,232,0.75)'
    ctx.font = `600 28px ${FONT}`
    ctx.fillText(r.top ? 'G A M E   O F   T H E   Y E A R' : 'F I R S T   F I N I S H E D', W / 2, 925)
    ctx.fillStyle = '#ffffff'
    ctx.font = `800 48px ${FONT}`
    wrap(ctx, featured.title, W / 2, 982, W - 200, 56, 1)
  }

  if (others.length) {
    const tw = 108
    const th = 144
    const gap = 22
    const total = others.length * tw + (others.length - 1) * gap
    others.forEach((g, i) => coverBox(ctx, otherImgs[i], g.title, (W - total) / 2 + i * (tw + gap), 1035, tw, th, g.fun_rating === 10))
  }
  footer(ctx)
  return toBlob(canvas)
}

/** Open the phone's share menu with the image, or download it where sharing files is not supported. */
export async function shareImage(blob: Blob, filename: string, title: string): Promise<'shared' | 'downloaded' | 'cancelled'> {
  const file = new File([blob], filename, { type: 'image/png' })
  if (navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title })
      return 'shared'
    } catch (e) {
      if ((e as Error).name === 'AbortError') return 'cancelled'
    }
  }
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 5000)
  return 'downloaded'
}

export function slug(text: string): string {
  return text.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'game'
}
