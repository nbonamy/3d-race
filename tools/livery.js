// Compile flat vector decals once; no font parser or SVG loader ships in the game.
// npm --prefix /tmp/rainline-livery-assets install opentype.js@1.3.4 linkedom
// node tools/livery.js /tmp/rainline-livery-assets
import { createRequire } from 'node:module'
import { readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { Matrix4, ShapeGeometry, ShapePath } from 'three'
import { SVGLoader } from 'three/addons/loaders/SVGLoader.js'

const require = createRequire(resolve(process.argv[2] ?? '.', 'package.json'))
const { DOMParser } = require('linkedom')
const opentype = require('opentype.js')
globalThis.DOMParser = DOMParser
const round = (n) => Math.round(n * 100000) / 100000
const result = {}
function save(name, geometries) {
  const bounds = [Infinity, Infinity, -Infinity, -Infinity]
  for (const { geometry } of geometries) {
    geometry.computeBoundingBox()
    const { min, max } = geometry.boundingBox
    bounds[0] = Math.min(bounds[0], min.x)
    bounds[1] = Math.min(bounds[1], min.y)
    bounds[2] = Math.max(bounds[2], max.x)
    bounds[3] = Math.max(bounds[3], max.y)
  }
  const [x, y, right, bottom] = bounds, w = right - x, h = bottom - y
  result[name] = { ratio: round(w / h), layers: geometries.map(({ geometry, color }) => {
    const p = geometry.attributes.position
    return { color, points: Array.from({ length: p.count }, (_, i) =>
      [round((p.getX(i) - x) / w), round(1 - (p.getY(i) - y) / h)]),
    indices: Array.from(geometry.index.array) }
  }) }
}
const fontBytes = readFileSync(new URL('../node_modules/@fontsource/barlow/files/barlow-latin-700-normal.woff', import.meta.url))
const font = opentype.parse(fontBytes.buffer.slice(fontBytes.byteOffset, fontBytes.byteOffset + fontBytes.byteLength))
const italic = new Set(['RACING', 'DHL', 'WEC', 'AISIN', 'RAYS', 'ADVICS'])
for (const text of [
  'ORACLE', 'PIRELLI', 'P ZERO', 'CINTURATO', 'MICHELIN', 'AMG', 'GT3 RS', 'PORSCHE', 'S GT 525',
  'TOYOTA', 'DENSO', '7', '8', 'HY', 'FUJITSU', 'JFE', 'ZENT', 'CASIO', 'Mobil 1', 'EDIFICE', ...italic,
  '10', '43', 'eni', 'MSC', 'Delphi',
]) {
  const path = new ShapePath()
  for (const c of font.getPath(text, 0, 0, 100).commands) {
    if (c.type === 'M') path.moveTo(c.x, c.y)
    else if (c.type === 'L') path.lineTo(c.x, c.y)
    else if (c.type === 'Q') path.quadraticCurveTo(c.x1, c.y1, c.x, c.y)
    else if (c.type === 'C') path.bezierCurveTo(c.x1, c.y1, c.x2, c.y2, c.x, c.y)
    else if (c.type === 'Z') path.currentPath.closePath()
  }
  const geometry = new ShapeGeometry(path.toShapes(), 4)
  if (italic.has(text)) geometry.applyMatrix4(new Matrix4().makeShear(0, 0, -0.19, 0, 0, 0))
  save(text, [{ geometry, color: 'ffffff' }])
}
// Draw the long, low lettering and slashed A in the same vector atlas as
// the racing numbers. These outlines follow both cars' curved panels.
function mark(name, d) {
  const { paths } = new SVGLoader().parse(`<svg><path d="${d}"/></svg>`)
  save(name, [{ geometry: new ShapeGeometry(paths[0].toShapes(), 5), color: 'ffffff' }])
}
mark('ALPINE', `
  M0 40L38 0H44L82 40H67L60 32H22L15 40Z M30 24H52L41 12Z
  M106 0H118V31H163L157 40H106Z
  M189 0H242Q258 0 258 14Q258 28 242 28H201V40H189Z M201 9V19H240Q246 19 246 14Q246 9 240 9Z
  M286 0H298V40H286Z M332 0H342L391 26V0H402V40H393L344 14V40H332Z
  M436 0H499V9H448V16H496V24H448V31H499V40H436Z`)
mark('Alpine A', 'M0 74L28 55H2L17 44H44L106 0H123L107 44H131L116 55H103L96 74H76L83 55H54L28 74Z M70 44H87L94 26Z')
const three = `
  M0 0H63Q89 0 89 21Q89 33 78 39Q91 44 91 58Q91 80 64 80H0V66H63Q74 66 74 57Q74 46 62 46H19V32H62Q72 32 72 23Q72 14 62 14H0Z
  M4 5V9H62Q78 9 78 23Q78 37 62 37H23V41H62Q80 41 80 57Q80 71 63 71H4V75H64Q85 75 85 58Q85 44 68 39Q83 34 83 21Q83 5 63 5Z`
mark('36', three + `
  M188 0V14H127Q116 14 116 25V31H163Q191 31 191 55Q191 80 163 80H128Q100 80 100 55V25Q100 0 127 0Z
  M184 5H127Q106 5 106 25V55Q106 75 128 75H163Q185 75 185 55Q185 36 163 36H111V25Q111 9 127 9H184Z
  M111 40H163Q180 40 180 55Q180 71 163 71H128Q111 71 111 55Z
  M116 45V55Q116 66 128 66H163Q174 66 174 55Q174 45 163 45Z`)
mark('37', three + `
  M100 0H191V13L140 80H120L171 14H100Z M104 5V9H181L130 75H136L186 11V5Z`)
mark('BWT', `
  M0 0H62Q93 0 93 27Q93 43 80 49Q98 55 98 75Q98 100 66 100H0Z
  M35 24V40H49Q58 40 58 32Q58 24 49 24Z M35 61V77H51Q60 77 60 69Q60 61 51 61Z
  M93 0H131L145 48L158 0H191L204 48L218 0H255L221 100H188L174 54L160 100H127Z
  M256 0H349V30H322V100H285V30H256Z`)
const { paths } = new SVGLoader().parse(readFileSync(new URL('../public/livery/red-bull.svg', import.meta.url), 'utf8'))
const layers = paths.map((p) => ({ geometry: new ShapeGeometry(p.toShapes(), 5), color: p.color.getHexString() }))
save('Red Bull', layers.slice(0, 4))
save('bulls', layers.slice(4, 9))
writeFileSync(new URL('../src/livery-decals.json', import.meta.url), JSON.stringify(result) + '\n')
console.log('Compiled', Object.keys(result).join(', '))
