// Generates every app icon from the master artwork public/icons/icon.svg.
//   node scripts/make-icons.mjs
// Uses a headless Chromium browser (Edge or Chrome) to draw the SVG at each size.
// Set BROWSER_PATH if yours is somewhere else.
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { execFileSync } from 'node:child_process'
import { fileURLToPath, pathToFileURL } from 'node:url'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const ICONS = path.join(ROOT, 'public', 'icons')
const master = fs.readFileSync(path.join(ICONS, 'icon.svg'), 'utf8').replace(/<!--[\s\S]*?-->\s*/, '')

// Rounded-corner version for "any" icons and the browser tab (transparent outside the corners).
const inner = master.replace(/^<svg[^>]*>/, '').replace(/<\/svg>\s*$/, '')
const rounded = `<svg width="512" height="512" viewBox="0 0 512 512" xmlns="http://www.w3.org/2000/svg"><defs><clipPath id="rc-round"><rect width="512" height="512" rx="112"/></clipPath></defs><g clip-path="url(#rc-round)">${inner}</g></svg>`
// Maskable (Android adaptive): full bleed, artwork scaled into the central safe zone.
const maskable = `<svg width="512" height="512" viewBox="0 0 512 512" xmlns="http://www.w3.org/2000/svg">${inner.replace(/<rect width="512" height="512" fill="url\(#e-bg\)"\/>/, '')}</svg>`
  .replace('<svg width="512" height="512" viewBox="0 0 512 512" xmlns="http://www.w3.org/2000/svg">',
    `<svg width="512" height="512" viewBox="0 0 512 512" xmlns="http://www.w3.org/2000/svg"><rect width="512" height="512" fill="#120f14"/><g transform="translate(256 256) scale(0.86) translate(-256 -256)">`)
  .replace(/<\/svg>$/, '</g></svg>')
  .replace('<g transform', `<rect width="512" height="512" fill="url(#e-bg)"/><g transform`)

const outputs = [
  { file: 'icon-192.png', svg: rounded, size: 192 },
  { file: 'icon-512.png', svg: rounded, size: 512 },
  { file: 'maskable-512.png', svg: maskable, size: 512 },
  { file: 'apple-touch-icon.png', svg: master, size: 180 }, // iOS rounds the corners itself
]

const dataUrl = (svg) => `data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}`
const html = `<!doctype html><html><body><pre id="out"></pre><script>
const jobs = ${JSON.stringify(outputs.map((o) => ({ file: o.file, size: o.size, src: dataUrl(o.svg) })))};
Promise.all(jobs.map((j) => new Promise((resolve, reject) => {
  const img = new Image()
  img.onload = () => {
    const c = document.createElement('canvas'); c.width = c.height = j.size
    const ctx = c.getContext('2d'); ctx.imageSmoothingQuality = 'high'
    ctx.drawImage(img, 0, 0, j.size, j.size)
    resolve({ file: j.file, png: c.toDataURL('image/png') })
  }
  img.onerror = () => reject(new Error('could not load ' + j.file))
  img.src = j.src
}))).then((r) => { document.getElementById('out').textContent = 'RESULT' + JSON.stringify(r) + 'END' })
  .catch((e) => { document.getElementById('out').textContent = 'ERROR' + e.message + 'END' })
</script></body></html>`

const tmp = path.join(os.tmpdir(), `rc-icons-${process.pid}.html`)
fs.writeFileSync(tmp, html)
const browsers = [
  process.env.BROWSER_PATH,
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
].filter(Boolean)
const browser = browsers.find((b) => fs.existsSync(b))
if (!browser) throw new Error('No Chromium browser found. Set BROWSER_PATH.')

const dom = execFileSync(browser, ['--headless=new', '--disable-gpu', '--virtual-time-budget=5000', '--dump-dom', pathToFileURL(tmp).href], { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 })
fs.unlinkSync(tmp)
const match = dom.match(/<pre id="out">RESULT(.*?)END<\/pre>/s)
if (!match) throw new Error(`Rendering failed: ${dom.match(/<pre id="out">ERROR(.*?)END<\/pre>/s)?.[1] ?? 'no output'}`)
for (const { file, png } of JSON.parse(match[1].replace(/&quot;/g, '"').replace(/&amp;/g, '&'))) {
  fs.writeFileSync(path.join(ICONS, file), Buffer.from(png.split(',')[1], 'base64'))
  console.log('wrote', `public/icons/${file}`)
}
fs.writeFileSync(path.join(ROOT, 'public', 'favicon.svg'), rounded + '\n')
console.log('wrote public/favicon.svg')
