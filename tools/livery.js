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
const { paths } = new SVGLoader().parse(readFileSync(new URL('../public/livery/red-bull.svg', import.meta.url), 'utf8'))
const layers = paths.map((p) => ({ geometry: new ShapeGeometry(p.toShapes(), 5), color: p.color.getHexString() }))
save('Red Bull', layers.slice(0, 4))
save('bulls', layers.slice(4, 9))
writeFileSync(new URL('../src/livery-decals.json', import.meta.url), JSON.stringify(result) + '\n')
console.log('Compiled', Object.keys(result).join(', '))
