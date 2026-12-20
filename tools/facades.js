// RGB artwork with a separate emission mask in alpha. The first three
// quadrants are recessed balconies, shuttered windows and glass curtain wall.
import { chromium } from 'playwright'
import { PNG } from 'pngjs'
import { writeFileSync } from 'node:fs'

function paint() {
  let seed = 547
  const rand = () => (seed = Math.imul(seed, 16807) >>> 0) / 4294967296
  const pick = (a) => a[Math.floor(rand() * a.length)]
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 2048
  const c = canvas.getContext('2d')
  const rect = (x, y, w, h, color) => {
    c.fillStyle = color
    c.fillRect(x, y, w, h)
  }
  const dark = '#151e2c',
    white = '#e5ded2',
    metal = '#5b6470'
  const panes = ['#2a3e52', '#384958', '#374256', '#202934', '#172633', '#526274']
  const lamp = ['#ffd598', '#ffbb77', '#ffeec5', '#ffdb95']
  for (let id = 0; id < 3; id++) {
    for (let i = 0; i < 64; i++) {
      c.save()
      c.translate((id % 2) * 1024 + (i % 8) * 128, Math.floor(id / 2) * 1024 + Math.floor(i / 8) * 128)
      const lit = rand() < 0.19
      rect(0, 0, 128, 128, id === 1 ? '#e1ddda' : '#9f9b9b')
      const w = id === 1 ? 52 : 116,
        x = (128 - w) / 2
      rect(x - 3, 10, w + 6, 103, dark)
      const g = c.createLinearGradient(0, 12, 0, 112)
      g.addColorStop(0, lit ? pick(lamp) : pick(panes))
      g.addColorStop(1, lit ? '#cd8157' : dark)
      rect(x, 16, w, 91, g)
      if (id === 1) {
        const trim = pick(['#3f574c', '#646c73', '#494653'])
        for (const a of [9, 92]) {
          rect(a, 10, 26, 94, trim)
          for (let j = 12; j < 101; j += 5) rect(a + 2, j, 22, 2, '#14152188')
        }
        rect(32, 105, 64, 5, white)
        rect(x, 47, w, 3, white)
      }
      if (rand() < 0.6) {
        const curtain = lit ? '#a047275e' : '#d0cdc575'
        const end = x + rand() * w * 0.45
        for (let j = x; j < end; j += 4) rect(j, 16, 2 + rand() * 2, 89, curtain)
      }
      if (rand() < 0.45) rect(x, 16, w, rand() * 42, '#797579')
      for (let j = 1; j <= (id === 1 ? 1 : 3); j++)
        rect(x + (j * w) / (id === 1 ? 2 : 4), 14, 3, 95, id === 1 ? white : metal)
      if (id === 0) {
        rect(0, 81, 128, 36, '#1a283a9a')
        for (let j = 2; j < 128; j += 10) rect(j, 80, 2, 35, metal)
        rect(0, 79, 128, 3, white)
        rect(0, 114, 128, 10, white)
        if (rand() < 0.29) {
          rect(10, 77, 43, 9, '#89504a')
          for (let n = 0; n < 34; n++)
            rect(10 + rand() * 39, 67 + rand() * 10, 5, 7, pick(['#526131', '#1c4021', '#b2444f']))
        }
        if (rand() < 0.42) {
          const shade = pick(['#29686b', '#975143', '#e9d8b7'])
          rect(1, 0, 126, 24, shade)
          for (let k = 4; k < 126; k += 12) rect(k, 0, 4, 24, '#ffffff60')
          rect(1, 24, 126, 5, dark)
        }
      }
      if (id === 2) {
        rect(0, 0, 128, 12, metal)
        rect(0, 106, 128, 22, dark)
        rect(0, 110, 128, 2, white)
      }
      rect(0, 0, 128, 7, '#15193166')
      c.restore()
    }
  }
  // Banked crowd, individual seats and spectators in rain gear.
  c.translate(1024, 1024)
  rect(0, 0, 1024, 1024, dark)
  for (let row = 0; row < 12; row++) {
    const y = row * 85
    rect(0, y + 72, 1024, 5, metal)
    for (let seat = 0; seat < 24; seat++) {
      const x = seat * 42.65 + rand() * 7
      rect(x + 2, y + 22, 37, 44, '#81393e')
      if (rand() < 0.1) continue
      const color = pick([
        '#aa2830',
        '#e0e0df',
        '#324356',
        '#c03539',
        '#e1b044',
        '#516178',
        '#283854',
        '#676763',
        '#202434',
      ])
      c.fillStyle = color
      c.beginPath()
      c.roundRect(x + 4, y + 24, 33, 40, 9)
      c.fill()
      rect(x + 11, y + 10, 18, 19, pick(['#a66c51', '#e4ba8a', '#9d735e']))
      rect(x + 9, y + 6, 22, 11, rand() < 0.46 ? color : dark)
      rect(x + 7, y + 49, 27, 19, '#1017229a')
      for (const k of [6, 23]) rect(x + k, y + 59, 10, 22, dark)
    }
  }
  return canvas.toDataURL()
}
const browser = await chromium.launch()
try {
  const page = await browser.newPage()
  const data = await page.evaluate(paint)
  const png = PNG.sync.read(Buffer.from(data.split(',')[1], 'base64'))
  for (let i = 0; i < png.data.length; i += 4) {
    const x = (i / 4) % 2048,
      y = Math.floor(i / 8192)
    const r = png.data[i],
      g = png.data[i + 1],
      b = png.data[i + 2]
    png.data[i + 3] =
      x >= 1024 && y >= 1024 ? 0 : r > 190 && r - b > 45 && g > 115 ? Math.min(255, (r - 180) * 3) : 0
  }
  writeFileSync(new URL('../public/facades.png', import.meta.url), PNG.sync.write(png))
} finally {
  await browser.close()
}
