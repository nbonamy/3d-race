import { PlaneGeometry } from 'three'
import { at, barrier, circuit, length, point } from '../track.js'
import { place, sides } from '../circuits/raceway.js'
import { edge } from './turini-road.js'
import { fans } from './event.js'
import { bankPoint } from './turini-land.js'

const navy = [0.012, 0.029, 0.068, 8],
  red = [0.81, 0.025, 0.037, 8],
  white = [0.94, 0.94, 0.9, 8]
const blue = [0.021, 0.092, 0.35, 8],
  steel = [0.22, 0.24, 0.25, 9]
const start = [0, 0, 2048, 240],
  finish = [0, 240, 2048, 240],
  banner = [0, 480, 1024, 180]
const village = [1024, 480, 1024, 180],
  peak = [1024, 660, 1024, 248],
  badge = [0, 660, 192, 246]
const chevrons = [
    [192, 660, 220, 220],
    [412, 660, 220, 220],
  ],
  clock = [632, 660, 246, 246]
const route = [0, 914, 222, 102]
export const hotel = [572, 914, 870, 102]
const navyInk = '#0a1c35',
  scarlet = '#de1c31',
  azure = '#17549a'

// The same sheet holds the rally furniture and the shuttered street fronts.
// It costs one texture slot, including on the livery-heavy Rally1 model.
export function eventTexture() {
  if (!globalThis.document) return
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 2048
  const c = canvas.getContext('2d')
  function rect(x, y, w, h, color) {
    c.fillStyle = color
    c.fillRect(x, y, w, h)
  }
  function text(value, x, y, w, size, color, street = false) {
    c.textAlign = 'center'
    c.fillStyle = color
    c.font = street ? 'bold ' + size + 'px Arial' : 'italic 700 ' + size + 'px "Barlow Condensed", sans-serif'
    c.fillText(value, x, y + size * 0.34, w)
  }
  rect(0, 0, 2048, 2048, navyInk)
  for (const [j, title] of ['RALLYE MONTE-CARLO', 'ARRIVÉE  /  COL DE TURINI'].entries()) {
    const y = j * 240
    c.save()
    c.transform(1, 0, -0.24, 1, 32, y)
    for (let k = 0; k < 6; k++) {
      const col = [scarlet, 'white', '#2383cd'][k % 3]
      rect(k * 42, 0, 32, 240, col)
      rect(1781 + k * 42, 0, 32, 240, col)
    }
    c.restore()
    text(title, 1024, y + 115, 1420, 206, 'white')
  }
  rect(0, 480, 1024, 180, scarlet)
  text('RAINLINE', 512, 562, 913, 165, 'white')
  rect(...village, 'white')
  rect(1038, 494, 996, 152, scarlet)
  rect(1050, 506, 972, 128, 'white')
  text('LA BOLLÈNE-VÉSUBIE', 1536, 567, 912, 90, '#14151a', true)
  rect(...peak, 'white')
  rect(1036, 672, 1000, 224, '#614330')
  text('COL DE TURINI', 1536, 750, 929, 126, 'white', true)
  text('ALT.  1 607 m', 1536, 853, 830, 62, 'white', true)
  rect(...badge, scarlet)
  text('17', 96, 778, 156, 169, 'white')
  for (const [i, [x, y, w, h]] of chevrons.entries()) {
    rect(x, y, w, h, 'white')
    rect(x + 7, y + 7, w - 14, h - 14, azure)
    c.save()
    c.translate(x + w / 2, y + h / 2)
    c.scale(i ? 1 : -1, 1)
    c.beginPath()
    for (const [a, b] of [
      [-85, -103],
      [8, -103],
      [86, 0],
      [8, 103],
      [-85, 103],
      [-8, 0],
    ])
      c.lineTo(a, b)
    c.fillStyle = 'white'
    c.fill()
    c.restore()
  }
  rect(...clock, 'white')
  c.fillStyle = scarlet
  c.beginPath()
  c.arc(755, 783, 108, 0, Math.PI * 2)
  c.fill()
  c.strokeStyle = 'white'
  c.lineWidth = 12
  c.beginPath()
  c.arc(755, 786, 68, 0, Math.PI * 2)
  c.moveTo(755, 730)
  c.lineTo(755, 786)
  c.lineTo(802, 800)
  c.stroke()
  rect(...route, azure)
  text('M 70', 111, 962, 191, 80, 'white', true)
  rect(...hotel, '#76372a')
  text('HÔTEL  DES  CIMES', 1007, 963, 792, 81, 'white', true)

  const shutters = ['#7c927c', '#914e3b', '#477269', '#698398']
  const panes = ['#34505a', '#8d9190', '#6b7e82', '#665a49', '#334652', '#ffd18c']
  const lit = []
  let seed = 217
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  for (let k = 0; k < 4; k++) {
    const x = k * 512
    rect(x, 1024, 512, 1024, '#ecdaba')
    for (let i = 0; i < 12000; i++)
      rect(x + rand() * 508, 1024 + rand() * 1024, rand() * 5, rand() * 13, '#68330b09')
    for (let j = 0; j < 5; j++) {
      const y = 1024 + j * 204
      rect(x, y, 512, 9, '#43221126')
      rect(x, y + 9, 512, 4, '#fff5cd')
      for (let i = 0; i < 3; i++) {
        const a = x + 85 + 171 * i
        const shade = shutters[k]
        rect(a - 34, y + 33, 78, 130, '#29140c72')
        rect(a - 39, y + 27, 78, 130, '#ffffe4')
        rect(a - 32, y + 33, 64, 118, '#1c2528')
        for (const dir of sides) {
          const left = a + dir * 56 - 16
          rect(left + 3, y + 38, 32, 122, '#25160e4d')
          rect(left, y + 32, 32, 122, shade)
          for (let l = 0; l < 12; l++) rect(left + 4, y + 38 + l * 9, 24, 3, '#151c1d57')
          const inside = a + dir * 15 - 12
          const pane = panes[Math.floor(rand() * panes.length)]
          rect(inside, y + 38, 24, 103, pane)
          if (pane === panes.at(-1)) lit.push([inside, y + 38])
          rect(inside, y + 38, 24, 47, '#b5e3ff35')
          rect(inside, y + 84, 24, 4, '#e1d3b9')
          if (rand() < 0.45) rect(inside + (dir === 1 ? 12 : 0), y + 42, 12, 98, '#fffae376')
        }
        rect(a - 49, y + 155, 98, 8, '#fff1c6')
        if (j > 0 && rand() < 0.49) {
          rect(a - 65, y + 163, 130, 13, '#715032')
          rect(a - 61, y + 121, 122, 6, navyInk)
          for (let l = -60; l <= 60; l += 10) rect(a + l, y + 122, 3, 41, navyInk)
        }
      }
    }
  }
  // The mapped material uses alpha as an emission mask in wet weather.
  // Keep the windows and reflective signs bright, the stucco in shade.
  c.globalCompositeOperation = 'destination-out'
  rect(0, 1024, 2048, 1024, 'rgba(0,0,0,.94)')
  c.globalCompositeOperation = 'source-over'
  for (const [x, y] of lit) {
    rect(x, y, 24, 46, '#ffdea6')
    rect(x, y + 50, 24, 53, '#ffd18c')
  }
  return canvas.toDataURL()
}

