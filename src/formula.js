import { CatmullRomCurve3, LatheGeometry, Vector2, Vector3 } from 'three'
import { tyreRadius, tyreWidth } from './ride.js'
import { lettering, wrapLettering } from './lettering.js'
import { section } from './bodywork.js'
import { decal, navy, blue, red, yellow, white } from './livery.js'

const carbon = [0.012, 0.015, 0.020, 8],
  black = [0.003, 0.003, 0.004, 8],
  chrome = [0.29, 0.32, 0.36, 24],
  graphite = [0.208, 0.224, 0.256, 24]
const flame = [1.14, 0.103, 0.015, 27],
  ivory = [1, 0.86, 0.65, 27]
const sides = [-1, 1],
  axle = [0, 0, Math.PI / 2]

export function slick(b, s, front, sunny, alternate) {
  const h = tyreWidth(front) / 2,
    r = tyreRadius(front)
  const rubber = sunny ? [0.022, 0.023, 0.025, 8] : [0.019, 0.021, 0.024, 9]
  const sidewall = [0.018, 0.019, 0.021, 8]
  const compound = sunny ? [0.95, 0.67, 0.035, 8] : [0.035, 0.29, 0.8, 8]
  // Rounded shoulders and a convex sidewall, within the original physical
  // width/radius. The crown is almost flat; dry slicks have no drainage cuts.
  const edge = [
    [0.015 - h, 0.229], [0.008 - h, 0.24],
    [0.003 - h, 0.26], [-h, 0.282], [0.001 - h, 0.302],
    [0.005 - h, 0.322], [0.012 - h, r - 0.014],
    [0.022 - h, r - 0.005], [0.033 - h, r - 0.001],
  ]
  const profile = [...edge]
  if (sunny) profile.push([-h * 0.45, r - 0.0004], [0, r], [h * 0.45, r - 0.0004])
  else
    for (let i = -2; i <= 2; i++) {
      const x = i * h * 0.31
      profile.push([x - 0.005, r - 0.0005], [x - 0.002, r - 0.005], [x + 0.002, r - 0.005], [x + 0.005, r - 0.0005])
    }
  profile.push(...edge.toReversed().map(([x, y]) => [-x, y]))
  b.emit(new LatheGeometry(profile.map(([x, radius]) => new Vector2(radius, x)), 96).rotateZ(-Math.PI / 2), rubber)
  // Narrow, low-contrast rubber scrub marks, not the old shiny tread bands.
  if (sunny)
    for (let i = -3; i <= 3; i++) {
      const x = i * (h - 0.037) / 4
      b.patch(64, 1, (u, v) => {
        const a = u * Math.PI * 2
        const d = x + (v - 0.5) * 0.0011 + 0.0007 * Math.sin(9 * a + i)
        const radius = r - 0.0004 * Math.abs(d) / (h * 0.45) + 0.00025
        return [d, radius * Math.cos(a), radius * Math.sin(a)]
      }, [0.028, 0.029, 0.031, 8])
    }
  if (!sunny)
    for (const side of sides)
      for (let i = 0; i < 38; i++) {
        b.patch(
          6,
          1,
          (u, v) => {
            const a = ((i + 0.65 * u * u + 0.14 * v) * Math.PI * 2) / 38
            return [side * (0.014 + u * (h - 0.046)), (r + 0.0008) * Math.cos(a), (r + 0.0008) * Math.sin(a)]
          },
          [0.006, 0.008, 0.01, 8],
        )
      }
  // Raised bead/mould seams stay black. Compound colour belongs to the
  // printed lettering and two short shoulder marks, rather than a neon ring.
  for (const radius of [0.247, 0.319])
    b.ring(s * (h - (radius > 0.3 ? 0.004 : 0.005)), 0, 0, radius, 0.0008, sidewall, [0, Math.PI / 2, 0], 64)
  for (const [text, centre, span] of [['PIRELLI', 0, 1.48], [sunny ? 'P ZERO' : 'CINTURATO', Math.PI, sunny ? 1.55 : 1.98]]) {
    decal(b, text, (u, v) => {
      const a = centre - s * (u - 0.5) * span
      const radius = 0.272 + v * 0.032
      return [s * (h + 0.0006 - 0.001 * ((radius - 0.282) / 0.022) ** 2), radius * Math.cos(a), radius * Math.sin(a)]
    }, compound)
  }
  for (const a of [-Math.PI / 2, Math.PI / 2])
    b.patch(10, 1, (u, v) => {
      const t = a + (u - 0.5) * 0.43, radius = 0.299 + v * 0.002
      return [s * h, radius * Math.cos(t), radius * Math.sin(t)]
    }, compound)
  // Recessed 18-inch magnesium wheel, brake disc and ten slim spokes.
  const rim = [0.14, 0.17, 0.22, 24]
  b.cyl(0, 0, 0, 0.229, 2 * h - 0.052, black, 0.229, axle, 48)
  b.cyl(s * (h - 0.041), 0, 0, 0.187, 0.009, [0.12, 0.128, 0.14, 8], 0.187, axle, 48)
  b.ring(s * (h - 0.014), 0, 0, 0.222, 0.006, rim, [0, Math.PI / 2, 0], 64)
  for (let i = 0; i < 10; i++) {
    const a = i * Math.PI / 5
    b.rod([s * (h - 0.009), 0.047 * Math.cos(a), 0.047 * Math.sin(a)],
      [s * (h - 0.022), 0.216 * Math.cos(a + 0.13), 0.216 * Math.sin(a + 0.13)], 0.011, rim, 0.007, 6)
  }
  b.cyl(s * (h - 0.01), 0, 0, 0.053, 0.019, rim, 0.053, axle, 24)
  b.cyl(s * (h + 0.002), 0, 0, 0.031, 0.013, alternate ? yellow : [0.42, 0.16, 0.035, 24], 0.031, axle, 6)
  b.cyl(s * (h + 0.01), 0, 0, 0.014, 0.004, black, 0.014, axle, 12)
}

