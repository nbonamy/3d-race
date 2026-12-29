// Run node tools/car-materials.js with cwebp installed. Each 128 px strip wraps once around a
// sidewall. Bake the angular shutter exposure for the moving wheel as well.
import { readFileSync, writeFileSync } from 'node:fs'
import { chromium } from 'playwright'
import { PNG } from 'pngjs'

import { execFileSync } from 'node:child_process'

// Use a single sampler. Rainy street scenes with city lights and water use
// all 15 other fragment texture slots on WebGL2 implementations with 16.
const atlas = new PNG({ width: 2048, height: 3072 })
function fill(top, height, sample) {
  for (let y = 0; y < height; y++) for (let x = 0; x < atlas.width; x++) {
    const i = 4 * ((top + y) * atlas.width + x)
    const grey = sample(x + 0.5, y + 0.5)
    atlas.data.set([Math.round(grey * 0.94), Math.round(grey), Math.round(grey * 1.08), 255], i)
  }
}

// Two over, two under. Each tow has fine longitudinal fibres and rolls under
// the next one at the ends. Offset each row by one to get the diagonal twill.
fill(2048, 1024, (u, v) => {
  const x = u / 2, y = v / 2
  const warp = (Math.floor(x) + Math.floor(y)) % 4 < 2
  const along = warp ? y + Math.floor(x) : x + Math.floor(y)
  const across = warp ? x : y
  const taper = Math.sin(Math.PI * (along % 2) / 2)
  const crown = Math.sin(Math.PI * (across % 1))
  const fibre = 3 * Math.cos(10 * Math.PI * across) + 2 * Math.sin(14 * Math.PI * across)
  return 17 + (warp ? 44 : 26) * taper ** 0.42 * crown ** 0.28 + fibre
})

// Staggered rows of hexagonal openings with a bevel catching light from above.
fill(1536, 512, (u, v) => {
  const pitch = Math.sqrt(3)
  const x = u / 8, y = v / 8
  function cell(dx, dy) {
    const a = Math.abs(dx), b = Math.abs(dy)
    const d = Math.max(a, (a + pitch * b) / 2)
    if (d >= 0.5) return 0
    const light = (a > b * pitch ? 0.55 : dy < 0 ? 1 : 0.2)
    if (d < 0.405) return 6 + 4 * d
    if (d < 0.44) return 13 + 19 * light
    return 32 + light * 43 * (0.50 - d) / 0.06
  }
  const dx = x - Math.round(x), dy = y / pitch - Math.round(y / pitch)
  return Math.max(cell(dx, dy * pitch), cell(0.5 - Math.abs(dx), (dy < 0 ? 0.5 + dy : dy - 0.5) * pitch))
})