function paint(b, panel, [u, v, w, h]) {
  const { uv } = panel.attributes
  for (let i = 0; i < uv.count; i++)
    uv.setXY(i, (u + 2 + uv.getX(i) * (w - 4)) / 2048, 1 - (v + 2 + (1 - uv.getY(i)) * (h - 4)) / 2048)
  b.emit(panel, [1, 1, 1, 20])
}

export function print(b, rect, x, y, z, width, height) {
  paint(b, new PlaneGeometry(width, height).translate(x, y, z), rect)
}

function fence(b, s, side, rect) {
  const mesh = new PlaneGeometry(1, 1, 6, 1)
  const { position, uv } = mesh.attributes
  for (let k = 0; k < position.count; k++) {
    const a = s + side * (0.5 - uv.getX(k)) * 5.96
    const p = point(a, side * (barrier(a, side) - 0.145), 0.57 + 0.86 * uv.getY(k))
    position.setXYZ(k, p.x, p.y, p.z)
  }
  mesh.computeVertexNormals()
  paint(b, mesh, rect)
}

function arch(b, s, exit) {
  const post = barrier(s, 1) + 0.13
  const width = 2 * post + 0.69
  const height = (width - 0.07) * start[3] / start[2]
  place(b, s, 0, () => {
    b.box(0, 4.79, 0, width, height + 0.08, 0.72, navy)
    print(b, exit ? finish : start, 0, 4.79, 0.397, width - 0.07, height)
    for (const side of sides) {
      const x = side * post
      b.box(x, 2, 0, 0.68, 4.85, 0.69, navy)
      b.box(x, 3.98, 0, 0.69, 0.07, 0.7, red)
      b.box(x, 1.16, 0, 0.69, 0.08, 0.7, white)
      print(b, badge, x, 3.29, 0.37, 0.64, 0.82)
      print(b, clock, x, 2.1, 0.37, 0.59, 0.59)
      b.box(x, 1.45, 0.36, 0.19, 0.09, 0.04, [0.2, 2.3, 0.32, 5])
    }
  })
}