// Sweep an asymmetric section over the intakes and into the coke-bottle tail.
function sidepod(b, s, paint) {
  const shape = (t) => ({
    z: -.53 + 2.04 * t,
    centre: .47 - .18 * t ** 2,
    width: .29 - .16 * t ** 2 - .04 * Math.exp(-t*14),
    y: .46 - .09 * t + .025 * Math.exp(-t*12),
    top: .205 - .105 * t * t - .045 * Math.exp(-t*12),
    bottom: .145 - .035 * t - .055 * Math.exp(-t*12),
  })
  const skin = (u, t, lift = 0) => {
    const p = shape(t), a = u * Math.PI * 2, sn = Math.sin(a), cs = Math.cos(a)
    const undercut = 1 - .38 * Math.max(0, -sn)
    return [s * (p.centre + p.width * Math.sign(cs) * Math.abs(cs) ** .58 * undercut + lift), p.y + (sn >= 0 ? p.top : p.bottom) * Math.sign(sn) * Math.abs(sn) ** .74, p.z]
  }
  b.patch(64, 80, skin, paint)
  // Thin, horizontal intake opening and a rounded upper lip.
  b.round(s*.48,.565,-.543,.43,.098,.035,.040,black)
  b.round(s*.48,.617,-.552,.44,.014,.068,.007,paint)
  b.rod([s*.28,.522,-.55],[s*.30,.61,-.55],.006,carbon)
  b.rod([s*.67,.522,-.55],[s*.67,.61,-.55],.006,carbon)
  // The intake divides into a recessed radiator throat and a thin lip.
  for(let i=0;i<5;i++)b.box(s*(.34+i*.065),.564,-.561,.005,.060,.005,carbon)
  for(const [a,w,mat] of [[.25,.025,blue],[.025,.012,red]])
    b.patch(5,80,(u,t)=>skin(a+u*w,t,.004),mat)
  for(let i=0;i<8;i++) b.patch(18,2,(u,v)=>skin(.13+.15*u,.38+i*.043+.025*v,.004),black)
  decal(b,'ORACLE',(u,v)=>{
    const t=.43-s*(u-.5)*.61,p=shape(t),y=p.y+.025+(v-.5)*.13
    const sn=Math.sign(y-p.y)*Math.abs((y-p.y)/(y>=p.y?p.top:p.bottom))**(1/.74)
    return skin(Math.asin(Math.max(-.99,Math.min(.99,sn)))/(Math.PI*2),t,.007)
  },white)
  for (const t of [0,1]) b.patch(64,1,(u,v)=>{
    const p=shape(t),q=skin(u,t);return [mixPod(q[0],s*p.centre,v),mixPod(q[1],p.y,v),q[2]]
  },t ? carbon : paint)
  // Exposed floor/undercut and a narrowing coke-bottle exit behind the pod.
  b.patch(30,40,(u,v)=>{const p=shape(v);return[s*(.29+u*(.57-.19*v)),.095+.022*u*u,p.z]},carbon)
  b.tube(Array.from({length:40},(_,i)=>{const t=i/39;return[s*(.87-.22*t*t),.117,-.52+2.10*t]}),.009,carbon,false,48)
  b.tube(Array.from({length:40},(_,i)=>skin(.19,.12+.76*i/39,.002)),.0025,black,false,40)
}
const mixPod = (a,b,t) => a+(b-a)*t

