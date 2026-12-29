import { BufferGeometry, Float32BufferAttribute } from 'three'
import { fingers, thumb as thumbFit, allowance, gripRadius, gripX, wrapGrip } from './hand.js'

// Pattern for a right driving glove. The palm, thumb and four fingers share
// their edges, including through the webbing. Only the cuff is open.
// Positions in mm in wheel space, then a weight per bone.
const names = [
  'wrist',
  'grip',
  'thumbBase',
  'thumb',
  'pad',
  ...fingers.flatMap(({ name }) => [name, name + 'PIP', name + 'DIP']),
]
const tau = 2 * Math.PI
const point = (a, b, t = 0.5) => a.map((v, i) => v + (b[i] - v) * t)
const average = (vs) => vs[0].map((_, i) => vs.reduce((s, v) => s + v[i], 0) / vs.length)
const loop = (n, fn) => Array.from({ length: n }, (_, i) => fn(i))
const weight = (a, b = a, t = 0) => names.map((name) => (name === a ? 1 - t : 0) + (name === b ? t : 0))

// Subdivide once, then relax the resulting vertices with the same Catmull-Clark
// stencil, including their skin weights. Keep the fabric seams separate in UV space.
function refine({ vertices, faces, cuff }, final = false) {
  const adjacent = vertices.map(() => ({ faces: [], edges: [] }))
  const edges = new Map()
  const centres = faces.map((f) => average(f.ids.map((i) => vertices[i])))
  const links = faces.map(({ ids }, j) =>
    ids.map((a, i) => {
      const b = ids[(i + 1) % 4]
      const key = Math.min(a, b) * vertices.length + Math.max(a, b)
      let e = edges.get(key)
      if (!e) {
        e = { a, b, mid: point(vertices[a], vertices[b]), faces: [] }
        edges.set(key, e)
        adjacent[a].edges.push(e)
        adjacent[b].edges.push(e)
      }
      e.faces.push(centres[j])
      adjacent[a].faces.push(centres[j])
      return e
    }),
  )
  const out = vertices.map((p, i) => {
    const { faces, edges } = adjacent[i]
    const n = edges.length
    if (!n) return p
    if (n !== faces.length) return point(p, average(edges.filter((e) => e.faces.length === 1).map((e) => e.mid)))
    return point(p, point(average(edges.map((e) => e.mid)), average(faces), 1 / 3), 3 / n)
  })
  if (final) return { vertices: out, faces, cuff }
  for (const e of edges.values()) e.id = out.push(e.faces.length === 2 ? point(e.mid, average(e.faces)) : e.mid) - 1
  const quads = []
  faces.forEach(({ ids, uv }, j) => {
    const c = out.push(centres[j]) - 1
    const centre = average(uv)
    const mid = uv.map((v, i) => point(v, uv[(i + 1) % 4]))
    for (let i = 0; i < 4; i++) {
      const prev = (i + 3) % 4
      quads.push({ ids: [ids[i], links[j][i].id, c, links[j][prev].id], uv: [uv[i], mid[i], centre, mid[prev]] })
    }
  })
  const hem = cuff.flatMap((id, i) => {
    const next = cuff[(i + 1) % cuff.length]
    return [id, edges.get(Math.min(id, next) * vertices.length + Math.max(id, next)).id]
  })
  return { vertices: out, faces: quads, cuff: hem }
}

