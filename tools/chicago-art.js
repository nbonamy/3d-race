// Three repeating Chicago facade sheets and local street/venue signs.
// Alpha is a light mask. Only lit rooms, lettering and neon should glow.
import { writeFileSync } from 'node:fs'
import { chromium } from 'playwright'
import { PNG } from 'pngjs'

function draw() {
  let seed = 1933
  const rand = () => (seed = Math.imul(seed, 16807) >>> 0) / 4294967296
  const pick = (a) => a[Math.floor(rand() * a.length)]
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 2048
  const c = canvas.getContext('2d')
  function rect(x, y, w, h, color) {
    c.fillStyle = color
    c.fillRect(x, y, w, h)
  }
  const shade = (top, bottom, h = 64) => {
    const g = c.createLinearGradient(0, 0, 0, h)
    g.addColorStop(0, top)
    g.addColorStop(1, bottom)
    return g
  }
  for (let tile = 0; tile < 3; tile++) {
    for (let j = 0; j < 16; j++) {
      const office = tile === 0 && rand() < 0.3
      for (let i = 0; i < 16; i++) {
        c.save()
        c.translate((tile % 2) * 1024 + i * 64, Math.floor(tile / 2) * 1024 + j * 64)
        const stone = tile === 1
        const lit = rand() < (office ? 0.64 : stone ? 0.19 : 0.145)
        const dark = '#151d29'
        const window = lit
          ? shade(pick(['#ffebc5', '#fdc989', '#fcdda1', '#fff2d6', '#ffd69e']), '#9c6047')
          : shade(pick(['#64839e', '#50657f', '#566c81', '#385170']), '#19253a')
        if (stone) {
          rect(0, 0, 64, 64, shade('#a4a19c', '#d2c8bc'))
          for (let h = 0; h < 64; h += 9) rect(0, h, 64, 1, '#312a221f')
          rect(9, 8, 46, 50, '#494441')
          rect(11, 12, 42, 44, dark)
          rect(14, 14, 36, 41, window)
          if (rand() < 0.53) rect(14, 14, 36, rand() * 22, '#9d9794')
          for (const x of [14, 46]) rect(x, 14, 4, 41, '#b9b1a582')
          rect(31, 13, 2, 43, dark)
          rect(12, 27, 40, 2, dark)
          rect(6, 56, 52, 4, '#e1d7c6')
          rect(6, 60, 52, 3, '#756a61')
          rect(1, 0, 2, 64, '#efe2ca66')
        } else {
          rect(0, 0, 64, 64, dark)
          rect(1, 3, 62, 49, window)
          if (lit) {
            rect(6, 7, 42, 3, '#fff3d3')
            for (let k = 0; k < 4; k++) rect(rand() * 53, 38 + rand() * 10, rand() * 10 + 3, 12, '#5d3823a1')
          }
          if (rand() < 0.42) rect(2, 3, 60, rand() * 34, '#687784a0')
          for (let k = 1; k < 64; k += 16) {
            rect(k, 0, 2, 54, '#172132')
            rect(k + 1, 0, 1, 54, '#87919b80')
          }
          rect(0, 51, 64, 2, '#141d25')
          rect(0, 53, 64, 8, '#364356')
          rect(0, 61, 64, 2, '#637788')
          if (tile === 2) {
            rect(0, 36, 64, 19, '#25394894')
            rect(0, 35, 64, 2, '#b2c2d3')
            rect(0, 54, 64, 6, '#bac6c8')
            rect(0, 60, 64, 4, '#344259')
            for (const x of [3, 31]) rect(x, 35, 2, 18, '#141e2e')
          }
        }
        c.restore()
      }
    }
  }

  c.translate(1024, 1024)
  c.textAlign = 'center'
  function stars(x) {
    for (let k = 0; k < 4; k++) {
      c.beginPath()
      for (let i = 0; i < 12; i++) {
        const a = i * Math.PI / 6, r = i % 2 ? 10 : 24
        c.lineTo(x + k * 53 + r * Math.sin(a), 64 + r * Math.cos(a))
      }
      c.fillStyle = '#e41b36'
      c.fill()
    }
  }
  const streets = ['E   Balbo Dr', 'S   DuSable Lake Shore Dr', 'E   Roosevelt Rd',
    'S   Columbus Dr', 'S   Michigan Ave', 'E   Jackson Dr']
  for (let row = 0; row < 8; row++) {
    c.save()
    c.translate(0, row * 128)
    if (row === 0) {
      rect(0, 0, 1024, 128, '#f2f4f1')
      for (const y of [15, 96]) rect(0, y, 1024, 17, '#39aada')
      for (const x of [45, 815]) stars(x)
      rect(242, 0, 540, 128, '#111e37')
      c.fillStyle = '#f6f7fa'
      c.font = 'italic 900 92px Arial, sans-serif'
      c.fillText('CHICAGO', 512, 97, 510)
    } else if (row === 1) {
      rect(0, 0, 1024, 128, '#171b28')
      c.font = 'bold 100px Arial, sans-serif'
      c.fillStyle = '#ff4524'
      c.fillText('CONGRESS HOTEL', 512, 100, 991)
    } else {
      for (let j = 0; j < 2; j++) {
        const s = streets[2 * (row - 2) + j] ?? ['E   Ida B Wells Dr', 'E   Congress Plaza Dr',
          'GRANT PARK', 'CHICAGO', 'MICHIGAN AVE', 'LAKE SHORE'][2 * (row - 5) + j]
        rect(j * 512, 0, 512, 128, row < 6 ? '#076142' : '#102340')
        c.lineWidth = 3
        c.strokeStyle = '#e6ebe7'
        c.strokeRect(j * 512 + 8, 8, 496, 112)
        c.fillStyle = '#fbf7f0'
        c.font = 'bold 65px Arial, sans-serif'
        c.fillText(s, j * 512 + 256, 87, 456)
      }
    }
    c.restore()
  }
  return canvas.toDataURL()
}

const browser = await chromium.launch()
try {
  const page = await browser.newPage()
  const data = await page.evaluate(draw)
  const png = PNG.sync.read(Buffer.from(data.split(',')[1], 'base64'))
  for (let i = 0; i < png.data.length; i += 4) {
    const x = (i / 4) % 2048, y = Math.floor(i / 8192)
    const r = png.data[i], b = png.data[i + 2]
    png.data[i + 3] = x >= 1024 && y >= 1024
      ? y < 1152 ? 48 : y < 1280 && r > 179 ? 255 : 42
      : r - b > 31 && r > 157 ? Math.min(204, (r - 157) * 2) : 0
  }
  writeFileSync(new URL('../public/chicago-city.png', import.meta.url),
    PNG.sync.write(png, { filterType: 2, deflateStrategy: 0, deflateLevel: 9 }))
} finally {
  await browser.close()
}
