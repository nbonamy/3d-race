// Bake a repeating 10 x 18 m patch of crushed granite. Big stones cast a
// short warm shadow into the fines. Tracks follow the road mesh's UVs.
import { writeFile } from 'node:fs/promises'
import { chromium } from 'playwright'

const browser = await chromium.launch()
try {
  const page = await browser.newPage()
  const data = await page.evaluate(() => {
    const w = 1024, h = 2048
    const canvas = document.createElement('canvas')
    canvas.width = w
    canvas.height = h
    const c = canvas.getContext('2d')
    let state = 9631
    const noise = () => (state = Math.imul(state, 48271) >>> 0) / 4294967296
    const stone = c.createImageData(w, h)
    const levels = new Float32Array(w * h)
    const lerp = (a, b, t) => a + (b - a) * t
    function grain(nx, ny, energy) {
      const field = Float32Array.from({ length: nx * ny }, () => (noise() - .5) * 2 * energy)
      for (let j = 0; j < h; j++) {
        const y = j * ny / h, top = Math.floor(y) * nx, bottom = (top + nx) % field.length
        const v = y % 1
        for (let i = 0; i < w; i++) {
          const x = i * nx / w, a = Math.floor(x), b = (a + 1) % nx
          levels[j * w + i] += lerp(lerp(field[top + a], field[top + b], x % 1),
            lerp(field[bottom + a], field[bottom + b], x % 1), v)
        }
      }
    }
    for (const [nx, ny, amp] of [[6, 8, 8], [12, 16, 8], [39, 72, 10], [126, 201, 12],
      [215, 8, 9], [421, 22, 6], [370, 625, 14], [825, 1300, 27]]) grain(nx, ny, amp)
    const packed = x => Math.exp(-(((Math.abs(x / w - .5) - .079) / .037) ** 2))
    for (let i = 0; i < w * h; i++) {
      const rut = packed(i % w)
      const n = levels[i] * (1 - .2 * rut) + (noise() - .5) * 46 - 13 * rut
      stone.data.set([171 + n, 143 + n * .956, 115 + n * .898, 255], i * 4)
    }
    c.putImageData(stone, 0, 0)
    for (let i = 0; i < 114000; i++) {
      const x = noise() * w, y = noise() * h
      if (noise() < .59 * packed(x)) continue
      const size = (.4 + noise() ** 3 * 1.91) * (1 - .25 * packed(x))
      const p = new Path2D()
      for (let k = 0; k < 5; k++) {
        const a = k * 1.257, r = size * (.56 + noise() * .67)
        p.lineTo(x + Math.sin(a) * r, y + Math.cos(a) * r)
      }
      p.closePath()
      c.fillStyle = 'rgba(53,34,32,.51)'
      c.fill(p)
      c.translate(-size * .24, -size * .53)
      c.fillStyle = ['#c5af97', '#836d62', '#a0988b', '#928176', '#d2bc9e', '#696060'][Math.floor(noise() * 6)]
      c.fill(p)
      c.resetTransform()
    }
    return canvas.toDataURL('image/webp', .92).split(',')[1]
  })
  await writeFile('public/gravel.webp', Buffer.from(data, 'base64'))
} finally {
  await browser.close()
}
