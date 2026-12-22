import { CatmullRomCurve3, LatheGeometry, Vector2, Vector3 } from 'three'
import { decal } from './livery.js'
import { section, mix, clamp01, bell, airfoil } from './bodywork.js'

const carbon = [0.012, 0.016, 0.022, 8], black = [0.003, 0.005, 0.008, 8]
const alloy = [0.46, 0.49, 0.53, 24], glass = [0.004, 0.008, 0.012, 30]
const smokedGlass = [0.007, 0.014, 0.022, 27]
// Linear paint colours: keep the light panels neutral and the racing colours
// saturated, including in Low where reflected scenery no longer lifts them.
const white = [0.80, 0.82, 0.84, 27], scarlet = [0.70, 0.008, 0.018, 27]
// Dedicated metallic finish keeps the emerald base deeper than the clearcoat
// used by the other cars. Surface 19 supplies fine flakes and softer reflections.
const amgGreen = [0.006, 0.27, 0.018, 19], amgBlack = [0.008, 0.012, 0.016, 27]
const vinyl = [0.97, 0.98, 1, 8], seam = [0.035, 0.043, 0.054, 8]
const sides = [-1, 1], axle = [0, 0, Math.PI / 2]

// z, half width, bonnet/deck height, fender crown. These are separate
// silhouettes, not a shared slab with badges swapped on top.
const amgSections = [
  [-2.373, .83, .55, .60], [-2.22, .95, .65, .76], [-1.90, 1.005, .72, .87],
  [-1.38, 1.024, .77, .92], [-.90, .97, .80, .85], [-.45, .93, .82, .84],
  [.20, .92, .83, .84], [.75, .99, .85, .91], [1.25, 1.018, .89, .98],
  [1.75, .99, .88, .94], [2.12, .95, .82, .84], [2.373, .85, .75, .76],
]
const porscheSections = [
  [-2.286, .79, .53, .59], [-2.12, .88, .61, .78], [-1.86, .93, .66, .90],
  [-1.20, .95, .73, .96], [-.72, .89, .80, .89], [-.2, .875, .82, .85],
  [.55, .90, .88, .94], [1.257, .95, .93, 1.035], [1.70, .94, .93, 1.015],
  [2.05, .89, .90, .92], [2.286, .79, .78, .81],
]
function coachwork(b, car, rows, paint) {
  const half = car.length / 2
  const width = (z) => section(rows, z)[1]
  const top = (x, z) => {
    const [, w, h, shoulder] = section(rows, z), u = Math.abs(x) / w
    return h + (shoulder - h) * bell(u - .83, .22) + .030 * (1 - u * u) - .060 * u ** 14
  }
  const arch = (z) => {
    let h = .145
    car.axles.forEach((a, i) => { const r = car.radii[i] + .043, d = Math.abs(z - a); if (d < r) h = Math.max(h, car.radii[i] + Math.sqrt(r * r - d * d)) })
    return h
  }
  const end = (x, z) => z - Math.sign(z) * .22 * (Math.abs(z) / half) ** 14 * (Math.abs(x) / width(z)) ** 4
  const side = (s, z, v, lift = 0) => {
    const w = width(z), waist = .055 * bell(z - .05, .82) * Math.sin(v * Math.PI) ** 2
    const x = w + .020 * Math.sin(v * Math.PI) - .060 * v ** 4 - waist
    return [s * (x + lift), mix(top(w, z), arch(z), v), end(x, z)]
  }
  const face = (x, y, sign = -1, lift = 0) => {
    const z = sign * half, v = clamp01((y - .16) / (top(x, z) - .16))
    const roll = .12 * (1 - v) ** 2 - .025 * Math.sin(v * Math.PI)
    return [x, y, end(x, z) - sign * roll + sign * lift]
  }
  const smooth = (t) => { t = clamp01(t); return t * t * (3 - 2 * t) }
  // Leave an actual cockpit opening: the painted bonnet must not become
  // a bright floor visible through the windscreen and bucket seats.
  for (const sign of sides) b.patch(28, 144, (u, v) => {
    const z = mix(half, -half, v), inner = .70 * smooth((z + (car.id === 'amg-gt3' ? .70 : 1.0)) / .18) * smooth(((car.id === 'amg-gt3' ? 1.37 : 1.56) - z) / .18)
    const x = sign * mix(inner, width(z), u)
    return [x, top(x, z), end(x, z)]
  }, paint)
  for (const s of sides) {
    b.patch(144, 12, (u, v) => side(s, mix(-half, half, u), v), paint)
    for (const [i, z] of car.axles.entries()) {
      const r = car.radii[i] + .047
      b.tube(Array.from({length: 45}, (_, j) => { const a = j / 44 * Math.PI, p = z + r * Math.cos(a); return [s * (width(p) + .004), car.radii[i] + r * Math.sin(a), p] }), .009, carbon, false, 64)
      // A recessed inner arch prevents a bright background through the body.
      b.patch(48, 1, (u, v) => { const a = u * Math.PI, p = z + r * Math.cos(a); return [s * (width(p) - v * .14), car.radii[i] + r * Math.sin(a), p] }, black)
    }
    b.round(s * .88, .13, .05, .15, .075, 2.12, .03, carbon)
    // Door gaps, shoulder creases and handles follow the actual outer skin.
    for (const z of [-.65, .71]) b.tube(Array.from({length: 18}, (_, i) => side(s, z + .035 * Math.sin(i / 17 * Math.PI), i / 17 * .94, .002)), .0018, seam, false, 24)
    b.tube(Array.from({length: 32}, (_, i) => side(s, mix(-.65, .73, i / 31), .90, .002)), .0018, seam, false, 36)
    b.round(s * (width(.48) + .008), .755, .48, .016, .025, .14, .008, carbon)
  }
  for (const sign of sides) b.patch(48, 18, (u, v) => {
    const x = (2 * u - 1) * width(sign * half), y = mix(.16, top(x, sign * half), v)
    return face(x, y, sign)
  }, paint)
  b.round(0, .105, 0, car.width - .13, .055, car.length - .13, .025, carbon)
  return { width, top, side, half, face }
}

