// node tools/car-materials.js --open
// Reserve the same two bottom strips for mesh and carbon on the open cars.
// All distances along the tread are cyclic. Keep the fine wear longitudinal
// so it still reads as rubber once the tyre starts rotating.
export function formulaTrim() {
  const page = document.createElement('canvas'),
    w = (page.width = 2048)
  page.height = 2048
  const g = page.getContext('2d')
  let seed = 9197
  const random = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
  const bell = (x) => Math.exp(-x * x)
  const rect = (x, y, w, h, ink) => {
    g.fillStyle = ink
    g.fillRect(x, y, w, h)
  }
  const line = (x, y, X, Y, width, ink) => {
    g.beginPath()
    g.moveTo(x, y)
    g.lineTo(X, Y)
    g.strokeStyle = ink
    g.lineWidth = width
    g.stroke()
  }
  function text(label, x, y, width, size, ink, face = 'Barlow') {
    g.save()
    g.font = 'bold ' + size + 'px ' + face
    g.textBaseline = 'middle'
    g.textAlign = 'center'
    g.translate(x, y)
    g.scale(width / g.measureText(label).width, 1)
    g.fillStyle = ink
    g.fillText(label, 0, 0)
    g.restore()
  }
  rect(0, 0, w, 1536, '#10151d')
  for (const wet of [0, 1]) {
    const start = wet * 384
    const t = g.createImageData(w, 384)
    // Rubber scrub, darker shoulder, turning marks, feathered pickup.
    const rib = Array.from({ length: 384 }, () => random() - 0.5)
    for (let y = 0; y < 384; y++) {
      const d = (y - 191.5) / 183
      const value =
        52 +
        6 * bell(d / 0.55) -
        14 * bell((Math.abs(d) - 0.985) / 0.12) +
        7 * Math.cos(y * 0.11) +
        2.4 * Math.cos(y * 0.32) +
        2 * Math.sin(y * 0.57) +
        11 * rib[y] +
        4 * (rib[y - 1] ?? 0) +
        3 * (rib[y - 3] ?? 0)
      for (let x = 0; x < w; x++) {
        const a = (x * 2 * Math.PI) / w
        const base =
          value +
          1.8 * Math.sin(5 * a + y * 0.12) +
          2 * Math.sin(3 * a - y * 0.57) +
          1.2 * Math.sin(58 * a + y * 2) +
          13 * (random() - 0.5) -
          7 * wet
        const i = (y * w + x) * 4
        t.data[i] = base * 0.98
        t.data[i + 1] = base
        t.data[i + 2] = base * 1.04
        t.data[i + 3] = 255
      }
    }
    g.putImageData(t, 0, start)
    g.save()
    g.translate(0, start)
    g.beginPath()
    g.rect(0, 0, w, 384)
    g.clip()
    for (let i = 0; i < 4800; i++) {
      const x = random() * w,
        y = random() * 384,
        length = 5 + random() ** 3 * 280
      const slope = (random() - 0.5) * 0.021
      const ink = random() < 0.51 ? '#18181250' : '#a6998a37'
      for (const dx of x + length > w ? [-w, 0] : [0])
        line(x + dx, y, x + dx + length, y + slope * length, 0.25 + random() ** 3 * 1.9, ink)
    }
    for (let i = 0; i < 1260; i++) {
      const x = random() * w,
        y = random() ** 2 * 142,
        k = random() > 0.5 ? y : 384 - y
      const r = random() ** 3 * 7
      line(x, k, x + r, k + 0.4, 1.3, '#1516167a')
      line(x, k - 0.4, x + r * 0.85, k - 0.1, 0.5, '#c7c2ae53')
    }
    if (wet) {
      // Swept water channels and alternating shoulder blocks.
      for (const s of [-1, 1])
        for (let i = -3; i < 54; i++) {
          const x = ((i + 0.5 * s) * w) / 50
          for (const [dy, width, ink] of [
            [1, 6, '#8e9290'],
            [0, 6, '#101218'],
          ]) {
            g.beginPath()
            g.moveTo(x, 192 + s * 12 + dy)
            g.bezierCurveTo(x + 2, 192 + s * 33 + dy, x + 72, 192 + s * 87 + dy, x + 86, 192 + s * 175 + dy)
            g.lineWidth = width
            g.strokeStyle = ink
            g.stroke()
          }
        }
      for (const n of [-2, -1, 0, 1, 2]) {
        rect(0, 192 + 52 * n - 4, w, 8, '#0c1015')
        rect(0, 192 + 52 * n + 2, w, 1, '#85858a')
      }
    }
    g.restore()
    const y = 768 + wet * 128
    const yellow = wet ? '#408ce5' : '#eec13a'
    rect(0, y, w, 128, '#28292d')
    for (let j = 0; j < 128; j++) {
      const value = 35 + random() * 5 + 10 * bell((j - 111) / 10) + 12 * bell((j - 14) / 6)
      rect(0, y + j, w, 1, 'rgb(' + value + ',' + (value + 1) + ',' + (value + 4) + ')')
    }
    for (let i = 0; i < w; i += 4) line(i, y + 10, i + 5, y + 29, 1, '#181a1d')
    for (const k of [10, 34, 90, 116]) {
      rect(0, y + k - 1, w, 1, '#434346')
      rect(0, y + k, w, 2, '#19191c')
    }
    // Print the inner shoulder as well as the visible outboard side.
    text('PIRELLI', 488, y + 65, 470, 61, yellow)
    rect(269, y + 38, 675 - 269, 5, yellow)
    text(wet ? 'CINTURATO' : 'P ZERO', 1514, y + 65, 439, 60, yellow)
    for (const x of [100, 1118]) {
      rect(x - 97, y + 57, 172, 3, yellow)
      rect(x - 97, y + 61, 172, 2, '#846b3466')
      text('RACING   •   18    –    26', x - 11, y + 74, 160, 14, '#5d6167', 'Arial')
      rect(x + 55, y + 34, 8, 7, '#e6e5d7')
    }
    // Pre-integrate the sleeve lettering at speed. A span of 520 samples
    // represents the front tyre rotating about 1/4 turn during exposure.
    for (let i = 0; i < 98; i++) {
      g.globalAlpha = 1 / (i + 1)
      const dx = Math.round((i - 48.5) * 5.35)
      for (const shift of [dx, dx < 0 ? dx + w : dx - w]) g.drawImage(page, 0, y, w, 128, shift, y + 256, w, 128)
    }
    g.globalAlpha = 1
  }
  // LCD face. The moving figures and lamps sit on top as separate meshes.
  g.save()
  g.translate(0, 1280)
  const aqua = '#61dfce',
    white = '#f3f5f8',
    dim = '#8aa6be'
  rect(0, 0, 576, 256, '#080e13')
  rect(10, 9, 180, 43, '#11212c')
  rect(387, 9, 178, 43, '#11212c')
  for (const x of [196, 377]) rect(x, 10, 3, 226, '#45738b')
  rect(201, 9, 174, 227, '#10222b')
  rect(205, 13, 166, 220, '#080f14')
  text('KM/H', 96, 32, 89, 29, dim, 'Arial')
  text('RPM', 478, 32, 77, 28, dim, 'Arial')
  rect(14, 150, 168, 2, '#49839e')
  rect(395, 150, 161, 2, '#49839e')
  text('RACE', 78, 195, 108, 38, aqua)
  rect(151, 177, 23, 30, aqua)
  text('AERO', 456, 195, 100, 36, white)
  for (let i = 0; i < 13; i++) rect(398 + 12 * i, 72, 9, 51, '#202e38')
  for (let i = 0; i < 4; i++) rect(14, 218 + i * 4, 160, 1, '#224e70')
  g.restore()
  // Print across the whole glove rather than floating badges above the hand.
  // Leave the palm dark. Centre the stitched reinforcement on the knuckles.
  for (const n of [0, 1]) {
    g.save()
    g.translate(584 + 640 * n, 1280)
    const thread = n ? '#f74e34' : '#2ea8e9',
      wrist = n ? '#cb2325' : '#f69bbd'
    rect(0, 0, 640, 256, n ? '#21232c' : '#101d32')
    const path = (p, fill, stroke, width = 1) => {
      const shape = new Path2D(p)
      if (fill) {
        g.fillStyle = fill
        g.fill(shape)
      }
      if (stroke) {
        g.lineWidth = width
        g.strokeStyle = stroke
        g.stroke(shape)
      }
    }
    rect(0, 0, 130, 256, '#141619')
    rect(510, 0, 130, 256, '#141619')
    path('M198 16L256 33L273 79L260 124L289 202L222 178L170 72Z', wrist)
    path('M442 16L384 33L367 79L380 124L351 202L418 178L470 72Z', wrist)
    path(
      'M265 22L319 1L376 19L410 55L391 137L411 179L370 225L260 224L228 176L249 134L222 57Z',
      n ? '#292d38' : '#122541',
      thread,
      5,
    )
    g.setLineDash([6, 3])
    path('M272 31L316 11L364 26L399 60L382 139L399 178L364 214L266 213L239 179L258 130L233 58Z', null, '#91a9c5', 1.8)
    g.setLineDash([])
    // Slashed peak device on the back of the hand.
    if (n) text('53', 320, 89, 101, 93, '#ffe060')
    else
      path(
        'M257 126 L340 43 L362 122 L339 121 L329 80 L286 127 Z M252 109 L368 95 L356 106 L269 118 Z',
        '#f8fbff',
        null,
      )
    text(n ? 'RACING' : 'ALPINE', 321, 152, 119, 23, white, 'Arial')
    rect(294, 173, 17, 5, '#2268c9')
    rect(311, 173, 17, 5, '#fefefe')
    rect(328, 173, 17, 5, '#e63855')
    for (let i = 0; i < 15000; i++) {
      const x = random() * 640,
        y = random() * 256
      line(x, y, x + 2, y + 2, 0.65, random() < 0.5 ? '#ffffff26' : '#00000052')
    }
    g.restore()
  }
  rect(1864, 1280, 184, 256, '#dadbdf')
  for (let i = 0; i < 12000; i++) {
    const x = 1864 + random() * 184,
      y = 1280 + random() * 256
    line(x, y, x + 4, y - 2, 1.4, random() < 0.5 ? '#7375787f' : '#fcfcffbf')
  }
  // A polar wrap with the forehead at the top. The number sits on the
  // leading third of the crown so the T-cam can see it past the driver.
  for (let i = 0; i < 4; i++) {
    g.save()
    g.translate(512 * i + 256, 1792)
    g.beginPath()
    g.rect(-256, -256, 512, 512)
    g.clip()
    const base = ['#55ddee', '#f1c820', '#191c39', '#eff4ee'][i]
    const ink = '#101635',
      pearl = '#fafffe'
    const edge = ['#de2161', '#3071ca', '#d81621', '#ea3b1a'][i]
    rect(-256, -256, 512, 512, base)
    if (i < 2) {
      const palette = i ? ['#103573', '#2188cc', pearl, '#eb5425'] : ['#ee3c77', '#ff84ae', pearl, '#37bbdf']
      for (let k = 0; k < 32; k++) {
        g.save()
        g.rotate((k * Math.PI) / 16)
        for (let l = 0; l < 3; l++) {
          if (l > 0 && random() < 0.2) continue
          const a = 98 + l * 47 + 18 * Math.cos((5 * k * Math.PI) / 16),
            b = a + 49
          g.beginPath()
          g.moveTo(a * 0.981, a * 0.185)
          g.lineTo(a * (l === 1 ? 1.06 : 1), 0)
          g.lineTo(0.965 * b, (l === 1 ? 0.2 : 0) * b)
          g.closePath()
          g.fillStyle = palette[(k + l * 2 + Math.floor(random() * 2)) % 4]
          g.fill()
          g.lineWidth = 1.6
          g.strokeStyle = pearl
          g.stroke()
        }
        g.restore()
      }
      for (const s of [-1, 1]) {
        g.save()
        g.scale(s, 1)
        for (const [x, w, c] of [
          [151, 31, ink],
          [149, 27, pearl],
          [142, 12, edge],
          [140, 2, ink],
        ]) {
          g.beginPath()
          g.moveTo(x - 72, -231)
          g.bezierCurveTo(x + 28, -101, x - 90, 44, x + 48, 220)
          g.lineWidth = w
          g.strokeStyle = c
          g.stroke()
        }
        g.restore()
      }
      g.fillStyle = edge
      g.fill(new Path2D('M0 4 L21 19 L0 33 L-21 19 Z'))
      text('ALPINE', 0, 62, 132, 22, ink)
    } else {
      for (const s of [-1, 1]) {
        g.save()
        g.scale(s, 1)
        for (const [x, w, c] of [
          [142, 110, edge],
          [94, 12, '#ffc237'],
          [80, 5, '#ffc237'],
          [152, 31, ink],
        ]) {
          g.beginPath()
          g.moveTo(x + 60, -251)
          g.quadraticCurveTo(x - 86, -56, x + 54, 248)
          g.strokeStyle = c
          g.lineWidth = w
          g.stroke()
        }
        g.restore()
      }
      text('RACING', 0, 43, 108, 22, i === 2 ? pearl : ink)
    }
    const label = ['10', '43', '53', '53'][i]
    g.font = 'bold 96px Barlow'
    g.textBaseline = 'middle'
    g.textAlign = 'center'
    g.lineJoin = 'round'
    for (const [w, c] of [
      [16, pearl],
      [12, ink],
    ]) {
      g.strokeStyle = c
      g.lineWidth = w
      g.strokeText(label, 0, -89)
    }
    g.fillStyle = i >= 2 ? '#ffcd20' : pearl
    g.fillText(label, 0, -89)
    g.restore()
  }
  return page.toDataURL()
}
