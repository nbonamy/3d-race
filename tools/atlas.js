// Render branch sprays, cypresses, scrub and grass once, alongside the vinyl.
import { chromium } from 'playwright'
import { readFileSync, writeFileSync } from 'node:fs'

function paintAtlas() {
  // Reserve the lower quarter of the silhouette atlas for vinyl lettering.
  // The physical size comes from the requested cap height.
  const signs = [
    ['RAINLINE', 6.7, 'italic 900 126px Arial'],
    ['27', 1.72, 'italic 900 126px Arial'],
    ['53', 1.72, 'italic 900 126px Arial'],
    ['150', 2.52, 'bold 126px Arial'],
    ['100', 2.52, 'bold 126px Arial'],
    ['50', 1.72, 'bold 126px Arial'],
    ['GT', 1.94, 'italic bold 126px Arial'],
    ['KESTREL', 9.4, 'italic 900 128px Arial'],
    ['MONACO', 6.5, 'bold 124px Georgia'],
    ['MONZA', 5.1, 'italic 900 126px Arial'],
    ['CASINO', 5.3, 'bold 124px Georgia'],
    ['RASCASSE', 7.4, 'bold 120px Georgia'],
    ['200', 2.52, 'bold 126px Arial'],
  ]
  const markings = {}
  function paintLettering(ctx) {
    let x = 0,
      y = 768
    ctx.fillStyle = 'white'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    for (const [text, ratio, font] of signs) {
      const w = Math.ceil(108 * ratio)
      if (x + w > 3072) {
        x = 0
        y += 128
      }
      ctx.font = font
      if (text === 'KESTREL') {
        ctx.save()
        ctx.translate(x + 10, y + 13)
        // Swept wing and hooked beak on the rear aerofoil and matching boards.
        ctx.fill(new Path2D('M0 0H147L177 30H220L238 57L188 50L125 101H86L148 38H53Z M44 50H116L92 74H78Z'))
        ctx.letterSpacing = '17px'
        ctx.fillText(text, (w + 244) / 2, 55, w - 282)
        ctx.restore()
      } else ctx.fillText(text, x + w / 2, y + 68, w - 16)
      markings[text] = { x, y, w, ratio }
      x += w
    }
  }
  const canvas = document.createElement('canvas')
  canvas.width = 3072
  canvas.height = 1024
  const ctx = canvas.getContext('2d')
  let seed = 873
  const rand = () => (seed = Math.imul(seed, 16807) >>> 0) / 4294967296
  function branch(x, y, a, b, w) {
    ctx.strokeStyle = '#4a392e'
    ctx.lineWidth = w
    ctx.beginPath()
    ctx.moveTo(x, y)
    ctx.quadraticCurveTo(x + (a - x) * 0.24 + (rand() - 0.5) * 17, y + (b - y) * 0.57, a, b)
    ctx.stroke()
  }
  function tuft(x, y, r, light) {
    for (let i = 0; i < 68; i++) {
      const a = rand() * 6.28,
        d = Math.sqrt(rand()) * r
      const u = x + d * Math.cos(a),
        v = y + 0.83 * d * Math.sin(a)
      const l = light * (0.74 + 0.64 * rand() - (0.48 * (v - y)) / r)
      ctx.fillStyle =
        'rgb(' +
        Math.floor(71 * l + Math.max(0, l - 1) * 32) +
        ',' +
        Math.floor(85 * l) +
        ',' +
        Math.floor(55 * l) +
        ')'
      ctx.beginPath()
      ctx.ellipse(u, v, 1 + r * rand() * 0.32, 1 + r * rand() * 0.22, a, 0, 6.29)
      ctx.fill()
    }
  }
  for (let id = 0; id < 16; id++) {
    ctx.save()
    ctx.translate(384 * (id % 8) + 192, Math.floor(id / 8) * 384)
    ctx.beginPath()
    ctx.rect(-187, 5, 374, 374)
    ctx.clip()
    const bunches = []
    if (id >= 14) {
      for (let j = 0; j < 390; j++) {
        const x = 300 * (rand() - 0.5)
        const height = 25 + (1 - (x * x) / 24000) * rand() ** 2 * 318
        const reach = (rand() - 0.5) * 110 + x * 0.14
        ctx.fillStyle = rand() < 0.22 ? '#a89760' : rand() < 0.5 ? '#777840' : '#515a32'
        ctx.beginPath()
        ctx.moveTo(x - 3, 379)
        ctx.quadraticCurveTo(x, 379 - height * 0.75, x + reach, 379 - height)
        ctx.quadraticCurveTo(x + 7, 379 - height * 0.75, x + 4, 379)
        ctx.fill()
      }
    } else if (id === 10 || id === 11) {
      branch(0, 379, 0, 22, 28)
      for (let j = 0; j < 300; j++) {
        const t = rand(),
          width = (id === 10 ? 133 : 147) * Math.sin(t * 2.83) ** 0.68
        const x = (rand() * 2 - 1) * width
        bunches.push([x, 35 + 305 * t, 11 + rand() * 22, 0.41 + 0.44 * rand() + (0.32 * x) / 140])
      }
    } else {
      const bush = id >= 12,
        bank = (rand() - 0.5) * 0.49
      const n = bush ? 33 : 15
      for (let i = 0; i < n; i++) {
        const t = (2 * (i + rand())) / n - 1,
          x = t * 134
        const y = (bush ? 165 : 94) + t * t * (bush ? 97 : 67) + rand() * 61 + bank * x
        const root = rand() * 22 - 11,
          elbow = x * 0.63 + rand() * 17 - 9
        branch(root, 377, elbow, y + 55, 4 + rand() * 8)
        for (let j = 0; j < 5; j++) {
          const tx = x + rand() * 57 - 28,
            ty = y + rand() * 80 - 40
          branch(elbow, y + 57, tx, ty, 1 + rand() * 3)
          for (let k = 0; k < 4; k++) {
            const l = 0.47 + rand() * 0.61 + (0.38 * (170 - ty)) / 130
            bunches.push([tx + rand() * 46 - 23, ty + rand() * 48 - 24, 8 + rand() * 23, l])
          }
        }
      }
    }
    bunches.sort((a, b) => a[3] - b[3])
    for (const tuftData of bunches) tuft(...tuftData)
    ctx.restore()
  }
  paintLettering(ctx)
  // Galvanised catch fencing in the spare gutter after the last sign.
  ctx.save()
  ctx.translate(2912, 912)
  ctx.beginPath()
  ctx.rect(0, 0, 144, 96)
  ctx.clip()
  ctx.lineWidth = 0.9
  ctx.strokeStyle = '#fff'
  ctx.beginPath()
  for (let x = -96; x <= 240; x += 9) {
    ctx.moveTo(x, 0)
    ctx.lineTo(x + 96, 96)
    ctx.moveTo(x, 0)
    ctx.lineTo(x - 96, 96)
  }
  ctx.stroke()
  ctx.restore()
  return { image: canvas.toDataURL(), markings }
}