export function frontSuspension(b, s, z) {
  // Taper both wishbones to the upright, with pickups inside the nose.
  for (const level of [0, 1]) {
    const upright = [s * 0.675, 0.244 + level * 0.205, z]
    const mounts = [
      [s * 0.09, 0.24 + level * 0.153, z - 0.454],
      [s * 0.094, 0.282 + level * 0.212, z + 0.398],
    ]
    for (const root of mounts) {
      // Flattened aerofoil wishbones catch a narrow highlight, as real
      // suspension members do, rather than looking like round scaffolding.
      const dx=upright[0]-root[0],dz=upright[2]-root[2],length=Math.hypot(dx,dz)
      b.patch(12,5,(u,v)=>{
        const a=u*Math.PI*2,chord=.033-.010*v
        return[root[0]+dx*v-dz/length*chord*Math.cos(a),root[1]+(upright[1]-root[1])*v+.009*Math.sin(a),root[2]+dz*v+dx/length*chord*Math.cos(a)]
      },carbon)
      const collar = root.map((v, i) => v + 0.16 * (upright[i] - v))
      b.rod(root, collar, 0.026, graphite)
    }
    b.oval(...upright, 0.05, 0.034, 0.033, graphite, null, 10)
  }
  const pushrod = [s * 0.111, 0.536, z + 0.16]
  b.rod(pushrod, [s * 0.67, 0.246, z], 0.017, graphite)
  b.rod(pushrod, [s * 0.193, 0.497, z + 0.138], 0.024, chrome)
  b.rod([s * 0.133, 0.388, z + 0.256], [s * 0.67, 0.345, z + 0.07], 0.011, chrome)
}

export function rearSuspension(b) {
  // Gearcase, dampers, heat shields and the inner pickup points.
  b.round(0, 0.394, 1.809, 0.354, 0.405, 0.42, 0.076, graphite)
  b.round(0, 0.495, 2.018, 0.302, 0.173, 0.073, 0.03, carbon)
  b.round(0, 0.487, 2.062, 0.224, 0.103, 0.02, 0.009, graphite)
  b.ring(0, 0.496, 2.078, 0.031, 0.006, chrome, [Math.PI / 2, 0, 0], 16)
  for (const s of sides) {
    b.rod([s * 0.09, 0.569, 1.779], [s * 0.101, 0.582, 1.986], 0.018, chrome)
    b.rod([s * 0.146, 0.38, 1.959], [s * 0.294, 0.38, 1.93], 0.044, chrome)
    b.rod([s * 0.295, 0.38, 1.93], [s * 0.555, 0.36, 1.75], 0.022, graphite)
    b.rod([s * 0.555, 0.36, 1.75], [s * 0.59, 0.36, 1.72], 0.024, chrome)
    for (const y of [0.442, 0.544])
      b.cyl(s * 0.122, y, 2.062, 0.012, 0.016, chrome, 0.012, [Math.PI / 2, 0, 0], 6)
    b.rod([s * 0.128, 0.355, 1.736], [s * 0.59, 0.355, 1.6], 0.035, graphite)
    b.rod([s * 0.218, 0.373, 1.946], [s * 0.28, 0.373, 1.938], 0.047, [0.25, 0.285, 0.34, 9])
    b.rod([s * 0.27, 0.373, 1.94], [s * 0.28, 0.373, 1.938], 0.049, chrome)
    b.rod([s * 0.169, 0.355, 1.736], [s * 0.24, 0.355, 1.714], 0.048, chrome)
    for (const y of [0.24, 0.49]) {
      const end = [s * 0.59, y, 1.606]
      const root = [s * 0.154, y + 0.063, 1.926]
      b.rod(root, end, 0.024, graphite, 0.014)
      b.rod(root, [s * 0.218, y + 0.056, 1.89], 0.027, chrome)
      b.rod([s * 0.55, y + 0.006, 1.636], end, 0.017, chrome)
      b.rod([s * 0.15, y, 1.147], end, 0.017, carbon)
      b.oval(...end, 0.035, 0.038, 0.036, chrome, null, 8)
    }
    b.rod([s * 0.177, 0.594, 1.844], [s * 0.59, 0.239, 1.61], 0.012, chrome)
    b.rod([s * 0.165, 0.589, 1.84], [s * 0.318, 0.5, 1.779], 0.028, graphite)
    b.rod([s * 0.091, 0.317, 2.054], [s * 0.632, 0.216, 1.889], 0.012, chrome)
    b.rod([s * 0.066, 0.211, 2.093], [s * 0.617, 0.369, 1.888], 0.011, graphite)
    b.box(s * 0.36, 0.281, 1.81, 0.59, 0.018, 0.349, carbon, 0, [-0.114, 0, 0])
  }
  const ramp = (x, v) => 0.071 + v * v * (0.05 + 0.064 * Math.sin(5.2 * x) ** 2)
  b.patch(
    32,
    8,
    (u, v) => {
      const x = (2 * u - 1) * 0.674
      return [x, ramp(x, v), 1.2 + v * 0.913]
    },
    carbon,
  )
  for (let i = -3; i <= 3; i++) {
    const x = i * 0.215
    b.patch(1, 8, (u, v) => [x, 0.036 + u * (ramp(x, v) - 0.036), 1.2 + v * 0.913], carbon)
  }
}