const browser = await chromium.launch()
const open = process.argv.includes('--open')
let output = atlas
try {
  const page = await browser.newPage()
  const font = readFileSync(new URL('../node_modules/@fontsource/barlow/files/barlow-latin-900-italic.woff2', import.meta.url)).toString('base64')
  await page.evaluate(async (data) => {
    document.fonts.add(await new FontFace('Barlow', 'url(data:font/woff2;base64,' + data + ')').load())
  }, font)
  if (open) {
    const { formulaTrim } = await import('./formula-trim.js')
    const url = await page.evaluate(formulaTrim)
    const strip = PNG.sync.read(Buffer.from(url.split(',')[1], 'base64'))
    const stride = 2048 * 4
    atlas.data.set(strip.data.subarray(0, 1536 * stride))
    // The open cars use half the twill strip for the four helmet crowns.
    atlas.data.set(strip.data.subarray(1536 * stride), 2048 * stride)
  } else for (const [i, id] of ['amg-gt3', 'gt3-rs', 'tr010'].entries()) {
    const url = await page.evaluate((id) => {
      const canvas = document.createElement('canvas')
      const w = canvas.width = 2048, h = 128
      canvas.height = h * 4
      const c = canvas.getContext('2d')
      const road = id === 'gt3-rs', amg = id === 'amg-gt3'
      const sizes = road ? ['275/35 ZR 20', '335/30 ZR 21'] : amg ? ['325/680-18', '325/705-18'] : ['29/71-18', '34/71-18']
      c.textBaseline = 'middle'
      c.textAlign = 'center'
      function rect(x, y, width, height, ink) {
        c.fillStyle = ink
        c.fillRect(x - width / 2, y - height / 2, width, height)
      }
      function word(text, x, y, width, size, ink) {
        c.save()
        c.translate(x, y)
        c.font = size + 'px Barlow'
        c.scale(width / c.measureText(text).width, 1)
        c.fillStyle = ink
        c.fillText(text, 0, 0)
        c.restore()
      }
      function mould(text, x, y, width, size) {
        word(text, x, y - 2, width, size, '#55565a')
        word(text, x, y + 2, width, size, '#121315')
        word(text, x, y, width, size, '#313336')
      }
      for (let axle = 0; axle < 2; axle++) {
        c.save()
        c.translate(0, axle * h)
        const rubber = c.createLinearGradient(0, 0, 0, h)
        for (const [pos, color] of [[0, '#191a1d'], [0.19, '#303338'], [0.65, '#242529'], [0.93, '#1b1b1d'], [1, '#16181a']]) rubber.addColorStop(pos, color)
        rect(w / 2, h / 2, w, h, rubber)
        for (const y of [16, 22, 30, 94, 103, 107, 111]) {
          rect(1024, y, 2048, 1, '#575957')
          rect(1024, y + 1, 2048, 1, '#141518')
        }
        for (let x = 0; x < w; x += 4) rect(x, 58, 1, 66, '#00000024')
        for (let x = 0; x < w; x += 128) rect(x, 58, 1, 88, '#62605870')
        for (const x of [512, 1536]) {
          mould(sizes[axle], x + 341, 64, 144, 23)
          mould('RADIAL   •   TUBELESS', x + 504, 64, 133, 16)
          if (road) {
            rect(x - 71, 62, 260, 49, '#191c1f')
            word('MICHELIN', x - 71, 63, 239, 42, '#5b5e60')
            mould('PILOT SPORT CUP 2', x + 156, 63, 169, 24)
            mould('N0', x - 289, 62, 36, 22)
          } else if (amg) {
            const gold = '#e9c146'
            if (x === 512) {
              word('PIRELLI', x, 67, 292, 55, gold)
              rect(x, 43, 276, 8, gold)
            } else word('P ZERO', x, 62, 278, 51, gold)
            for (const sign of [-1, 1]) for (let i = 0; i < 3; i++)
              rect(x + sign * (174 + 12 * i), 63, 6, 8, gold)
          } else {
            rect(x, 61, 490, 47, '#dededa')
            rect(x - 112, 61, 267, 47, '#164594')
            rect(x - 235, 61, 18, 47, '#fad33b')
            word('MICHELIN', x - 103, 63, 218, 40, '#f4f4f2')
            word('PILOT SPORT', x + 115, 63, 154, 26, '#101721')
            word('S', x + 218, 63, 18, 29, '#101721')
          }
        }
        c.restore()
      }
      // A circular convolution gives tangential streaks without stretching
      // the moulding radially or smearing the fixed brake hardware.
      for (let i = 0; i <= 160; i++) {
        c.globalAlpha = 1 / (i + 1)
        const dx = i - 80
        for (const shift of [dx, dx < 0 ? dx + w : dx - w])
          c.drawImage(canvas, 0, 0, w, h * 2, shift, h * 2, w, h * 2)
      }
      return canvas.toDataURL()
    }, id)
    const strip = PNG.sync.read(Buffer.from(url.split(',')[1], 'base64'))
    atlas.data.set(strip.data, strip.data.length * i)
  }
  if (!open) {
    output = new PNG({ width: 2048, height: 4096 })
    const { cockpitTrim } = await import('./cockpit-trim.js')
    const url = await page.evaluate(cockpitTrim)
    const panels = PNG.sync.read(Buffer.from(url.split(',')[1], 'base64'))
    output.data.set(panels.data)
    output.data.set(atlas.data, panels.data.length)
  }
  const { handArt } = await import('./hand-art.js')
  const glove = PNG.sync.read(Buffer.from((await page.evaluate(handArt, open)).split(',')[1], 'base64'))
  const width = open ? 1280 : 1848
  const offset = open ? 584 + 2048 * 1280 : 0
  for (let y = 0; y < 256; y++) {
    const row = y * 2048 * 4
    output.data.set(glove.data.subarray(row, row + width * 4), offset * 4 + row)
    output.data.set(glove.data.subarray(row + 1864 * 4, row + 2048 * 4), (open ? 1280 * 2048 * 4 : 0) + row + 1864 * 4)
  }
} finally {
  await browser.close()
}

const packed = execFileSync('cwebp', ['-quiet', ...(open ? ['-q', '91', '-m', '6'] : ['-lossless']), '-o', '-', '--', '-'], {
  input: PNG.sync.write(output, { colorType: 2 }),
  maxBuffer: 8 * 1024 * 1024,
})
writeFileSync(new URL(open ? '../public/open-trim.webp' : '../public/closed-trim.webp', import.meta.url), packed)