// Rounded transverse sections with an arched roof, curved windscreen,
// separate side glass and real A/B/C pillars. Interiors remain visible.
function cabin(b, rows, paint, { roofStart, roofEnd, baseWidth = .79, bottom = .82, cage = false, singleSeat = false } = {}) {
  const start = rows[0][0], end = rows.at(-1)[0]
  const roof = (x, z, lift = 0) => { const [, y, w] = section(rows, z); return [x * w, y + .045 * (1 - x * x) + lift, z - .035 * (1 - x * x) * Math.sin((z - start) / (end - start) * Math.PI * 2)] }
  for (const [a, c, material] of [[start, roofStart, glass], [roofStart, roofEnd, paint], [roofEnd, end, smokedGlass]])
    b.patch(32, 24, (u, v) => roof(2 * u - 1, mix(a, c, v)), material)
  // A second laminated inner pane darkens the screen while leaving the dash
  // visible. The side/rear panes use a smoked reflective outer finish.
  b.patch(24,18,(u,v)=>roof(2*u-1,mix(start,roofStart,v),-.006),glass)
  b.patch(24,16,(u,v)=>roof(2*u-1,mix(roofStart,roofEnd,v),-.012),black)
  // Thin ceramic borders finish the glazing without making it opaque.
  for (const [a, c] of [[start, roofStart], [roofEnd, end]]) {
    for (const s of sides) b.patch(2, 24, (u, v) => roof(s * (.95 + .05 * u), mix(a, c, v), .005), black)
    for (const z of [a, c]) b.patch(32, 2, (u, v) => roof(2*u-1, z + (z === a ? 1 : -1) * .018*v, .005), black)
  }
  for (const s of sides) {
    const sidePoint = (z, v, lift = 0) => { const [, y, w] = section(rows, z); return [s * (mix(w, baseWidth, v) + lift), mix(y, bottom, v), z] }
    // Slanted pillars bound the window opening; no rectangular black cabin.
    const front = (v) => roofStart - .48 * v
    const back = (v) => roofEnd + .48 * v
    b.patch(18, 12, (u, v) => sidePoint(mix(start, front(v), u), v), paint)
    b.patch(26, 12, (u, v) => sidePoint(mix(front(v), back(v), u), v), smokedGlass)
    b.patch(18, 12, (u, v) => sidePoint(mix(back(v), end, u), v), paint)
    for (const edge of [front, back]) b.tube(Array.from({length: 20}, (_, i) => sidePoint(edge(i / 19), i / 19, .003)), .019, paint, false, 24)
    b.tube(Array.from({length: 60}, (_, i) => roof(s, mix(start, end, i / 59), .003)), .019, paint, false, 64)
    b.tube(Array.from({length: 18}, (_, i) => sidePoint(.40 + .035 * i / 17, i / 17, .006)), .014, carbon, false, 20)
    b.tube(Array.from({length: 48}, (_, i) => sidePoint(mix(start, end, i / 47), 1, .003)), .012, carbon, false, 48)
  }
  // Dashboard, recessed cockpit tub, bucket seats and roll cage.
  const interior = baseWidth / .79
  b.round(0, .53, .16, 1.30 * interior, .30, 1.55, .09, black)
  b.round(0, bottom - .025, -.51, 1.35 * interior, .15, .37, .075, carbon)
  for (const s of singleSeat ? [-1] : sides) {
    b.round(s * .33 * interior, bottom - .26, .22, .38 * interior, .12, .46, .06, carbon)
    b.round(s * .33 * interior, bottom - .02, .48, .38 * interior, .50, .15, .06, black, [-.13,0,0])
    b.round(s * .33 * interior, bottom + .25, .50, .23 * interior, .18, .11, .04, carbon)
    for (const d of sides) b.oval((s*.33+d*.15)*interior,bottom-.035,.40,.055*interior,.22,.11,carbon,[-.13,0,0],12)
    for (const d of [-1,1]) b.rod([s * .33 * interior + d * .08, bottom - .22, .25], [s * .33 * interior + d * .08, bottom + .21, .40], .014, scarlet)
  }
  b.ring(-.33 * interior, bottom + .12, -.37, .125, .017, carbon, [-.30,0,0],32)
  for (const a of [0,2.1,4.2]) b.rod([-.33*interior,bottom+.12,-.37],[-.33*interior+.115*Math.sin(a),bottom+.12+.115*Math.cos(a),-.37],.01,alloy)
  if (cage) {
    for (const s of sides) b.tube([[s*.65,.52,.78],[s*.64,1.10,.77],[s*.48,1.22,.72],[0,1.23,.72]],.018,alloy,false,24)
    b.rod([-.60,.63,.79],[.55,1.17,.77],.017,alloy)
    b.rod([.60,.63,.79],[-.55,1.17,.77],.017,alloy)
  }
  // Wiper and black screen gasket sit on the sloping glass.
  const p = roof(-.65,start+.07,.012), q = roof(.30,start+.23,.012)
  b.rod(p,q,.009,black)
  b.tube(Array.from({length:32},(_,i)=>roof(mix(-1,1,i/31),start+.012,.006)),.014,black,false,40)
  return roof
}
function mirrors(b, x, y, z, paint) {
  for (const s of sides) {
    b.rod([s * (x - .22), y - .11, z + .03], [s * (x - .05), y, z], .016, carbon)
    b.oval(s*x,y,z,.135,.06,.085,paint,[0,-s*.18,0],24)
    b.oval(s*x,y,z+.055,.11,.041,.018,alloy,[0,-s*.18,0],24)
  }
}
function rearWing(b, span, height, z, paint, swan = false) {
  for (const s of sides) {
    const support = swan ? [[s*.47,.88,z-.34],[s*.47,height+.12,z-.28],[s*.47,height+.13,z+.02],[s*.47,height,z+.07]] : [[s*.47,.83,z-.17],[s*.47,height-.02,z-.06]]
    const curve=new CatmullRomCurve3(support.map(p=>new Vector3(...p)))
    b.patch(8,28,(u,v)=>{
      const p=curve.getPoint(v),t=curve.getTangent(v),a=u*Math.PI*2
      return[p.x+.009*Math.cos(a),p.y+.048*Math.sin(a)*t.z,p.z-.048*Math.sin(a)*t.y]
    },carbon)
    b.patch(12,6,(u,v)=>[s*span/2,height-.055+v*.19,z-.19+u*.38+.04*Math.sin(v*Math.PI)],paint)
  }
  airfoil(b,span,.38,height,z,carbon,.025,.02)
  airfoil(b,span-.02,.13,height+.06,z+.15,paint,.02,.02)
}
function diffuser(b, car, body) {
  const z = car.length / 2
  b.patch(32,12,(u,v)=>[(u-.5)*(car.width-.20),.10+.17*v*v,z-.62+.60*v],carbon)
  for (let i=-3;i<=3;i++) b.patch(1,12,(u,v)=>[i*.23,.09+u*(.04+.17*v*v),z-.62+.60*v],carbon)
  b.patch(40,8,(u,v)=>{
    const x=(u-.5)*(body ? car.width-.24 : 1.27),y=.20+.16*v+.06*(Math.abs(x)/.85)**2
    return body ? body.face(x,y,1,.012) : [x,y,z-.025]
  },carbon)
}
function fasciaInset(b, body, cx, cy, w, h, power = .45) {
  const surface = (x, y, lift = .012) => body.face(x,y,-1,lift)
  const outline = Array.from({length:64},(_,i)=>{
    const a=i/64*Math.PI*2
    return surface(cx+w/2*Math.sign(Math.cos(a))*Math.abs(Math.cos(a))**power,cy+h/2*Math.sign(Math.sin(a))*Math.abs(Math.sin(a))**power)
  })
  b.patch(64,8,(u,v)=>{
    const a=u*Math.PI*2
    return surface(cx+w/2*Math.sign(Math.cos(a))*Math.abs(Math.cos(a))**power*v,cy+h/2*Math.sign(Math.sin(a))*Math.abs(Math.sin(a))**power*v)
  },black)
  b.tube(outline,.005,carbon,true,96)
  // A bevel catches light around the dark throat instead of reading as a decal.
  b.patch(64,3,(u,v)=>{
    const a=u*Math.PI*2,r=1+.035*v
    return surface(cx+w/2*Math.sign(Math.cos(a))*Math.abs(Math.cos(a))**power*r,cy+h/2*Math.sign(Math.sin(a))*Math.abs(Math.sin(a))**power*r,.012+.009*Math.sin(v*Math.PI))
  },carbon)
  return surface
}
function topLouvres(b, top, x, z, w, count, step=.065) {
  for(let i=0;i<count;i++) b.patch(12,2,(u,v)=>{const px=x+(u-.5)*w,pz=z+i*step+(v-.5)*.032;return[px,top(px,pz)+.006+.012*Math.sin(v*Math.PI),pz]},carbon)
}
function bonnetDetails(b, top, { front, back, width, latches = true }) {
  // Fine reveals and flush catches give the broad bonnet a readable scale.
  for (const s of sides) {
    b.tube(Array.from({length:36},(_,i)=>{
      const t=i/35,z=mix(front,back,t),x=s*(width-.055*Math.sin(t*Math.PI))
      return [x,top(x,z)+.003,z]
    }),.0016,seam,false,40)
    if (latches) for (const z of [front+.16,back-.16]) {
      const x=s*(width-.065),y=top(x,z)
      b.oval(x,y+.005,z,.024,.004,.037,carbon,null,12)
      b.cyl(x,y+.009,z,.009,.004,alloy,.009,null,8)
      b.rod([x-.011,y+.012,z],[x+.011,y+.012,z],.0025,alloy)
    }
  }
  b.tube(Array.from({length:36},(_,i)=>{const x=mix(-width,width,i/35);return[x,top(x,back)+.003,back]}),.0016,seam,false,40)
}
function lampCover(b, surface, nu=24) {
  // A convex transparent outer lens, a perimeter seal and separate optics.
  b.patch(nu,8,(u,v)=>surface(u,v,.052+.012*Math.sin(u*Math.PI)*Math.sin(v*Math.PI)),glass)
  const edge=[]
  for(let i=0;i<16;i++)edge.push(surface(i/15,0,.032))
  for(let i=0;i<16;i++)edge.push(surface(1-i/15,1,.032))
  b.tube(edge,.004,black,true,40)
}
function brakeDucts(b, car, top) {
  for (const s of sides) {
    const z = car.axles[0]+.43
    b.patch(20,8,(u,v)=>{const px=s*(.72+u*.20),pz=z+.20*v;return[px,top(px,pz)+.008,pz]},black)
    for(let i=0;i<3;i++)b.box(s*.86,.52+i*.06,z+.08,.015,.025,.20,carbon)
  }
}