function transaxle(b, lamp) {
  rearSuspension(b)
  for (const s of sides) {
    b.rod([s * 0.137, 0.455, 1.856], [s * 0.244, 0.746, 1.928], 0.022, carbon)
    b.rod([s * 0.24, 0.723, 1.924], [s * 0.248, 0.768, 1.936], 0.026, chrome)
    b.cyl(s * 0.225, 0.595, 1.62, 0.061, 0.252, chrome, 0.054, [Math.PI / 2, 0, 0])
    b.cyl(s * 0.225, 0.595, 1.751, 0.048, 0.016, black, 0.048, [Math.PI / 2, 0, 0])
    b.ring(s * 0.225, 0.595, 1.749, 0.053, 0.005, [0.47, 0.34, 0.188, 24], [Math.PI / 2, 0, 0])
  }
  b.round(0, 0.297, 2.041, 0.148, 0.247, 0.155, 0.023, graphite)
  b.round(0, 0.297, 2.12, 0.121, 0.207, 0.019, 0.009, [0.124, 0.004, 0.002, 9])
  for (let i = -1; i <= 1; i++)
    for (let j = 0; j < 6; j++)
      b.cyl(i * 0.035, 0.214 + j * 0.033, 2.136, 0.0115, 0.014, lamp, 0.0115, [Math.PI / 2, 0, 0], 10)
}