function plaque(b, s, side, rect, width, height, y = 1.75) {
  const x = side * (barrier(s, side) + width * 0.5 - 0.17)
  place(b, s, x, () => {
    b.box(0, y * 0.5, 0, 0.076, y, 0.076, steel)
    b.box(0, y, 0, width + 0.035, height + 0.035, 0.075, steel)
    print(b, rect, 0, y, 0.078, width, height)
    if (rect === village || rect === peak) print(b, route, 0, y + 0.5 * height + 0.14, 0, 0.55, 0.25)
  })
}

function flag(b, map, s, side, french) {
  const { top, h } = edge(map, s, side)
  place(
    b,
    s,
    side * (barrier(s, side) - 0.078),
    () => {
      b.cyl(0, 2, 0, 0.026, 4.31, steel, 0.016, null, 6)
      const colors = french ? (side < 0 ? [red, white, blue] : [blue, white, red]) : [white, red]
      for (const [i, tint] of colors.entries()) {
        b.patch(
          8,
          2,
          (u, v) => {
            const x = french ? (u + i) / 3 : u,
              y = french ? v : (v + i) / 2
            const across = h > 2.8 ? 0.39 : 1.35
            const along = h > 2.8 ? 1.39 : 0.74
            return [
              side * across * x,
              3.24 + 0.84 * y - 0.32 * x * x + 0.06 * Math.sin(7 * x + y),
              along * x + 0.13 * Math.sin(9 * x + 2 * y),
            ]
          },
          tint,
        )
      }
    },
    Math.max(0, top - 0.69),
  )
}

// Fans gather on the banks beyond the barriers. Follow the actual edge
// vertices on the switchbacks, where road height changes quickly.
function spectators(b, map) {
  const ground = (s, x) => {
    const p = bankPoint(map, s, Math.sign(x))
    return p.lerp(point(s, x, p.y - at(s).y), 0.35)
  }
  for (const [s, side, n] of [
    [1, -1, 12],
    [17, -1, 16],
    [39, 1, 7],
    [734, 1, 14],
    [1015, -1, 7],
    [3204, -1, 10],
    [3313, 1, 10],
    [3468, -1, 10],
    [5154, 1, 15],
    [6684, 1, 9],
    [7039, -1, 8],
    [7391, 1, 11],
    [8969, 1, 8],
    [9320, -1, 16],
    [10513, 1, 8],
    [12300, -1, 12],
    [13366, -1, 9],
    [14436, 1, 9],
    [14731, -1, 9],
    [14763, 1, 17],
    [14782, -1, 20],
    [14800, 1, 7],
  ])
    b.section(1, () => fans({ b, ground }, s, side * (map.rimWidth - 0.6), n))
}

export function event(b, map) {
  arch(b, 12, false)
  arch(b, length, true)
  for (const side of sides) {
    for (const from of [-3, length - 39]) {
      for (let j = 0; j < 8; j++) {
        const s = from + 6 * j
        fence(b, s, side, j % 2 ? start : banner)
        if (j % 2 === 0) flag(b, map, s + 0.5, side, j % 4 === 0)
      }
    }
  }
  plaque(b, 3171, 1, village, 2.51, 0.44)
  plaque(b, 14751, 1, peak, 2.63, 0.66, 2.27)
  for (const [s, type, , detail] of circuit.notes) {
    if (detail !== 'Hairpin') continue
    const outside = type === 'left' ? 1 : -1
    for (const d of [14, 20, 26]) {
      const { x, top, h } = edge(map, s + d, outside)
      const cut = h > top + 0.26
      const y = cut ? 1.65 : Math.max(1.39, top + 0.55)
      place(
        b,
        s + d,
        x + outside * (cut ? -0.079 : 0.118),
        () => {
          b.box(0, y / 2, 0, 0.065, y, 0.06, steel)
          b.box(0, y, 0, 0.72, 0.72, 0.062, steel)
          print(b, chevrons[+(outside < 0)], 0, y, 0.055, 0.71, 0.71)
        },
        0,
        -outside * (cut ? 1.34 : 1.06),
      )
    }
    if (s > 2000) flag(b, map, s + 32, outside, s % 2)
  }
  for (const s of [3447, 6691, 7029, 9291, 12294, 13357, 14736]) {
    const side = at(s).curve > 0 ? -1 : 1
    for (let j = 0; j < 4; j++) flag(b, map, s + j * 3, side, j % 2)
  }
  spectators(b, map)
}
