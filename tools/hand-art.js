// Common glove pattern for the closed and open wheel trim atlases.
// The narrow side panels hold the thumb and finger seams.
export function handArt(open) {
  const canvas = document.createElement('canvas')
  canvas.width = 2048
  canvas.height = 256
  const g = canvas.getContext('2d')
  const white = '#f5f8fb',
    ink = '#080b0f'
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
  rect(0, 0, 2048, 256, ink)

  // 116px inside each side of the palm is hidden behind the rim.
  // Reuse those UVs for the padded thumb and finger gussets.
  const entries = open
    ? [
        ['a', '#4ab5ff', '#1d76cb'],
        ['53', '#fa4a39', '#e03b35'],
      ]
    : [
        ['gt', '#2ce1bd', '#039e8a'],
        ['gr', '#ff5e48', '#c32821'],
        ['a', '#39b1ff', '#145baf'],
      ]
  entries.forEach(([style, team, accent], i) => {
    g.save()
    g.translate(i * (open ? 640 : 616), 0)
    const ink = '#0b1319',
      thread = team
    rect(0, 0, 616, 256, '#808b97')
    const grad = g.createLinearGradient(112, 0, 504, 0)
    for (const [x, c] of [
      [0, '#67737b'],
      [0.16, '#a8b4bc'],
      [0.34, '#d7e1e4'],
      [0.6, '#dde4e5'],
      [0.82, '#aab6bd'],
      [1, '#697580'],
    ])
      grad.addColorStop(x, c)
    rect(120, 0, 372, 256, grad)
    for (let j = 0; j < 2; j++) {
      g.save()
      if (j) {
        g.translate(616, 0)
        g.scale(-1, 1)
      }
      graphic('M160 -4L184 -4Q201 42 233 51L234 62Q192 56 160 -4Z', '#33414c')
      graphic('M179 -4Q195 41 231 57', null, thread, 3.8)
      g.setLineDash([3.2, 3.2])
      graphic('M171 -1Q191 51 228 66 M254 57C217 119 248 143 257 185', null, '#64747e', 1.25)
      g.setLineDash([])
      graphic('M169 0Q193 26 220 35L229 64Q203 43 169 0Z', '#475b66')
      graphic('M178 0Q198 32 225 48', null, team, 3.8)
      for (let k = 0; k < 3; k++) {
        g.save()
        g.translate(208, 79 + 9 * k)
        graphic('M0 0Q10 -5 22 -1', null, '#94a4af', 1.45)
        graphic('M1 1Q10 -3 22 1', null, '#e1e9ef', 1.37)
        g.restore()
      }
      g.restore()
    }
    graphic('M169 -4Q188 24 245 32L268 37H348L371 32Q428 24 447 -4', null, '#6a7c87', 1.8)
    g.setLineDash([3, 3])
    graphic('M172 2Q194 29 244 35L267 40H349L372 35Q422 29 444 2', null, '#7f9099', 1.3)
    g.setLineDash([])
    if (style === 'gt') {
      for (let j = 0; j < 3; j++)
        for (const s of [-1, 1]) {
          g.save()
          g.translate(308 + 14.5 * j * s, 55)
          g.scale(0.86 * s, 0.86)
          graphic('M0 0H14L-5 55H-19Z', ink)
          g.restore()
        }
      text('RAINLINE', 308, 126, 72, 18, ink, 'Arial')
    } else if (style === 'gr') {
      rect(271, 62, 74, 45, ink)
      rect(308, 65, 34, 39, '#dc2f23')
      text('G', 291, 84, 28, 44, white)
      text('R', 325, 84, 28, 44, white)
      text('RACING', 308, 126, 69, 18, ink, 'Arial')
    } else if (style === 'a') {
      graphic('M268 110L321 53L337 109H320L315 82L288 110Z M264 93L344 86L337 94L275 101Z', '#122f55')
      text('ALPINE', 308, 126, 69, 18, ink, 'Arial')
    } else {
      text('53', 308, 84, 67, 73, ink)
      text('RACING', 308, 126, 69, 18, ink, 'Arial')
    }
    rect(271, 144, 74, 6, accent)
    rect(124, 211, 364, 45, '#a1aeb5')
    const binding = g.createLinearGradient(0, 164, 0, 202)
    binding.addColorStop(0, '#bfced800')
    binding.addColorStop(1, '#b5c4ca')
    rect(120, 164, 372, 41, binding)
    // Split-grain reinforcement follows the inner thumb into the palm.
    // The two edges of the thumb pattern meet along the top of the grip.
    g.save()
    g.beginPath()
    g.rect(0, 0, 120, 256)
    g.clip()
    const suede = g.createLinearGradient(4, 0, 116, 0)
    for (const [a, tone] of [
      [0, '#d7e1e4'],
      [0.11, '#bccad1'],
      [0.2, '#90a0a9'],
      [0.3, '#636f76'],
      [0.46, '#3b454d'],
      [0.59, '#5e717a'],
      [0.72, '#afbec5'],
      [0.83, '#d4dfe2'],
      [0.89, '#e1e8eb'],
      [1, '#d7e1e4'],
    ])
      suede.addColorStop(a, tone)
    rect(0, 0, 120, 256, suede)
    for (const x of [4, 116]) {
      g.save()
      g.translate(x, 0)
      graphic('M-28 44Q-9 61 22 55L22 -8H-27Z', '#83929b')
      graphic('M-28 45Q-9 63 22 56', null, '#425663', 1.5)
      for (let j = 0; j < 3; j++) {
        g.save()
        g.translate(0, 72 + 7 * j)
        graphic('M-23 -1Q-9 7 19 5', null, '#758890', 1.6)
        graphic('M-23 1Q-9 9 19 7', null, '#f3f6fa', 1.55)
        g.restore()
      }
      graphic('M-24 140Q-16 154 18 174', null, '#83939b', 1.5)
      graphic('M-24 140Q-16 156 18 176', null, '#ebf3f4', 1.6)
      g.setLineDash([3, 3])
      graphic('M-24 144Q-16 160 18 180', null, '#697b88', 1.2)
      g.setLineDash([])
      g.restore()
    }
    const transition = g.createLinearGradient(0, 174, 0, 252)
    transition.addColorStop(0, '#c3d1db00')
    transition.addColorStop(1, '#bdc9ce')
    rect(0, 174, 120, 86, transition)
    // Raised foam at the base of the thumb ends in a recessed seam
    // under the web, with a second row of contrasting thread.
    for (const x of [4, 116]) {
      g.save()
      g.translate(x, 0)
      const curve = 'M-35 223C-6 236 4 216 12 187Q17 169 30 154'
      graphic(curve, null, '#bac9cf', 4.4)
      graphic(curve, null, '#8397a0', 1.5)
      g.translate(0, -2.4)
      graphic(curve, null, '#eff5fb', 1.45)
      g.translate(0, -3.6)
      g.setLineDash([3.5, 2.7])
      graphic(curve, null, '#5a6971', 1.21)
      g.setLineDash([])
      g.restore()
    }
    // The reinforcement on the wear face sweeps into the heel of the palm.
    graphic('M61 -3H97Q95 59 93 98C96 158 89 174 87 229L66 221Z', '#273844')
    graphic('M99 -2Q96 51 98 105C99 163 92 174 90 230', null, '#6d818c', 1.8)
    graphic('M99 -2Q96 51 98 105C99 163 92 174 90 233', null, '#cfd9dd', 1.1)
    g.setLineDash([3.2, 3])
    graphic('M102 -2Q99 51 101 105C103 161 95 177 93 222', null, '#49616b', 1.35)
    g.setLineDash([])
    graphic('M94 31Q96 117 89 213', null, thread, 3.8)
    for (let j = 0; j < 4; j++) for (let i = 0; i < 12; i++) ellipse(69 + j * 4.8, 62 + i * 7, 1.3, 1.9, '#0e1c25')
    g.restore()

    for (let j = 0; j < 3; j++) for (let k = 0; k < 6; k++) ellipse(283 + 10 * k, 11 + 6.6 * j, 1.3, 1.4, '#586e73')

    // Dark gussets disappear at the root and become visible only
    // between the padded ribs. The back rolls from silver to suede.
    g.save()
    g.translate(496, 0)
    const finger = g.createLinearGradient(0, 0, 120, 0)
    for (const [stop, color] of [
      [0, '#1b2430'],
      [0.076, '#273540'],
      [0.093, '#667782'],
      [0.106, '#a0adb7'],
      [0.195, '#d7e3e5'],
      [0.246, '#e1e9e9'],
      [0.321, '#d5dee0'],
      [0.367, '#acbac0'],
      [0.398, '#718289'],
      [0.414, '#313e46'],
      [0.448, '#1e2b33'],
      [0.75, '#34414a'],
      [1, '#192631'],
    ])
      finger.addColorStop(stop, color)
    rect(0, 0, 120, 256, finger)
    // Flat seam binding on the gussets and flex seam over the first joint.
    g.setLineDash([3, 3])
    for (const x of [14, 46]) graphic('M' + x + ' 0v210', null, '#56646d', 1.45)
    g.setLineDash([])
    for (const yy of [142, 151]) {
      g.save()
      g.translate(0, yy)
      graphic('M14 0Q28 9 45 0', null, '#818e99', 1.6)
      graphic('M14 2Q28 11 45 2', null, '#e2edf0', 1.3)
      g.restore()
    }
    for (let j = 0; j < 7; j++) for (let k = 0; k < 4; k++) ellipse(73 + k * 6, 20 + 15 * j, 1.3, 1.5, '#18262b')
    g.restore()
    g.restore()
  })
  grain(0, 0, open ? 1280 : 1848, 256, 17)
  // Each half of the gauntlet wraps from the thumb side to the underside.
  g.save()
  g.translate(1864, 0)
  rect(0, 0, 184, 256, '#d7dcdf')
  for (let i = 0; i < 5; i++) {
    const y = 22 + i * 6
    graphic('M-3 ' + y + 'q18 4 51 -1t73 0t68 -2', null, '#b4bfc5', 1.6)
    graphic('M-3 ' + (y + 2) + 'q18 4 51 -1t73 0t68 -2', null, '#eff6f9', 1.45)
  }
  graphic('M-2 49Q41 58 99 104T185 146V154Q105 126 86 110T-2 53Z', '#293845')
  graphic('M-3 69Q33 69 97 110T186 156V179Q122 155 68 118T-3 86Z', '#262f38')
  graphic('M-3 92Q28 92 101 138T185 176', null, '#778997', 1.6)
  g.setLineDash([3.5, 2])
  graphic('M-3 44Q41 53 99 99T185 141 M-3 90Q30 93 83 131T184 181', null, '#627683', 1.15)
  g.setLineDash([])
  for (let i = 0; i < 4; i++) graphic('M115 ' + (16 + i * 7) + 'q14 12 41 13', null, '#bbcad1', 1.45)
  g.restore()
  grain(1864, 0, 184, 256, 28)
  return canvas.toDataURL()
}
