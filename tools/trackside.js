// Bake eight rows of seated or cheering fans, wire mesh and printed vinyl.
// Run node tools/trackside.js. Alpha carries coverage across all mip levels.
import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { chromium } from 'playwright'
import { PNG } from 'pngjs'

function paint() {
  let seed = 127
  const rand = () => (seed = Math.imul(48271, seed) >>> 0) / 4294967296
  const pick = (a) => a[Math.floor(rand() * a.length)]
  const canvas = document.createElement('canvas')
  canvas.width = 2048
  canvas.height = 1536
  const c = canvas.getContext('2d')
  const night = '#111926',
    chalk = '#f2eff0'
  const shirts = [
    '#ea2020',
    '#bd1b12',
    '#e12c2e',
    '#b51218',
    '#e22410',
    '#f45435',
    '#ffbf1b',
    '#f9f8ed',
    '#203550',
    '#0c1826',
    '#385377',
    '#f8f6df',
    '#232730',
    '#202932',
    '#21a2c6',
    '#fe7624',
  ]
  const skin = ['#97634e', '#d59774', '#f9c097', '#efb993', '#c78962', '#815444']
  const hair = ['#2b2021', '#241f24', '#624430', '#3c3028', '#a77f59', '#cfb395']
  function oval(x, y, w, h, fill) {
    c.fillStyle = fill
    c.beginPath()
    c.ellipse(x, y, w, h, 0, 0, Math.PI * 2)
    c.fill()
  }
  function line(color, width, ...pairs) {
    c.beginPath()
    c.strokeStyle = color
    c.lineWidth = width
    for (let i = 0; i < pairs.length; i += 2) c.lineTo(pairs[i], pairs[i + 1])
    c.stroke()
  }
  function gradient(x, y, w, h, ...stops) {
    const g = c.createLinearGradient(x, y, x + w, y + h)
    stops.forEach(([t, color]) => g.addColorStop(t, color))
    return g
  }
  c.lineCap = c.lineJoin = 'round'
  for (let row = 0; row < 8; row++)
    for (let seat = 0; seat < 40; seat++) {
      const x = 49 + seat * 50
      c.save()
      c.translate(x, row * 128 + 122)
      c.scale(rand() < 0.5 ? 1 : -1, 1)
      const shirt = pick(shirts),
        flesh = pick(skin),
        locks = pick(hair),
        jeans = pick([night, '#34425c', '#232836', '#555f66'])
      const cheering = rand() < 0.19,
        standing = cheering || rand() < 0.23
      const shoulder = standing ? -64 - rand() * 9 : -48 - rand() * 11
      const lean = (rand() - 0.5) * 8
      for (const s of [-1, 1]) {
        const knee = 8 + rand() * 4
        line(jeans, 12, s * 7, shoulder + 29, s * knee, -18, s * knee - 1, -3)
        line('#070b194d', 4, s * 6, shoulder + 29, s * knee - 3, -20, s * knee - 3, -5)
        line(night, 7, s * knee - 1, -4, s * knee + 2, -4)
      }
      c.translate(lean, shoulder)
      const highlight = gradient(
        -16,
        0,
        34,
        2,
        [0, '#0008127d'],
        [0.27, '#1a132300'],
        [0.75, '#fff2dc28'],
        [1, '#faf4e9a1'],
      )
      c.beginPath()
      c.moveTo(-14, 1)
      c.quadraticCurveTo(0, -7, 14, 1)
      c.lineTo(15 - lean, 31)
      c.quadraticCurveTo(-lean, 35, -15 - lean, 30)
      c.closePath()
      for (const color of [shirt, highlight]) {
        c.fillStyle = color
        c.fill()
      }
      for (let j = 0; j < 3; j++) line('#12121f33', 1, -10 - lean, 29 - j * 4, -lean + rand() * 12, 26 - j * 4)
      if (rand() < 0.6) {
        line(chalk, 2.1, -8, 10, -3, 10)
        line('#10161e7a', 2, 5, 7, 9, 7)
        line('#eef4ed', 1.4, -5, -1, 1, 16, 6, -1)
        line(night, 5, 1, 16, 1, 21)
      }
      for (const s of [-1, 1]) {
        const raised = cheering && (s === 1 || rand() < 0.63)
        const elbow = raised ? -11 : 17 + rand() * 6
        const wrist = raised ? -32 - rand() * 5 : rand() < 0.25 ? -6 : elbow + rand() * 6
        const bx = s * (raised ? 19 : 6 + rand() * 8)
        line(flesh, 6, s * 14, 3, s * 19, elbow, bx, wrist)
        line('#32182050', 2, s * 18, elbow, bx - 2, wrist)
        oval(bx, wrist - 1, 3.8, 5.2, flesh)
        line(shirt, 10, s * 13, 5, s * 17, elbow * 0.5)
        line('#f4ebec8a', 1.6, s * 13, 1, s * 17, elbow * 0.49)
        if (!raised && wrist < 0) line(night, 5, bx, wrist - 1, bx, wrist - 7)
      }
      c.translate(rand() * 6 - 3, -11)
      line('#854d3d', 7, 0, 9, 0, 5)
      oval(0, 0, 8.4, 10.6, flesh)
      oval(-3, -0.6, 6.6, 10, '#5421226b')
      oval(0, -4, 9.3, 7.8, locks)
      if (rand() < 0.65) {
        const cap = pick([shirt, '#de281b', chalk, night])
        oval(0, -5, 9.8, 7.8, cap)
        line(cap, 3.1, -6, -2, 13, -2)
        line('#f9efcc65', 1, 1, -11, 6, -9, 8, -6)
        line(chalk, 1.3, 3, -7, 5, -7)
      }
      line('#46171561', 2.3, -7, -1, 8, -1)
      if (rand() < 0.61) line(night, 3.8, -5, 0.7, 7, 0.6)
      line('#3f242050', 1, 1, 6, 5, 6)
      line('#fff0cb99', 1, 7, 2, 6, 6)
      c.restore()
    }

  // 40 diamond pitches across a 5 m bay. Keep the pattern going into the gutter.
  c.save()
  c.translate(24, 1046)
  c.beginPath()
  c.rect(-24, -22, 768, 512)
  c.clip()
  for (const s of [-1, 1])
    for (let y = -760; y < 1230; y += 18) {
      line('#687586', 1.16, -30, y - s * 30, 750, y + s * 750)
      line('#ebf0ec86', 0.42, -30, y - s * 30 - 0.45, 750, y + s * 750 - 0.45)
    }
  c.restore()

  c.translate(824, 1100)
  c.fillStyle = gradient(
    0,
    -22,
    0,
    389,
    [0, '#c6c6c6'],
    [0.09, '#fefefe'],
    [0.33, '#f7f7f7'],
    [0.84, '#e1e1e1'],
    [1, '#969696'],
  )
  c.fillRect(-28, -26, 1216, 402)
  for (let i = 0; i < 260; i++) {
    const x = rand() * 1160,
      y = rand() * 334
    if (i < 58) {
      const direction = rand() < 0.5 ? 0 : 336
      line('#4a484720', 0.6 + rand(), x, direction, x + rand() * 12 - 6, direction + (168 - direction) * rand() ** 3)
    }
    const l = 20 + rand() ** 5 * 485
    if (y > 202) line('#0f142313', rand() * 2.2, x, y, x + l, y - 2 - rand() * 12)
  }
  for (const s of [0, 1160]) {
    const dx = s ? -1 : 1
    line('#787878', 2, s, 0, s, 336)
    line('#ffffff', 1, s + dx, 0, s + dx, 336)
    for (const y of [16, 320]) {
      oval(s + dx * 10, y, 3.5, 3.5, '#868686')
      oval(s + dx * 10, y - 1, 2, 1.8, '#f3f3f3')
    }
  }
  return canvas.toDataURL()
}

const browser = await chromium.launch()
try {
  const page = await browser.newPage()
  const data = await page.evaluate(paint)
  const png = PNG.sync.read(Buffer.from(data.split(',')[1], 'base64'))
  // Transparent pixels still contribute RGB at lower mip levels.
  for (let i = 0; i < png.data.length; i += 4)
    if (!png.data[i + 3]) {
      const wire = i >= 1024 * 8192
      png.data.set(wire ? [116, 128, 139] : [70, 58, 56], i)
    }
  // Pack the city windows above the stands. Alpha in that region is an
  // emission mask. Keep RGB intact even where a window is unlit.
  const windows = PNG.sync.read(readFileSync('public/facades.png'))
  const combined = new PNG({ width: 2048, height: 3584 })
  windows.data.copy(combined.data)
  png.data.copy(combined.data, windows.data.length)
  execFileSync(
    'cwebp',
    ['-quiet', '-q', '92', '-m', '5', '-alpha_q', '100', '-exact', '-o', 'public/trackside.webp', '--', '-'],
    { input: PNG.sync.write(combined) },
  )
} finally {
  await browser.close()
}