export function formula(b, alternate, led = 28) {
  const paint = navy
  const lamp = [4.6, 0.073, 0.042, led]
  b.round(0, 0.098, 0.28, 1.56, 0.084, 2.38, 0.038, carbon)
  b.round(0, 0.27, 0.12, 0.56, 0.35, 3.40, 0.12, carbon)
  // Nose cap, wing stays and recessed front hubs.
  b.oval(0, 0.23, -2.55, 0.088, 0.066, 0.040, yellow)
  for (const s of sides) {
    b.box(s * 0.085, 0.15, -2.445, 0.029, 0.16, 0.185, carbon, 0, [-0.21, 0, 0])
    b.cyl(s * 0.66, 0.352, -1.8, 0.13, 0.087, carbon, 0.13, axle, 28)
    b.box(s * 0.843, 0.147, -2.56, 0.18, 0.016, 0.32, red, 0, [0.1, 0, 0])
    for (let i = 0; i < 3; i++) {
      b.box(s * (0.77 + i * 0.06), 0.18, -2.56, 0.014, 0.094, 0.27, carbon, 0, [0.16, 0, 0])
    }
  }
  // Tailored monocoque cross sections from the tapered nose to the gearbox.
  const stations = [
    [-2.55, 0.088, 0.23, 0.066],
    [-2.41, 0.112, 0.26, 0.088],
    [-1.42, 0.172, 0.405, 0.17],
    [-0.62, 0.31, 0.491, 0.21],
    [-0.32, 0.37, 0.474, 0.21],
    [0.26, 0.377, 0.51, 0.229],
    [0.45, 0.341, 0.615, 0.426],
    [0.548, 0.305, 0.656, 0.523],
    [0.777, 0.273, 0.674, 0.478],
    [1.56, 0.156, 0.475, 0.25],
    [1.97, 0.115, 0.39, 0.115],
  ]
  const shellAt = (z) => section(stations, z)
  b.patch(
    40,
    160,
    (u, v) => {
      const [z, w, h, r] = shellAt(-2.55 + 4.52 * v)
      const a = u * Math.PI * 2
      return [w * Math.cos(a), h + r * Math.sin(a), z]
    },
    paint,
  )
  for (const side of sides) {
    // Fine removable-panel joints and flush fasteners on the nose.
    for (const z of [-1.34,-.67]) {
      b.tube(Array.from({length:36},(_,i)=>{
        const [,w,h,r]=shellAt(z),a=.12+(Math.PI-.24)*i/35
        return[side*(w+.002)*Math.cos(a),h+(r+.002)*Math.sin(a),z]
      }),.002,black,false,36)
      const [,w,h,r]=shellAt(z),x=side*w*.65,y=h+r*Math.sqrt(1-.65**2)
      b.oval(x,y+.005,z,.008,.003,.008,graphite,null,10)
    }
    for (const [angle, span, mat] of [
      [0.66, 0.23, blue],
      [0.905, 0.042, red],
    ]) {
      b.patch(
        5,
        160,
        (u, v) => {
          const [z, w, h, r] = shellAt(-2.55 + 4.52 * v)
          const a = angle + u * span
          return [side * (w + 0.004) * Math.cos(a), h + (r + 0.004) * Math.sin(a), z]
        },
        mat,
      )
    }
    sidepod(b, side, paint)
    // The bull/sun emblem follows the engine cover above the sidepod.
    decal(b, 'bulls', (u, v, lift) => {
      const z = 0.97 - side * (u - 0.5) * 0.85
      const [, w, h, r] = shellAt(z)
      const y = h + r * (.27 + v * .58)
      const x = w * Math.sqrt(1 - ((y - h) / r) ** 2)
      return [side * (x + 0.009 + lift), y, z]
    })
  }
  decal(b, 'Red Bull', (u, v) => {
    const z = -1.08 - (v - 0.5) * 0.11, x = (u - 0.5) * 0.32
    const [, w, h, r] = shellAt(z)
    return [x, h + r * Math.sqrt(1 - (x / w) ** 2) + 0.008, z]
  }, white)
  // A yellow nose panel and a short red chevron meet the navy monocoque.
  for (const [start, end, mat] of [[-2.55, -2.03, yellow], [-2.03, -1.94, red]])
    b.patch(20, 8, (u, v) => {
      const z = start + (end - start) * v
      const [, w, h, r] = shellAt(z), a = Math.PI * u
      return [(w + 0.003) * Math.cos(a), h + (r + 0.003) * Math.sin(a), z]
    }, mat)
  transaxle(b, lamp)
  b.rod([0, 1.08, 0.506], [0, 1.274, 0.54], 0.035, carbon)
  b.cyl(0, 1.278, 0.609, 0.017, 0.024, [0.13, 0.14, 0.15, 8], 0.017, [Math.PI / 2, 0, 0], 10)
  b.round(0, 1.278, 0.54, 0.308, 0.055, 0.12, 0.021, black)
  // The number sits on the sloping centre fin.
  b.round(0, 1.014, 1.003, 0.174, 0.087, 0.171, 0.01, carbon, [0.502, 0, 0])
  lettering(b, '53', 0, 1.056, 1.026, 0.082, [2.8, 2.6, 2.35], -1.068)
  b.round(0, 0.687, -0.012, 0.507, 0.178, 0.794, 0.088, black)
  b.oval(0, 0.749, 0.08, 0.23, 0.118, 0.254, carbon)
  b.oval(0, 0.856, 0.115, 0.165, 0.191, 0.167, white)
  b.oval(0, 0.892, 0.058, 0.173, 0.089, 0.16, [0.006, 0.032, 0.052, 27])
  b.oval(0, 0.996, 0.112, 0.127, 0.063, 0.133, paint, null, 48)
  // Pinstripes over the driver's crown, visible under the T-cam.
  for (const side of sides) {
    for (const [a, width, material] of [
      [0.15, 0.27, red],
      [0.44, 0.08, yellow],
    ]) {
      b.patch(
        5,
        32,
        (u, v) => {
          const x = side * (a + u * width)
          const r = Math.sqrt(1 - x * x)
          return [
            0.127 * x,
            0.996 + 0.064 * r * Math.sin(Math.PI * v),
            0.112 + 0.134 * r * Math.cos(Math.PI * v),
          ]
        },
        material,
      )
    }
  }
  b.oval(0, 1.058, 0.426, 0.138, 0.100, 0.082, yellow)
  b.oval(0, 1.058, 0.398, 0.113, 0.077, 0.074, black)
  for(const s of sides)b.patch(20,5,(u,v)=>[s*(.12+.15*u),1.02+.025*Math.sin(v*Math.PI),.50+.11*v+.07*u],carbon)
  // Curved cockpit guard and centre support.
  b.rod([0, 0.66, -0.533], [0, 0.989, -0.41], 0.019, carbon, 0.015)
  // Small curved wind deflector ahead of the cockpit, with a sealed rim.
  const screen=(u,v)=>{const a=(u-.5)*Math.PI;return[.225*Math.sin(a),.695+.083*v,-.45-.075*Math.cos(a)+.018*v]}
  b.patch(32,6,screen,[.004,.012,.02,30])
  b.tube(Array.from({length:32},(_,i)=>screen(i/31,0)),.005,carbon,false,32)
  const guard = [
    [-0.306, 0.762, 0.306],
    [-0.315, 0.925, -0.17],
    [-0.195, 0.972, -0.353],
    [0, 0.989, -0.41],
    [0.195, 0.972, -0.353],
    [0.315, 0.925, -0.17],
    [0.306, 0.762, 0.306],
  ]
  b.tube(guard, 0.034, carbon, false, 64)
  b.tube(
    guard.map(([x, y, z]) => [x, y + 0.032, z]),
    0.004,
    blue,
    false,
    64,
  )
  const arch = new CatmullRomCurve3(guard.map((p) => new Vector3(...p)))
  decal(
    b,
    'ORACLE',
    (u, v) => {
      const { x, y, z } = arch.getPointAt(0.5 + (u - 0.5) * 0.178)
      const a = 0.46 + (v - 0.5) * 0.92
      return [x, y + 0.036 * Math.sin(a), z + 0.036 * Math.cos(a)]
    },
    white,
  )
  // Reinforced mounting foot and instrument binnacle below the halo.
  b.round(0, 0.708, -0.51, 0.104, 0.05, 0.108, 0.022, carbon)
  b.rod([0, 0.68, -0.54], [0, 0.816, -0.347], 0.033, graphite)
  for (const s of sides) {
    // Two-piece stalks, a dark bevel and an inset, angled mirror face.
    b.rod([s * 0.24, 0.651, -0.452], [s * 0.495, 0.79, -0.49], 0.017, carbon)
    b.rod([s * 0.495, 0.79, -0.49], [s * 0.515, 0.862, -0.49], 0.013, graphite)
    const mirror = [-0.16, -s * 0.23, 0]
    b.round(s * 0.535, 0.873, -0.49, 0.214, 0.084, 0.093, 0.028, alternate ? yellow : red, mirror)
    b.round(s * 0.526, 0.88, -0.449, 0.217, 0.088, 0.018, 0.009, carbon, mirror)
    b.round(s * 0.523, 0.882, -0.438, 0.199, 0.071, 0.009, 0.004, [0.65, 0.73, 0.84, 24], mirror)
    b.rod([s * 0.043, 1.263, 0.548], [s * 0.101, 1.256, 0.554], 0.012, ivory)
    frontSuspension(b, s, -1.8)
    b.round(s * 0.925, 0.195, -2.53, 0.018, 0.19, 0.45, 0.008, carbon, [0.12, 0, 0])
    b.patch(2,20,(u,v)=>[s*(.933+.003*u),.275+.009*u,-2.74+.43*v],paint)
    b.group(s * 0.937, 0.19, -2.53, (s * Math.PI) / 2, () => lettering(b, '53', 0, 0, 0, 0.061, white))
    // Swept rear endplates rise from the floor into twin vertical light strips.
    const rib = [
      [0.36, 0.25, 1.99, 2.18],
      [0.36, 0.405, 1.91, 2.24],
      [0.55, 0.69, 1.81, 2.285],
      [0.55, 0.877, 1.875, 2.25],
    ]
    b.patch(
      1,
      3,
      (u, v) => {
        const [x, y, z, end] = rib[Math.round(3 * v)]
        return [s * x, y, z + u * (end - z)]
      },
      carbon,
    )
    b.rod([s * 0.36, 0.405, 2.24], [s * 0.55, 0.69, 2.285], 0.012, graphite)
    b.round(s * 0.55, 0.785, 2.267, 0.034, 0.177, 0.043, 0.01, black)
    for (let i = 0; i < 9; i++) b.box(s * 0.55, 0.714 + i * 0.018, 2.29, 0.017, 0.012, 0.006, lamp)
    b.rod([s * 0.16, 0.51, 1.926], [s * 0.17, 0.755, 1.98], 0.017, graphite)
    // Forward floor fences and turning vanes behind the front tyres.
    for (let i = 0; i < 4; i++) {
      const x = s * (0.475 + i * 0.07)
      b.box(x, 0.237, -0.858 + i * 0.036, 0.013, 0.292, 0.315, carbon, 0, [-0.17, s * 0.22, 0])
      b.box(x, 0.385, -0.88 + i * 0.036, 0.018, 0.009, 0.303, paint, 0, [0, s * 0.22, 0])
    }
  }
  b.patch(
    40,
    12,
    (u, v) => {
      const x = (u - 0.5) * 1.84,
        a = Math.PI * 2 * v
      return [
        x,
        0.11 + 0.010 * Math.sin(a) + 0.018 * Math.cos(a) + 0.065 * x * x,
        -2.61 + 0.095 * Math.cos(a) + 0.11 * x * x,
      ]
    },
    carbon,
  )
  // Wrap the number over the inclined nose between two measured stations.
  wrapLettering(
    b,
    '53',
    (u, v) => {
      const a = Math.PI / 2 + (u - 0.5) * 1.27,
        t = 0.208 + 0.193 * v
      const z = -2.41 + .99 * t, [, w, h, r] = shellAt(z)
      return [
        (w + .003) * Math.cos(a),
        h + (r + .003) * Math.sin(a),
        z,
      ]
    },
    white,
  )
  b.patch(
    32,
    16,
    (u, v) => {
      const x = 1.09 * (u - 0.5),
        a = 2 * Math.PI * v
      return [x, 0.765 + 0.018 * Math.sin(a) + 0.023 * Math.cos(a) + x * x * 0.151, 1.94 + 0.14 * Math.cos(a)]
    },
    carbon,
  )
}

