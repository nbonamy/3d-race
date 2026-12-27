// The upper 1024 rows of closed-trim.webp. Keep small decals together on the
// existing trim sampler so a rear camera costs no extra material textures.
export function cockpitTrim() {
  const canvas = document.createElement('canvas')
  canvas.width = 2048
  canvas.height = 1024
  const g = canvas.getContext('2d')
  const white = '#f5f8fb',
    ink = '#080b0f',
    grey = '#a4b3bd',
    yellow = '#fccc27'
  const hues = ['#eebb45', '#1bdbb3', '#e33821', '#ef382d', '#ff4636', '#27a4fd']
  const names = ['RAINLINE', 'AMG', 'GT3 RS', 'TOYOTA', 'GR YARIS', 'ALPINE']
  const tau = Math.PI * 2
  let seed = 750
  const random = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
  function rect(x, y, w, h, fill) {
    g.fillStyle = fill
    g.fillRect(x, y, w, h)
  }
  function text(word, x, y, w, size, color = white, font = 'Barlow') {
    g.save()
    g.textBaseline = 'middle'
    g.textAlign = 'center'
    g.font = 'bold ' + size + 'px ' + font
    g.fillStyle = color
    g.translate(x, y)
    g.scale(w / g.measureText(word).width, 1)
    g.fillText(word, 0, 0)
    g.restore()
  }
  function graphic(path, fill, stroke, width = 1) {
    const p = new Path2D(path)
    if (fill) {
      g.fillStyle = fill
      g.fill(p)
    }
    if (stroke) {
      g.strokeStyle = stroke
      g.lineWidth = width
      g.stroke(p)
    }
  }
  function ellipse(x, y, rx, ry, color, width = 0) {
    g.beginPath()
    g.ellipse(x, y, rx, ry, 0, 0, tau)
    if (width) {
      g.strokeStyle = color
      g.lineWidth = width
      g.stroke()
    } else {
      g.fillStyle = color
      g.fill()
    }
  }
  function grain(x, y, w, h, n) {
    const p = g.getImageData(x, y, w, h)
    for (let i = 0; i < p.data.length; i += 4) {
      const d = n * (random() - 0.5 + Math.sin((((i / 4) % w) + 0.65 * Math.floor(i / 4 / w)) * Math.PI) * 0.41)
      for (let k = 0; k < 3; k++) p.data[i + k] += d
    }
    g.putImageData(p, x, y)
  }
  rect(0, 0, 2048, 1024, ink)

  // Race gloves. The decorated area is the back and knuckles of each
  // hand. Leave the palm unprinted where it curls around the rim.
  for (let i = 0; i < 3; i++) {
    g.save()
    g.translate(i * 616, 0)
    const thread = ['#becbd2', '#ec4630', '#2797ec'][i]
    const base = ['#22252b', '#30171d', '#132744'][i]
    rect(0, 0, 616, 256, '#121518')
    graphic('M168 0L260 19L308 4L355 19L448 0L433 154L391 256H223L183 143Z', base, thread, 4)
    graphic('M206 3L234 22L234 78L204 114L193 86Z M410 3L382 22L382 78L412 114L423 86Z', thread)
    graphic('M206 116L237 151L262 212L229 190Z M410 116L379 151L354 212L387 190Z', '#dde5ed')
    g.setLineDash([6, 3])
    graphic('M250 36L308 19L366 36L381 134L359 217L257 217L235 134Z', null, '#adbbc5', 1.8)
    g.setLineDash([])
    if (i === 2) graphic('M253 126L325 48L357 125H337L318 82L279 126Z M253 111L365 96L353 108L247 119Z', white)
    else if (i === 1) {
      rect(252, 68, 112, 62, white)
      rect(256, 72, 52, 54, ink)
      rect(308, 72, 52, 54, '#ec3026')
      text('G', 282, 97, 46, 53)
      text('R', 333, 97, 44, 53)
    } else {
      for (let j = 0; j < 3; j++)
        for (const s of [-1, 1]) {
          g.save()
          g.translate(308 + 17 * j * s, 68)
          g.scale(s, 1)
          graphic('M0 0H14L-5 55H-19Z', white)
          g.restore()
        }
    }
    text(['RAINLINE', 'RACING', 'ALPINE'][i], 308, 152, 105, 24, white, 'Arial')
    rect(273, 175, 70, 6, thread)
    g.restore()
  }
  rect(1856, 0, 192, 256, '#d7dcdf')
  grain(0, 0, 2048, 256, 17)

  // Wheel badges on a graphite backing.
  for (let i = 0; i < 6; i++) {
    g.save()
    g.translate(128 + 256 * i, 384)
    ellipse(0, 0, 127, 127, '#14171a')
    if (i === 0) {
      for (let n = 0; n < 3; n++)
        for (const s of [-1, 1]) {
          g.save()
          g.translate(32 * s * n, -49)
          g.scale(s, 1)
          graphic('M0 0L24 0L-8 71L-32 71Z', n === 2 ? hues[0] : white)
          g.restore()
        }
      text('GT 27', 0, 58, 136, 35)
    } else if (i === 1) {
      ellipse(0, 0, 106, 106, grey, 11)
      ellipse(-1, -1, 110, 110, white, 3)
      for (let j = 0; j < 3; j++) {
        graphic('M0 -107L-19 10L0 0Z', white)
        graphic('M0 -107L19 10L0 0Z', '#93a1a8')
        g.rotate(tau / 3)
      }
    } else if (i === 2) {
      graphic('M-80 -88Q0 -112 80 -88V8Q75 77 0 106Q-75 77 -80 8Z', '#cc9f50', '#ffdfa0', 4)
      text('P O R S C H E', 0, -73, 133, 19, '#351901', 'Arial')
      for (let j = 0; j < 6; j++) {
        rect(-71, -57 + j * 9, 70, 9, j % 2 ? '#b32c1d' : ink)
        rect(0, 2 + j * 9, 58 - j * 3, 9, j % 2 ? ink : '#b32c1d')
        graphic('M17 -46L55 -29L58 -45M12 -36L30 -21L59 -17M-58 6L-26 24L-16 7M-51 26L-21 39L-15 28', null, ink, 4)
      }
      graphic('M-38 -26H38V15Q35 40 0 51Q-35 40 -38 15Z', '#dfb75e', '#311b0d', 3)
      graphic('M-24 0L-21 -10L-6 -15L3 -7L12 7L24 -4L18 17L10 22L14 33H10L1 20L-9 12L-16 23H-21L-15 6L-9 -4Z', ink)
    } else if (i === 3 || i === 4) {
      ellipse(0, -6, 111, 72, white, 11)
      ellipse(0, -3, 26, 64, white, 12)
      ellipse(0, -42, 85, 33, white, 10)
      if (i === 3) text('HYBRID', 0, 92, 122, 23, '#75c6ed', 'Arial')
    } else graphic('M-107 60L34 -86L92 59H52L20 -26L-60 60Z M-108 32L109 4L84 26L-122 49Z', white)
    g.restore()
  }
  // LCD and controls. The empty zones are lit with actual telemetry in 3D.
  g.save()
  g.translate(0, 512)
  rect(0, 0, 576, 256, '#080e13')
  rect(11, 10, 177, 44, '#1b303a')
  rect(389, 10, 176, 44, '#1b303a')
  for (const x of [196, 377]) rect(x, 10, 3, 226, '#45738b')
  rect(203, 9, 167, 228, '#122028')
  text('KM/H', 98, 33, 90, 30, '#aedce5', 'Arial')
  text('RPM', 478, 33, 83, 30, '#aedce5', 'Arial')
  for (const x of [12, 391]) rect(x, 157, 167, 2, '#386577')
  text('RACE', 98, 195, 112, 39, '#62deba')
  text('PUSH', 476, 195, 121, 39, white)
  for (let i = 0; i < 13; i++) rect(398 + 12 * i, 72, 9, 51, '#202e38')
  g.restore()

  // Analogue scale. Zero is at the lower left. Angles also drive the needle.
  for (let i = 0; i < 3; i++) {
    g.save()
    g.translate(710 + i * 264, 640)
    const large = i === 0,
      last = large ? 10 : 8
    ellipse(0, 0, 125, 125, '#151921')
    ellipse(0, 0, 118, 118, '#495566', 2)
    ellipse(0, 0, 109, 109, '#10151b')
    for (let j = 0; j <= last * 5; j++) {
      const a = tau * (0.38 + (0.74 * j) / (last * 5))
      const major = j % 5 === 0,
        tone = j >= (large ? 45 : 35) ? '#f34e48' : '#f1f8ff'
      g.save()
      g.rotate(a)
      rect(major ? 91 : 101, -(major ? 2.3 : 1.2), major ? 21 : 10, major ? 4.6 : 2.4, tone)
      g.restore()
      if (major)
        text(
          String(i === 1 ? j * 8 : j / 5),
          77 * Math.cos(a),
          77 * Math.sin(a),
          j > 4 && i === 1 ? 31 : 14,
          19,
          tone,
          'Arial',
        )
    }
    if (large) text('GT3 RS', 0, -37, 61, 15)
    else text(i === 1 ? 'KM/H' : 'BAR', 0, 46, 45, 13, grey, 'Arial')
    g.restore()
  }
  // Raised switch bank and recessed command labels.
  g.save()
  g.translate(1380, 512)
  rect(0, 0, 648, 256, '#15191d')
  const keys = ['PWR', 'IGN', 'START', 'FUEL', 'RADIO', 'LIGHT', 'MAP', 'DIFF', 'TC', 'FAN', 'AUX', 'PIT']
  for (let j = 0; j < 12; j++) {
    const x = 54 + 108 * (j % 6),
      y = 66 + 125 * Math.floor(j / 6)
    ellipse(x, y - 14, 40, 40, '#464853')
    ellipse(x, y - 14, 34, 34, ink)
    ellipse(x, y - 14, 29, 29, [grey, '#e73630', white, yellow][j % 4], 4)
    text(keys[j], x, y + 35, 63, 18, white, 'Arial')
  }
  g.restore()
  // Dash embroidery.
  for (let i = 0; i < 6; i++) {
    const x = 340 * i
    rect(x, 768, 338, 92, '#101318')
    rect(x + 15, 797, 6, 37, hues[i])
    rect(x + 26, 797, 3, 37, hues[i])
    text(names[i], x + 176, 815, Math.min(264, names[i].length * 38), 56)
  }
  rect(0, 866, 2048, 158, '#c7cace')
  grain(0, 866, 2048, 158, 53)
  for (let i = 0; i < 10; i++) rect(0, 875 + i * 15, 2048, 1, '#ffffff25')
  // Additional instruments for the road car.
  for (let i = 0; i < 2; i++) {
    const x = 1664 + 256 * i
    ellipse(x, 384, 122, 122, '#191f27')
    ellipse(x, 384, 114, 114, '#71777c', 3)
    text(i ? 'SPORT' : 'TRACK', x, 347, 106, 24)
    text(i ? 'PDK' : 'GT3 RS', x, 388, 108, 27, i ? yellow : '#f04a3a')
    for (let j = -4; j <= 4; j++) rect(x + 13 * j, 429, 8, Math.abs(j) === 4 ? 8 : 15, i ? '#cdd8dd' : '#da352b')
  }
  return canvas.toDataURL()
}