function amg(b,car,alternate,led) {
  const paint=alternate?[.004,.17,.035,19]:amgGreen
  const body=coachwork(b,car,amgSections,paint),{top,half}=body
  bonnetDetails(b,top,{front:-2.12,back:-.72,width:.57})
  const roof=cabin(b,[[-.70,.83,.76],[-.48,1.01,.71],[-.18,1.20,.62],[.05,1.245,.61],[.48,1.23,.63],[.78,1.16,.65],[1.37,.89,.77]],paint,{roofStart:-.18,roofEnd:.62,bottom:.83,cage:true})
  // Clean green road-car finish on the GT3 body: black roof, no racing graphics.
  b.patch(28,24,(u,v)=>roof(mix(-.96,.96,u),mix(-.18,.62,v),.004),amgBlack)
  // Rounded Panamericana opening, vertical slats and three-pointed star.
  const front=fasciaInset(b,body,0,.385,1.24,.32,.67)
  for(let i=-7;i<=7;i++){const x=i*.074;b.tube(Array.from({length:18},(_,j)=>front(mix(x,x*.90,j/17),mix(.25,.525,j/17),.027)),.007,alloy,false,24)}
  for(let i=0;i<7;i++)b.tube(Array.from({length:24},(_,j)=>front(mix(-.56,.56,j/23),.27+i*.035,.017)),.002,[.04,.05,.06,8],false,24)
  const badge=front(0,.39,.038)
  b.ring(...badge,.096,.007,alloy,null,48)
  for(let i=0;i<3;i++){const a=i*Math.PI*2/3;b.rod(badge,front(.090*Math.sin(a),.39+.090*Math.cos(a),.040),.009,alloy,.002,8)}
  fasciaInset(b,body,0,.197,1.27,.065,.5)
  b.patch(48,5,(u,v)=>{const x=(2*u-1)*1.01;return[x,.112+.015*Math.sin(v*Math.PI),-half-.10+.35*v+.12*(Math.abs(x)/1.01)**4]},carbon)
  for(const s of sides){
    fasciaInset(b,body,s*.73,.31,.16,.20,.55)
    // Swept, recessed headlight housings; the LED follows their curved rim.
    const lamp=(a,r,lift=.012)=>{const x=s*(.735+.15*Math.cos(a)*r),z=-2.08+(.085*Math.sin(a)+.11*Math.cos(a))*r;return[x,top(x,z)+lift,z]}
    b.patch(40,8,(u,v)=>lamp(u*Math.PI*2,v),black)
    b.tube(Array.from({length:36},(_,i)=>lamp(Math.PI*.14+i/35*Math.PI*1.72,.87,.035)),.005,[1.2,1.4,1.6,5],false,40)
    for(let i=0;i<3;i++){const x=s*(.65+i*.075),z=-2.08+(i-1)*.055;b.oval(x,top(x,z)+.033,z,.021,.008,.018,[1.2,1.4,1.6,5],null,12)}
    b.patch(40,8,(u,v)=>lamp(u*Math.PI*2,v,.042+.012*(1-v*v)),glass)
    b.tube(Array.from({length:40},(_,i)=>lamp(i/40*Math.PI*2,1,.014)),.004,black,true,40)
    topLouvres(b,top,s*.38,-1.23,.43,6,.070)
    topLouvres(b,top,s*.86,-1.52,.18,5,.075)
    // The front wheel outlet and its horizontal strake define the AMG flank.
    b.patch(20,8,(u,v)=>body.side(s,-.91+.30*u,.18+.27*v,.008),black)
    b.patch(20,2,(u,v)=>body.side(s,-.90+.28*u,.31+.025*v,.014),alloy)
    b.cyl(s*.94,.23,.70,.049,.12,alloy,.045,axle,32)
    b.ring(s*1.004,.23,.70,.043,.005,carbon,[0,Math.PI/2,0],32)
    // Tail lights wrap the rounded rear haunch rather than floating off it.
    b.patch(28,6,(u,v)=>body.face(s*(.43+.40*u),.625+.09*v,1,.009),black)
    for(const y of [.643,.687])b.tube(Array.from({length:28},(_,i)=>body.face(s*(.46+.35*i/27),y+.008*Math.sin(i/27*Math.PI),1,.018)),.007,[2.1,.008,.003,led],false,32)
    for(let j=0;j<2;j++) b.patch(12,2,(u,v)=>[s*(.80+.20*u),.19+.075*j+.015*v,-2.16+.30*u],carbon)
  }
  brakeDucts(b,car,top);mirrors(b,1.03,1.00,-.41,amgBlack)
  rearWing(b,1.94,1.27,1.99,carbon);diffuser(b,car,body)
  b.patch(32,8,(u,v)=>body.face((u-.5)*.47,.38+.13*v,1,.008),carbon)
  const badgeRear=body.face(0,.64,1,.015)
  b.ring(...badgeRear,.058,.004,alloy,null,32)
  for(let i=0;i<3;i++){const a=i*Math.PI*2/3;b.rod(badgeRear,body.face(.054*Math.sin(a),.64+.054*Math.cos(a),1,.018),.005,alloy,.001,8)}
  decal(b,'AMG',(u,v)=>body.face(.44+(u-.5)*.24,.49+v*.045,1,.015),alloy)
  for(const s of sides)b.patch(20,5,(u,v)=>body.face(s*(.55+.25*u),.39+.08*v,1,.014),black)
}