function pattern() {
  const vertices = [],
    faces = []
  const add = (p, w, shade = 1) => vertices.push([...p, ...w, shade]) - 1
  const quad = (a, b, c, d, x0, x1, y0, y1) =>
    faces.push({
      ids: [a, b, c, d],
      uv: [
        [x0, y0],
        [x1, y0],
        [x1, y1],
        [x0, y1],
      ],
    })
  // Back and inside of hand. Each cross-section runs from the index
  // side to the little finger. The last row is the four knuckle saddles.
  // prettier-ignore
  const rows=[
    [[[158,-11,140],[171,-16,134],[175,-33,122],[170,-48,111],[158,-55,106]],
    [[143,-11,136],[132,-18,126],[125,-34,115],[132,-49,103],[144,-55,102]]],
    [[[153,9,108],[176,4,104],[183,-15,103],[177,-33,92],[166,-46,76]],
    [[123,-18,86],[118,-29,78],[125,-39,70],[138,-45,65],[155,-46,67]]],
    [[[157,24,76],[191,17,79],[190,0,77],[182.8,-21,71],[180,-37,64]],
    [[141,-15,21],[148,-26,26],[165,-29,26],[181,-36,31],[180,-44,50]]],
    [[[168,36,55],[197,26,62],[192,7,60],[188,-14,57],[191,-32,53]],
    [[143,8,17],[153,-1,24],[167,-13,25],[175,-28,27],[186,-34,36]]],
    [[[179,51,39],[184,29.3,42],[190,8,47],[191,-13,46],[195,-28,42]],
    [[155,27,23],[165,13,23],[174,1,24],[175,-18,22],[183,-31,27]]],
    [[[183,52,22],[188,29,27],[191,8,31],[191,-12,33],[188,-31,30]],
    [[174,44,19],[176,28,19],[178,9,18],[176,-11.5,19],[176,-28,20]]],
  ]
  const cross = rows.map(([back, inside], i) => {
    const path = (p, outer) =>
      loop(9, (j) => {
        const v = j % 2 ? point(p[(j - 1) / 2], p[(j + 1) / 2]) : [...p[j / 2]]
        if (j % 2 && outer && i >= 3) {
          const finger = (j - 1) / 2
          v[0] += [
            [5.2, 6, 5, 2.8],
            [11.9, 14, 13, 9.3],
            [15.4, 17.4, 17, 13],
          ][i - 3][finger]
          v[2] += [
            [1, 1.7, 1.6, 0.9],
            [3.3, 5.1, 5, 4.7],
            [9, 11, 12, 12],
          ][i - 3][finger]
        }
        const valley = j !== 0 && j !== 8 && j % 2 === 0
        const shade = outer
          ? (valley ? [0.84, 1, 0.94, 0.75, 0.62, 0.26] : [0.83, 1, 1, 1, 1.08, 1.03])[i]
          : i < 2
            ? 0.83
            : 0.55
        return add(v, weight('grip'), shade)
      })
    const d = path(back, true),
      p = path(inside, false)
    const m = loop(5, (j) => {
      if (j !== 0 && j !== 4 && i !== 5) return null
      const v = point(back[j], inside[j])
      v[0] += j === 0 ? -3 : j === 4 && i < 3 ? 2 : 0
      if (j === 4) {
        v[1] -= [2, 2, 5, 4, 3, 2][i]
      }
      if (i === 4 && j === 4) v.splice(0, 3, 192, -34, 36)
      if (i === 5 && j === 4) v.splice(0, 3, 185, -31, 23)
      if (i === 3 && j === 0) v.splice(0, 3, 145, 29, 24)
      if (i === 4 && j === 0) v.splice(0, 3, 155, 36, 25)
      return add(v, weight('grip'), j === 0 ? (i < 2 ? 0.86 : 0.55) : j === 4 ? 0.94 : 0.28)
    })
    return { d, p, m }
  })
  const y = [202, 166, 123, 78, 33, 3]
  for (let i = 0; i < cross.length - 1; i++) {
    const a = cross[i],
      b = cross[i + 1]
    for (let j = 0; j < 8; j++) {
      quad(a.d[j], a.d[j + 1], b.d[j + 1], b.d[j], 200 + 27 * j, 227 + 27 * j, y[i], y[i + 1])
      quad(a.p[j + 1], a.p[j], b.p[j], b.p[j + 1], 164 + 36 * j, 200 + 36 * j, 251 - i * 7, 244 - i * 7)
    }
    for (const j of [0, 4]) {
      if (j === 0 && (i === 1 || i === 2)) continue
      const side = (r) => (j === 4 ? [r.d[8], r.m[4], r.p[8]] : [r.p[0], r.m[0], r.d[0]])
      const u = side(a),
        v = side(b)
      for (let k = 0; k < 2; k++)
        quad(
          u[k],
          u[k + 1],
          v[k + 1],
          v[k],
          (j === 4 ? 416 : 134) + k * 33,
          (j === 4 ? 449 : 167) + k * 33,
          y[i],
          y[i + 1],
        )
    }
  }
  function extend(root, sections, thumb = false) {
    let prev = root,
      last = 252
    for (const [to, ring, w] of sections) {
      const ids = ring.map((p, j) => {
        const shade = thumb ? [1, 1, 0.83, 0.5, 0.5, 0.75, 0.93, 1] : [0.77, 1.12, 0.78, 0.36, 0.48, 0.65, 0.48, 0.36]
        return add(p, w, shade[j])
      })
      for (let j = 0; j < 8; j++) {
        const k = (j + 1) % 8
        const u = (j + (thumb ? 7 : 1)) % 8
        const x = thumb ? 4 : 496,
          step = thumb ? 14 : 14.75
        quad(prev[j], prev[k], ids[k], ids[j], x + u * step, x + (u + 1) * step, last, to)
      }
      prev = ids
      last = to
    }
    const mid = add(average(prev.map((i) => vertices[i].slice(0, 3))), sections.at(-1)[2])
    const x = thumb ? 25 : 524
    for (let i = 0; i < 8; i += 2) quad(prev[i], prev[i + 1], prev[(i + 2) % 8], mid, x, x + 5, 4, 8)
  }
  const { d, p, m } = cross.at(-1)
  for (let i = 0; i < 4; i++) {
    const j = i * 2
    const {
      name,
      points: [M, P, D, T],
      angles: [a, b, c],
      sizes: [proximal, distal, circ],
    } = fingers[i]
    const root = [d[j], d[j + 1], d[j + 2], m[i + 1], p[j + 2], p[j + 1], p[j], m[i]]
    const pip = name + 'PIP',
      dip = name + 'DIP'
    // Contact flattens the inside of each joint. Size the outside from the
    // girth, using the measured breadth for the flatter transverse axis.
    const wp = (proximal + 2 * allowance) * 0.53,
      wd = (distal + 2 * allowance) * 0.521
    const rp = ((2 * circ) / Math.PI - proximal + 2 * allowance) * 0.505,
      rd = (rp * distal) / proximal
    // prettier-ignore
    const rows=[
      [237,point(M,P,.425),a+9,wp, rp*1.1,weight('grip',name,.4)],
      [216,point(M,P,.57),a,wp,rp,weight('grip',name,.85)],
      [195,point(M,P,.81),a-6,wp*.97,rp*.95,weight(name)],
      [174,P,(a+b)*.5,wp*1.02,rp*1.03,weight(name,pip,.5)],
      [153,point(P,D,.28),b+9,wp*.97,rp*.96,weight(pip)],
      [132,point(P,D,.53),b,(wp+wd)*.49,(rp+rd)*.49,weight(pip)],
      [110,point(P,D,.78),b-4,wd,rd,weight(pip)],
      [91,D,(b+c)*.5,wd*1.03,rd*1.02,weight(pip,dip,.5)],
      [70,point(D,T,.27),c+4,wd,rd*.99,weight(dip)],
      [50,point(D,T,.59),c,wd*.98,rd*.94,weight(dip)],
      [29,point(D,T,.86),c,wd*.83,rd*.69,weight(dip)],
      [12,point(D,T,.988),c,wd*.57,rd*.47,weight(dip)],
      [4,point(D,T,1.05),c,wd*.23,rd*.18,weight(dip)],
    ]
    extend(
      root,
      rows.map(([t, [x, y, z], deg, width, r, skin]) => {
        const a = (deg * Math.PI) / 180
        const ring = loop(8, (k) => {
          const phi = (tau * (k - 1)) / 8
          const h = Math.cos(phi) * r
          const l = Math.sign(Math.sin(phi)) * Math.abs(Math.sin(phi)) ** 0.61 * width
          return [x + h * Math.cos(a), y - l, z + h * Math.sin(a)]
        })
        return [t, ring, skin]
      }),
    )
  }
  const [, a, b, c] = cross
  const branch = [a.d[0], b.d[0], c.d[0], c.m[0], c.p[0], b.p[0], a.p[0], a.m[0]]
  // Taper the palm into the thumb. Keep the web taut on the
  // inside of the rim as the heel rolls with the wrist.
  // prettier-ignore
  const thumb=[
    [228,[[141,3,83],[146,13,66],[157,25,44],[147,25,26],[142,11,16],[139,-8,24],[129,-11.5,49],[123,-13,70]],weight('grip','thumbBase',0.59)],
    [205,[[130,6,69],[137,16,56],[148,23,44],[143,24,28],[140,13,16],[137,-3,23],[124,-8,39],[119,-6,57]],weight('thumbBase','thumb',0.16)],
    [178,[[124,10,53],[129,20,47],[139,24,39],[143,23,26],[138,14,15],[133,2,23],[120,-4,36],[114,0,49]],weight('thumbBase','thumb',0.43)],
  ]
  const [base, ip, tip] = thumbFit.points
  const w = (thumbFit.sizes[0] + 2 * allowance) * 0.52
  // prettier-ignore
  for(const [t,[x,y,z],r,f,deg,tilt] of [
    [156,[123,15,32],14.4,0,79,53],
    [134,base,13.6,0,91,61],
    [109,point(base,ip,.39),13.05,0,100,68],
    [86,point(base,ip,.74),12.45,.12,111,74],
    [65,ip,w*1.034,.5,119,78],
    [46,point(ip,tip,.28),w,.87,129,66],
    [29,point(ip,tip,.57),w*.95,1,145,55],
    [17,point(ip,tip,.81),w*.8,1,157,48],
    [9,point(ip,tip,.98),w*.55,1,165,40],
    [4,point(ip,tip,1.04),w*.24,1,170,35],
  ]){
    const sweep=deg*Math.PI/180
    const curl=tilt*Math.PI/180
    const ring=loop(8,k=>{
      const phi=tau*(k-1)/8,side=r*Math.sin(phi),face=r*Math.cos(phi)
      const bend=face*Math.sin(curl)
      return [x+Math.sin(sweep)*side-Math.cos(sweep)*bend,y+Math.cos(sweep)*side+Math.sin(sweep)*bend,z+face*Math.cos(curl)]
    })
    const joint=t>134 ? weight('thumbBase','thumb',.74) : weight('thumb','pad',f)
    thumb.push([t,ring,joint])
  }
  extend(branch, thumb, true)
  // Follow the wrist opening in the same order as the gauntlet.
  const root = cross[0]
  const cuff = [root.m[0], ...root.p, root.m[4], ...root.d.slice().reverse()]
  const skin = refine(refine({ vertices, faces, cuff }), true)
  for (const p of skin.vertices) {
    // Blend across the palm along the forearm. The heel can roll with
    // the wrist while the knuckles and thumb pad remain on the rim.
    const d = Math.min(
      1,
      Math.max(0, (p[2] - 0.3 * p[1] - 40 - Math.max(0, 148 - p[0]) * 0.25 + Math.max(0, p[0] - 163) * 0.16) / 56),
    )
    const wrist = d * d * (3 - 2 * d)
    for (let j = 4; j < 3 + names.length; j++) p[j] *= 1 - wrist
    p[3] = wrist
    // Compress only the inner fabric against the handle. Taper the fit
    // over the last 6 mm of the pad so the outer knuckles stay rounded.
    const dx = p[0] - gripX,
      dz = p[2] - 4,
      r = Math.hypot(dx, dz)
    if (r > 27 || r < 0.1 || p[1] < -36) continue
    const t = Math.max(0, (r - 21) / 6, (-p[1] - 28) / 8)
    const mix = t * t * (3 - 2 * t)
    const fit = (gripRadius - 0.13 + (r - 20) * 0.012) / r
    p[0] = gripX + dx * (fit + (1 - fit) * mix)
    p[2] = 4 + dz * (fit + (1 - fit) * mix)
  }
  // Keep the entire contact arc rigid. Ease the rotation out above the knuckles.
  for (const p of skin.vertices) {
    const t = Math.min(1, Math.max(0, (p[2] - 32) / 68))
    p.splice(0, 3, ...wrapGrip(p, 1 - t * t * (3 - 2 * t)))
  }
  return skin
}