// Hinge coordinates are in body space. Both wings flatten on the straights.
export function wingFlaps(b, car) {
  const paint = navy
  b.movable(car.frontFlap, () => {
    for (let i = 0; i < 2; i++)
      b.patch(
        40,
        12,
        (u, v) => {
          const x = (u - 0.5) * 1.84,
            a = Math.PI * 2 * v
          return [
            x,
            0.051 * i + 0.007 * Math.sin(a) + 0.018 * Math.cos(a) + 0.065 * x * x,
            0.123 * i + 0.058 * Math.cos(a) + 0.11 * x * x,
          ]
        },
        i ? paint : carbon,
      )
  })
  b.movable(car.rearFlap, () => {
    b.patch(48,16,(u,v)=>{const x=(u-.5)*1.075,a=v*Math.PI*2;return[x,.048*Math.cos(a)+.008*Math.sin(a)+.025*x*x,.031*Math.sin(a)]},carbon)
    b.patch(48,2,(u,v)=>[(u-.5)*1.075,.050+.006*v,.003],red)
    decal(b, 'Red Bull', (u, v) => [(u - 0.5) * 0.64, (v - 0.5) * 0.065, .032], white)
  })
}

export function steeringWheel(b) {
  b.round(0, 0, 0, 0.302, 0.134, 0.042, 0.018, carbon)
  b.round(0, 0.026, 0.022, 0.184, 0.092, 0.012, 0.006, graphite)
  b.round(0, 0.023, 0.03, 0.175, 0.083, 0.012, 0.006, black)
  b.round(0, 0.071, 0.022, 0.027, 0.009, 0.02, 0.004, ivory)
  for (const s of sides) {
    b.round(s * 0.139, 0.002, 0, 0.052, 0.17, 0.062, 0.025, black)
    for (let i = 0; i < 3; i++)
      b.cyl(
        s * (0.096 + i * 0.016),
        0.046 - i * 0.022,
        0.029,
        0.009,
        0.009,
        [ivory, flame, chrome][i],
        0.009,
        [1.57, 0, 0],
        10,
      )
    // Fingers curl behind the grip. Stitching runs from the index knuckle to the cuff.
    const fabric = [0.019, 0.022, 0.028, 8],
      orange = [0.75, 0.012, 0.031, 8],
      seam = [0.93, 0.84, 0.74, 8]
    b.oval(s * 0.165, -0.006, 0.019, 0.044, 0.058, 0.052, fabric)
    for (let i = 0; i < 4; i++) {
      const y = 0.035 - 0.025 * i,
        x = 0.172 - 0.002 * (i - 1) ** 2
      b.tube(
        [
          [s * x, y, 0.042],
          [s * (x + 0.021), y, 0.017],
          [s * (x + 0.016), y, -0.019],
          [s * 0.148, y, -0.032],
        ],
        0.013,
        fabric,
        false,
        9,
      )
      b.oval(s * (x + 0.02), y, 0.021, 0.015, 0.011, 0.021, orange)
    }
    b.oval(s * 0.17, -0.007, 0.054, 0.03, 0.046, 0.017, orange, [0, 0, -s * 0.2])
    b.tube(
      [
        [s * 0.152, -0.041, 0.062],
        [s * 0.159, -0.008, 0.071],
        [s * 0.186, 0.026, 0.057],
      ],
      0.0025,
      seam,
      false,
      10,
    )
    b.tube(
      [
        [s * 0.156, -0.023, 0.045],
        [s * 0.136, 0.008, 0.057],
        [s * 0.119, 0.022, 0.048],
        [s * 0.117, 0.035, 0.027],
      ],
      0.016,
      fabric,
      false,
      12,
    )
    b.oval(s * 0.118, 0.028, 0.041, 0.016, 0.018, 0.018, fabric)
    b.tube(
      [
        [s * 0.142, -0.014, 0.063],
        [s * 0.129, 0.007, 0.071],
        [s * 0.117, 0.022, 0.063],
      ],
      0.003,
      orange,
      false,
      8,
    )
  }
}