const browser = await chromium.launch()
try {
  const page = await browser.newPage()
  const { image, markings } = await page.evaluate(paintAtlas)
  writeFileSync(new URL('../public/atlas.png', import.meta.url), Buffer.from(image.split(',')[1], 'base64'))
  // Keep the vinyl and verge tiles in place for the mountain stage.
  const texture = (name) =>
    'data:image/webp;base64,' + readFileSync(new URL(name, import.meta.url)).toString('base64')
  const alpine = await page.evaluate(
    async ([base, trees, tufts]) => {
      const canvas = document.createElement('canvas')
      canvas.width = 3072
      canvas.height = 1024
      const ctx = canvas.getContext('2d')
      for (const url of [base, trees, tufts]) {
        const img = new Image()
        img.src = url
        await img.decode()
        if (url === base) ctx.drawImage(img, 0, 0)
        else if (url === trees) {
          ctx.clearRect(0, 0, 3072, 384)
          ctx.clearRect(0, 384, 1536, 384)
          ctx.drawImage(img, 0, 0, 1536, 830, 0, 4, 1536, 760)
          ctx.drawImage(img, 0, 834, 1536, 190, 1536, 8, 1536, 190)
        } else {
          // Three grasses above bilberry, fern and wildflowers. Keep a
          // transparent gutter between cells for the cutout mip chain.
          ctx.clearRect(1536, 208, 1536, 560)
          for (let i = 0; i < 6; i++) {
            ctx.drawImage(
              img,
              (i % 3) * 512 + 3,
              i < 3 ? 64 : 634,
              506,
              i < 3 ? 425 : 330,
              1544 + (i % 3) * 512,
              i < 3 ? 216 : 500,
              496,
              260,
            )
          }
        }
      }
      return canvas.toDataURL('image/webp', 0.94).split(',')[1]
    },
    [image, texture('spruce.webp'), texture('tufts.webp')],
  )
  writeFileSync(new URL('../public/spruce.webp', import.meta.url), Buffer.from(alpine, 'base64'))
  writeFileSync(new URL('../src/markings.json', import.meta.url), JSON.stringify(markings, null, 2) + '\n')
} finally {
  await browser.close()
}