function porsche(b,car,alternate,led) {
  const paint=alternate?[.045,.39,.48,27]:white
  const body=coachwork(b,car,porscheSections,paint),{top,half,side}=body
  bonnetDetails(b,top,{front:-2.02,back:-1.02,width:.49,latches:false})
  const roof=cabin(b,[[-1.00,.81,.74],[-.72,1.01,.69],[-.38,1.22,.61],[-.10,1.277,.605],[.27,1.263,.61],[.58,1.20,.63],[.89,1.08,.68],[1.34,.94,.75],[1.56,.91,.77]],paint,{roofStart:-.38,roofEnd:.58,bottom:.83,cage:true})
  // The roof guides are small fins, not a second roof surface.
  for(const s of sides)b.patch(2,20,(u,v)=>{const p=roof(s*.57,mix(-.27,.52,v),.006);p[1]+=.024*Math.sin(Math.PI*v)*u;return p},carbon)
  for(const s of sides){
    // 911 elliptical recessed lamp cups, following the sloped fender.
    const lens=(a,r,lift=.013)=>{const x=s*.682+.137*Math.cos(a)*r,z=-1.95+.177*Math.sin(a)*r;return[x,top(x,z)+lift,z]}
    b.patch(48,8,(u,v)=>lens(u*Math.PI*2,v),black)
    b.patch(48,2,(u,v)=>lens(u*Math.PI*2,.88+v*.06,.020),alloy)
    b.patch(48,1,(u,v)=>lens(u*Math.PI*2,.80+v*.022,.048),[.8,.95,1.1,5])
    for(const dx of [-1,1])for(const dz of [-1,1]){const x=s*.682+dx*.045,z=-1.95+dz*.060;b.oval(x,top(x,z)+.052,z,.018,.009,.021,[1.2,1.4,1.6,5],null,16)}
    b.patch(40,8,(u,v)=>lens(u*Math.PI*2,v,.045+.025*(1-v*v)),glass)
    b.tube(Array.from({length:48},(_,i)=>lens(i/48*Math.PI*2,1,.018)),.005,black,true,48)
    // Large hood air exits, curved channel walls and supporting vanes.
    b.patch(20,18,(u,v)=>{const z=-1.74+.66*v,x=s*(.10+u*(.28+.07*v));return[x,top(x,z)+.007,z]},black)
    for(const edge of [0,1])b.patch(16,3,(u,v)=>{const z=-1.74+.66*u,x=s*(edge?.38+.07*u:.10);return[x,top(x,z)+.01+v*.045*Math.sin(u*Math.PI),z]},paint)
    topLouvres(b,top,s*.83,-1.47,.17,6,.067)
    b.patch(24,2,(u,v)=>side(s,mix(-.65,.72,u),.78+.12*v,.006),scarlet)
    decal(b,'GT3 RS',(u,v)=>side(s,-s*(u-.5)*1.04,.80+(1-v)*.075,.012),vinyl)
    // Front bumper intakes and canards.
    fasciaInset(b,body,s*.61,.32,.27,.25,.48)
    b.tube(Array.from({length:20},(_,i)=>body.face(s*(.55+.18*i/19),.485,-1,.020)),.006,[.9,1,1.1,5],false,24)
    for(let j=0;j<2;j++)b.patch(18,3,(u,v)=>[s*(.69+.23*u),.18+j*.085+.015*v,-2.27+.29*u+.08*v],carbon)
    // RS fender extraction behind the front wheel and rear quarter vent.
    b.patch(20,12,(u,v)=>side(s,-.82+.30*u+.08*v,.12+.38*v*(.75+.25*u),.008),black)
    b.patch(18,12,(u,v)=>side(s,.65+.34*u+.08*v,.06+.33*v*(.45+.55*u),.008),black)
    for(let j=0;j<3;j++){
      b.patch(12,2,(u,v)=>side(s,-.76+.22*u+.022*j,.20+j*.085+.014*v,.020),carbon)
      b.patch(12,2,(u,v)=>side(s,.75+.20*u+.018*j,.11+j*.072+.014*v,.020),carbon)
    }
    b.cyl(s*.14,.25,half+.023,.055,.13,alloy,.055,[Math.PI/2,0,0],32)
    b.cyl(s*.14,.25,half+.09,.043,.008,black,.043,[Math.PI/2,0,0],24)
  }
  const front=fasciaInset(b,body,0,.31,.89,.23,.48)
  for(let i=-8;i<=8;i++)b.rod(front(i*.050,.23,.017),front(i*.050,.40,.017),.003,[.07,.08,.09,8])
  for(let i=0;i<5;i++)b.tube(Array.from({length:24},(_,j)=>front(mix(-.43,.43,j/23),.24+i*.034,.017)),.0025,[.07,.08,.09,8],false,24)
  b.patch(48,5,(u,v)=>{const x=(2*u-1)*.94;return[x,.13+.02*v,-half-.055+.25*v+.10*(Math.abs(x)/.94)**4]},carbon)
  b.patch(48,4,(u,v)=>body.face((u-.5)*1.58,.742+.046*v,1,.010),black)
  b.patch(48,2,(u,v)=>body.face((u-.5)*1.56,.758+.013*v,1,.018),[2.5,.003,.006,led])
  decal(b,'PORSCHE',(u,v)=>body.face((u-.5)*.64,.66+v*.042,1,.014),alloy)
  b.patch(28,6,(u,v)=>body.face((u-.5)*.48,.43+.115*v,1,.010),carbon)
  for(const s of sides){
    b.patch(20,6,(u,v)=>body.face(s*(.54+.25*u),.40+.16*v,1,.014),black)
    for(let i=0;i<4;i++)b.tube(Array.from({length:16},(_,j)=>body.face(s*(.56+.21*j/15),.425+i*.035,1,.020)),.003,carbon,false,16)
  }
  for(let i=-9;i<=9;i++)b.patch(2,12,(u,v)=>{const x=i*.045+(u-.5)*.016,z=1.53+.48*v;return[x,top(x,z)+.007,z]},carbon)
  b.oval(0,top(0,-1.98)+.012,-1.98,.026,.008,.039,[.7,.43,.045,24],null,16)
  mirrors(b,.99,1.02,-.58,carbon);rearWing(b,1.84,1.42,1.80,carbon,true);diffuser(b,car,body)
}