export function sleeve(b) {
  // Local origin at the wrist, forearm extending towards the driver.
  b.cyl(0, 0.162, 0, 0.039, 0.324, [0.009, 0.025, 0.1, 8], 0.057)
  b.cyl(0, 0.04, 0, 0.041, 0.084, [0.014, 0.017, 0.024, 8], 0.046)
  b.cyl(0, 0.068, 0, 0.046, 0.012, red)
  b.cyl(0, 0.096, 0, 0.046, 0.006, carbon)
}

export function gearDisplay(b, segments) {
  const white = [1.05, 1.42, 1.51, 5]
  const centres = [
    [0, 1],
    [1, 0.5],
    [1, -0.5],
    [0, -1],
    [-1, -0.5],
    [-1, 0.5],
    [0, 0],
  ]
  segments.forEach((segment, i) => {
    const [x, y] = centres[i]
    b.movable(segment, () =>
      b.box(0.011 * x, 0.017 + 0.02 * y, 0.037, x ? 0.005 : 0.02, x ? 0.017 : 0.005, 0.002, white),
    )
  })
}

// A recessed row of shift lights along the top of the instrument panel.
export function shiftLights(b, lights) {
  lights.forEach((light, i) => {
    const colour = i < 5 ? [0.02, 1.35, 0.51, 5] : i < 10 ? [2, 0.038, 0.013, 5] : [0.2, 0.64, 2.1, 5]
    b.movable(light, () => b.oval((i - 6) * 0.012, 0.052, 0.038, 0.0045, 0.0045, 0.0045, colour, null, 8))
  })
}