let template
export function handShell(b, arm, toLocal, offsetX, offsetY, height, seam) {
  template ??= pattern()
  const { vertices, faces } = template
  const side = arm.side
  const positions = [],
    uvs = [],
    indices = [],
    ids = new Map(),
    origins = []
  const local = vertices.map((v) => toLocal(v[0] * 0.001, v[1] * 0.001, v[2] * 0.001))
  // Match each vertex to the gauntlet at the wrist, including the mirrored hand.
  if (seam && seam.length !== template.cuff.length) throw new Error('Glove and cuff section sizes must match')
  if (seam)
    template.cuff.forEach((v, k) => {
      const index = side === 1 ? k : (seam.length - k) % seam.length
      local[v].copy(seam[index])
    })
  // Compute normals before duplicating vertices for the texture seams.
  const welded = new BufferGeometry()
  welded.setFromPoints(local)
  welded.setIndex(faces.flatMap(({ ids: [i, j, k, l] }) => (side > 0 ? [i, j, k, i, k, l] : [i, k, j, i, l, k])))
  welded.computeVertexNormals()
  const skin = vertices.map((v) => {
    const inf = names
      .map((n, i) => [side + n, v[3 + i]])
      .filter(([, w]) => w > 1e-5)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 4)
    return Object.fromEntries(inf)
  })
  if (seam) for (const id of template.cuff) skin[id] = { [side + 'wrist']: 1 }
  function corner(id, uv) {
    const [x, y] = uv
    const key = [id, x, y].join(',')
    if (!ids.has(key)) {
      ids.set(key, positions.length / 3)
      const p = local[id]
      origins.push(id)
      positions.push(p.x, p.y, p.z)
      arm.weights.push(skin[id])
      uvs.push((offsetX + (side < 0 && x > 116 && x < 490 ? 616 - x : x)) / 2048, 1 - (offsetY + y) / height)
    }
    return ids.get(key)
  }
  for (const { ids, uv } of faces) {
    const [i, j, k, l] = ids.map((id, n) => corner(id, uv[n]))
    if (side > 0) indices.push(i, j, k, i, k, l)
    else indices.push(i, k, j, i, l, k)
  }
  const g = new BufferGeometry()
  g.setAttribute('position', new Float32BufferAttribute(positions, 3))
  g.setAttribute('uv', new Float32BufferAttribute(uvs, 2))
  g.setIndex(indices)
  const normal = new Float32BufferAttribute(new Float32Array(positions.length), 3)
  origins.forEach((v, i) => normal.copyAt(i, welded.attributes.normal, v))
  g.setAttribute('normal', normal)
  b.emit(g, [1.38, 1.38, 1.4, 10])
  const tint = g.attributes.pigment
  if (tint)
    origins.forEach((v, i) => {
      const [x, , z] = vertices[v]
      const contact = Math.min(1, Math.max(0, (Math.hypot(x - gripX, z - 4) - 20) / 19))
      const shade = vertices[v].at(-1) * (0.5 + 0.5 * contact * (2 - contact))
      tint.setXYZ(i, shade * 1.38, shade * 1.38, shade * 1.4)
    })
}