// The prototype is built from separated fender pods, a suspended nose and
// an enclosed teardrop canopy. Air remains visibly open beneath the bridge.
function toyota(b,car,alternate,led) {
  const paint=alternate?white:scarlet, half=car.length/2
  const podRows=[[-2.45,.59,.22],[-2.22,.73,.26],[-1.60,.87,.27],[-1.12,.80,.26],[-.72,.60,.21],[.25,.62,.22],[1.0,.84,.27],[1.54,.87,.27],[2.10,.77,.24],[2.45,.62,.20]]
  const pod=(s,u,z,lift=0)=>{
    const[,height,radius]=section(podRows,z),q=2*u-1
    return[s*(.73+radius*q),height-.07*q*q-.12*Math.min(0,q)**2+lift,z-Math.sign(z)*.10*(Math.abs(z)/half)**16*q**4]
  }
  const podFace=(s,u,y,z,lift=0)=>{
    const p=pod(s,u,z),v=clamp01((y-.15)/(p[1]-.15))
    return[p[0],y,p[2]-Math.sign(z)*.14*(1-v)**2+Math.sign(z)*lift]
  }
  for(const s of sides){
    b.patch(36,140,(u,v)=>pod(s,u,mix(-half,half,v)),paint)
    // Close the rounded pod noses; lamps sit in these front faces rather
    // than standing up like fins on the top of the fenders.
    for(const z of [-half,half])b.patch(32,8,(u,v)=>{
      const p=pod(s,u,z);return podFace(s,u,mix(.15,p[1],v),z)
    },paint)
    // Outer sill and the curved arch opening track the actual tyre geometry.
    b.patch(160,10,(u,v)=>{
      const z=mix(-half,half,u),p=pod(s,1,z),x=Math.abs(p[0])
      let lower=.13
      car.axles.forEach((a,i)=>{const d=Math.abs(z-a),r=car.radii[i]+.043;if(d<r)lower=Math.max(lower,car.radii[i]+Math.sqrt(r*r-d*d))})
      return[s*(x-.035*v*v),mix(p[1],lower,v),p[2]]
    },paint)
    // Close the inner walls into the central tub, leaving the nose tunnels open.
    b.patch(100,8,(u,v)=>{const z=mix(-half,half,u),p=pod(s,0,z);return[mix(p[0],s*.34,v),mix(p[1],.22,v),p[2]]},carbon)
    for(const [i,z]of car.axles.entries()){const r=car.radii[i]+.043;b.tube(Array.from({length:40},(_,j)=>{const a=j/39*Math.PI,pz=z+r*Math.cos(a);return[s*(Math.abs(pod(s,1,pz)[0])+.003),car.radii[i]+r*Math.sin(a),pz]}),.006,carbon,false,48)}
    b.patch(10,110,(u,v)=>{const z=mix(-half+.07,half-.1,v),sweep=.09*Math.sin(v*Math.PI*2);return pod(s,.48+sweep+.40*u,z,.004)},white)
    // Side cooling inlet ahead of each rear wheel, surrounded by a fairing.
    b.patch(24,12,(u,v)=>{const z=.34+.65*u,p=pod(s,1,z);return[p[0]+s*.005,.26+v*(p[1]-.30),z]},black)
    b.round(s*.87,.21,.08,.19,.16,1.52,.04,carbon)
    decal(b,'TOYOTA',(u,v)=>[s*.965,.29+v*.12,-s*(u-.5)*.8],vinyl)
    // Narrow swept headlamp band and lower endurance lamp clusters.
    const light=(u,v,lift=.016)=>{
      const q=.065+.87*u,p=pod(s,q,-half)
      return podFace(s,q,p[1]-.105+.075*v,-half,lift)
    }
    b.patch(32,8,(u,v)=>light(u,v,.012),black)
    b.patch(32,1,(u,v)=>light(u,.86+.045*v,.071),[1.2,1.4,1.6,5])
    for(let i=0;i<3;i++){
      const p=light(.48+i*.16,.38,.073)
      b.ring(...p,.021,.004,alloy,[0,0,0],16)
      b.oval(...p,.016,.018,.008,[1.8,2,2.2,5],null,12)
    }
    lampCover(b,light)
    // Lower lamp pockets and brake ducts form a recessed black face below
    // the hammerhead signature instead of a tall, flat red end panel.
    b.patch(24,10,(u,v)=>{const q=.12+.76*u,p=pod(s,q,-half);return podFace(s,q,mix(.23,p[1]-.14,v),-half,.008)},black)
    for(const q of [.32,.58]){
      const p=podFace(s,q,.305,-half,.022)
      b.ring(...p,.034,.004,alloy,null,24)
      b.oval(...p,.027,.027,.008,[.7,.85,1,5],null,16)
    }
    // Panel joints and flush fender catches follow the changing pod width.
    b.tube(Array.from({length:40},(_,i)=>pod(s,.08,mix(-half+.16,-.76,i/39),.006)),.003,black,false,40)
    for(const z of [-2.05,1.96]){
      const p=pod(s,.66,z,.008)
      b.oval(...p,.024,.004,.031,carbon,null,12)
      b.cyl(p[0],p[1]+.005,p[2],.009,.004,alloy,.009,null,8)
    }
    for(let i=0;i<6;i++)b.patch(8,2,(u,v)=>pod(s,.28+.44*u,-1.25+i*.065+.025*v,.014),carbon)
    const tail=(u,v,lift=.012)=>{
      const q=.065+.87*u,p=pod(s,q,half)
      return[p[0],p[1]-.065+.025*v,half-.035*(2*q-1)**2+lift]
    }
    b.patch(24,4,(u,v)=>tail(u,v),black)
    b.patch(24,2,(u,v)=>tail(.025+.95*u,.18+.64*v,.018),[2.5,.004,.005,led])
    // Recessed rear cooling outlets break up the pod end panels.
    b.patch(20,8,(u,v)=>{
      const q=.14+.72*u,p=pod(s,q,half)
      return[p[0],mix(.22,p[1]-.13,v),half-.035*(2*q-1)**2+.007]
    },black)
    for(let i=0;i<4;i++)b.patch(20,1,(u,v)=>{
      const q=.16+.68*u,p=pod(s,q,half)
      return[p[0],mix(.24,p[1]-.15,i/3)+v*.007,half-.035*(2*q-1)**2+.012]
    },carbon)
    b.patch(18,4,(u,v)=>[s*(.78+.22*u),.14+.035*v,-half+.10+.40*u+.10*v],carbon)
  }
  const noseRows=[[-2.45,.48,.43],[-2.20,.49,.48],[-1.75,.45,.54],[-1.12,.40,.62],[-.70,.38,.69],[.0,.41,.70],[.80,.40,.70],[1.60,.30,.63],[2.25,.18,.43]]
  const nose=(u,z,lift=0)=>{const[,w,h]=section(noseRows,z),x=(u*2-1)*w;return[x,h+.045*(1-(x/w)**2)+lift,z]}
  for(const [a,c] of [[-half,-.85],[1.10,2.25]]) b.patch(40,80,(u,v)=>nose(u,mix(a,c,v)),paint)
  for(const s of sides)b.patch(8,80,(u,v)=>{const z=mix(-half,2.25,v),[,w,h]=section(noseRows,z);return[s*w*(1-.18*u*u),mix(h,z<-.85?.33:.20,u),z]},carbon)
  // Open black splitter mouth, stepped lower floor and support vanes.
  b.patch(60,12,(u,v)=>{const x=(u-.5)*1.98;return[x,.10+.025*Math.cos(x*3)+.015*v,-half-.055+.83*v+.10*x*x]},carbon)
  for(const x of [-.37,.37])b.patch(2,16,(u,v)=>[x,.14+.27*u,-2.42+.48*v],carbon)
  b.patch(32,5,(u,v)=>{const x=(u-.5)*1.65;return[x,.425+.025*Math.sin(v*Math.PI)+.10*Math.abs(x),-half-.005+.18*v+.12*x*x]},white)
  // Rounded wraparound screen; dense sections avoid a pyramid roof.
  const canopy=[[-.92,.67,.37],[-.71,.87,.40],[-.42,1.035,.39],[-.12,1.075,.37],[.30,1.065,.36],[.56,1.00,.38],[.83,.84,.40],[1.12,.70,.42]]
  cabin(b,canopy,paint,{roofStart:-.12,roofEnd:.30,baseWidth:.48,bottom:.66,cage:false,singleSeat:true})
  // A faired roof scoop blends into the engine spine, rather than a black box.
  b.oval(0,1.125,.30,.19,.065,.32,paint,null,32)
  b.oval(0,1.125,.015,.143,.037,.012,black,null,24)
  // Sculpted dorsal spine runs from the roof to the wing supports.
  for(const s of sides)b.patch(1,32,(u,v)=>{const z=.34+1.78*v;return[s*.006,mix(.68,1.12-.10*v-.05*v*v,u),z]},paint)
  b.tube(Array.from({length:32},(_,i)=>{const v=i/31;return[0,1.12-.10*v-.05*v*v,.34+1.78*v]}),.006,paint,false,32)
  b.patch(4,60,(u,v)=>nose(.40+.20*u,-2.37+1.40*v,.007),white)
  b.ring(0,.553,-2.31,.047,.004,alloy,[-1.1,0,0],32)
  b.ring(0,.555,-2.31,.024,.003,alloy,[-1.1,0,0],24)
  for(const s of sides) decal(b,'DENSO',(u,v)=>{
    const z=1.54-s*(u-.5)*.49,[,height,r]=section(podRows,z)
    return[s*(.73+r+.008),height-.18+v*.085,z]
  },vinyl)
  decal(b,'7',(u,v)=>{const z=-1.76-(v-.5)*.27,[,w]=section(noseRows,z);return nose(.5+(u-.5)*.15/(2*w),z,.016)},black)
  for(const s of sides)b.rod([s*.18,.52,1.96],[s*.43,1.02,2.05],.022,carbon)
  mirrors(b,.83,.97,-.84,paint);rearWing(b,1.96,1.11,2.15,carbon);diffuser(b,car)
  b.rod([.08,1.15,.42],[.08,1.30,.42],.006,black)
}
export function sportsCar(b,car,alternate,led){({'amg-gt3':amg,'gt3-rs':porsche,tr010:toyota})[car.id](b,car,alternate,led)}
export function sportsCaliper(b, car, side, front) {
  const h=car.tyres[front?0:1]/2, rim=car.id==='gt3-rs'?(front?.254:.2667):.2286
  const paint=car.id==='gt3-rs'?[.62,.12,.015,9]:car.id==='amg-gt3'?[.82,.31,.015,9]:[.16,.18,.21,24]
  b.round(side*(h-.052),0,rim*.68,.045,.15,.075,.016,paint)
  for(const y of [-.045,.045]) b.cyl(side*(h-.026),y,rim*.68,.009,.006,alloy,.009,axle,8)
}
export function sportsWheel(b, car, side, front, sunny) {
  const index = front ? 0 : 1, r = car.radii[index], h = car.tyres[index] / 2
  const rim = car.id === 'gt3-rs' ? (front ? 0.254 : 0.2667) : 0.2286
  const profile = [[rim, -h + 0.012], [rim + 0.025, -h], [r - 0.033, -h], [r - 0.012, -h + 0.012], [r - 0.002, -h + 0.03], [r, -h * 0.5], [r, h * 0.5], [r - 0.002, h - 0.03], [r - 0.012, h - 0.012], [r - 0.033, h], [rim + 0.025, h], [rim, h - 0.012]]
  b.emit(new LatheGeometry(profile.map((p) => new Vector2(...p)), 72).rotateZ(-Math.PI / 2), [0.022, 0.024, 0.027, sunny ? 8 : 9])
  if (!sunny || car.id === 'gt3-rs')
    for (const x of [-h * 0.5, h * 0.5]) b.ring(x, 0, 0, r - 0.001, sunny ? 0.002 : 0.003, black, [0, Math.PI / 2, 0], 72)
  // Open wheel barrel, recessed brake rotor and separate mounting bell.
  b.patch(48,2,(u,v)=>{const a=u*2*Math.PI;return[mix(-h+.02,h-.012,v),(rim-.006)*Math.cos(a),(rim-.006)*Math.sin(a)]},[.04,.045,.05,24])
  const rotor=rim*.82,face=side*(h-.047)
  b.cyl(face,0,0,rotor,.012,[.095,.10,.11,8],rotor,axle,48)
  b.cyl(side*(h-.037),0,0,rotor*.44,.016,carbon,rotor*.44,axle,32)
  for(let i=0;i<20;i++)for(const band of [.69,.88]){
    const a=i/20*Math.PI*2+band*.6,y=rotor*band*Math.cos(a),z=rotor*band*Math.sin(a)
    b.patch(8,1,(u,v)=>{const t=u*2*Math.PI;return[side*(h-.039),y+.004*Math.cos(t)*v,z+.004*Math.sin(t)*v]},black)
  }
  const split = car.id === 'gt3-rs', count = split ? 5 : 10
  const paint = split ? [0.82, 0.025, 0.018, 27] : car.id === 'amg-gt3' ? [0.055, 0.063, 0.073, 24] : [0.24, 0.27, 0.30, 24]
  b.ring(side * (h - 0.006), 0, 0, rim - 0.005, 0.008, paint, [0, Math.PI / 2, 0], 48)
  for (let i = 0; i < count; i++) {
    const a = i * Math.PI * 2 / count
    // Forged, flattened spokes with a concave face instead of wire rods.
    const spoke=(r0,r1,a0,a1,w0,w1)=>b.patch(8,3,(u,v)=>{
      const t=u*Math.PI*2,radius=mix(r0,r1,v),angle=mix(a0,a1,v),width=mix(w0,w1,v)
      return[side*(h-.010-.025*(1-radius/rim)**2+.005*Math.cos(t)),radius*Math.cos(angle)-width*Math.sin(t)*Math.sin(angle),radius*Math.sin(angle)+width*Math.sin(t)*Math.cos(angle)]
    },paint)
    if(!split)spoke(.034,rim-.010,a,a+.11,.019,.012)
    else {
      spoke(.034,rim*.58,a,a+.04,.023,.017)
      for(const sign of sides)spoke(rim*.55,rim-.010,a+.04,a+.04+sign*.16,.015,.010)
    }
  }
  // Rim lip, valve and hub hardware remain small against the tyre sidewall.
  b.ring(side*(h-.008),0,0,rim-.015,.002,[.24,.26,.29,24],[0,Math.PI/2,0],48)
  b.cyl(side*(h-.012),rim*.84,0,.005,.021,black,.005,axle,8)
  b.cyl(side * (h + 0.009), 0, 0, 0.034, 0.015, alloy, 0.034, axle, 6)
  const brand = car.id === 'amg-gt3' ? 'PIRELLI' : 'MICHELIN'
  for (const centre of [0, Math.PI]) decal(b, brand, (u, v) => {
    const a = centre - side * (u - 0.5) * 1.5, radius = rim + 0.022 + v * 0.022
    return [side * (h + 0.0007), radius * Math.cos(a), radius * Math.sin(a)]
  }, car.id === 'amg-gt3' ? [0.9, 0.66, 0.05, 8] : [0.64, 0.69, 0.73, 8])
}
