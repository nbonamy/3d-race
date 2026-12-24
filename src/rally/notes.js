import { circuit } from '../track.js'

// Ruuhimäki SS5/9. Calls are for turn-in and takeoff, in metres from the
// timing beam. 1 is tightest, 6 fastest. "Square" marks a junction.
export const notes = [
  [112, 'left', 6, 'Uphill'],
  [710, 'right', 1, 'Square'],
  [946, 'crest'],
  [1112, 'left', 3],
  [1531, 'right', 1, 'Square'],
  [1840, 'crest'],
  [1992, 'left', 4, 'Long'],
  [2371, 'left', 2, 'Junction'],
  [2494, 'right', 3, 'Downhill'],
  [2658, 'left', 3, 'Tightens'],
  [2772, 'left', 4],
  [2852, 'right', 4, 'Over crest'],
  [2991, 'left', 5],
  [3092, 'right', 5],
  [3206, 'left', 6],
  [3380, 'crest'],
  [3509, 'right', 4, 'Over crest'],
  [3628, 'left', 3],
  [3808, 'right', 1, 'Square'],
  [3915, 'crest'],
  [4031, 'jump', 0, 'Keep straight'],
  [4110, 'left', 6],
  [4248, 'jump'],
  [4340, 'right', 4, 'Long'],
  [4479, 'left', 5],
  [4575, 'right', 5],
  [4701, 'left', 6],
  [4840, 'right', 6],
  [4925, 'left', 5],
  [5150, 'left', 4, 'Tightens'],
  [5363, 'right', 6],
  [5435, 'left', 5, 'Downhill'],
  [5516, 'right', 3, 'Opens'],
  [5867, 'jump', 0, 'Big jump'],
  [6025, 'jump', 0, 'Keep left'],
  [6110, 'jump'],
  [6179, 'crest'],
  [6280, 'left', 4, 'Long'],
  [6490, 'right', 1, 'Square'],
  [6540, 'right', 3],
  [6620, 'left', 5],
  [6705, 'right', 4],
  [6779, 'right', 1, 'Square'],
  [6885, 'left', 6],
  [7053, 'right', 4],
  [7178, 'left', 5],
  [7231, 'left', 2, 'Long'],
  [7297, 'left', 2, 'Opens'],
  [7502, 'crest'],
  [7709, 'jump', 0, 'Over finish'],
  [7760, 'finish'],
].map(note)

// Sassari – Argentiera SS18/20. Distances are measured along the playable
// centreline, with the turn-in for each switchback marked before its apex.
const argentiera = [
  [17, 'right', 3],
  [59, 'left', 4, 'Uphill'],
  [112, 'right', 4],
  [155, 'left', 5, 'Long'],
  [251, 'right', 3, 'Long'],
  [417, 'left', 3],
  [529, 'right', 6, 'Tightens'],
  [600, 'right', 4],
  [718, 'left', 2],
  [790, 'right', 2],
  [926, 'left', 4, 'Over crest'],
  [997, 'left', 3],
  [1062, 'crest', 0, 'Downhill'],
  [1085, 'right', 5],
  [1116, 'left', 5],
  [1160, 'right', 5],
  [1190, 'left', 5, 'Dip'],
  [1257, 'crest'],
  [1290, 'right', 4, 'Downhill'],
  [1407, 'left', 3],
  [1463, 'right', 4],
  [1522, 'right', 3, 'Tightens'],
  [1578, 'left', 4, 'Long'],
  [1720, 'right', 3],
  [1772, 'left', 5, 'Downhill'],
  [1819, 'right', 5],
  [1875, 'right', 2, 'Junction'],
  [1916, 'left', 3],
  [1963, 'right', 1, 'Hairpin'],
  [2070, 'left', 1, 'Square'],
  [2175, 'right', 5],
  [2206, 'left', 3],
  [2295, 'left', 6, 'Long'],
  [2388, 'crest'],
  [2424, 'right', 2, 'Downhill'],
  [2476, 'left', 3],
  [2545, 'left', 5],
  [2610, 'right', 4, 'Long'],
  [2682, 'left', 2, 'Over crest'],
  [2736, 'right', 2, 'Downhill'],
  [2884, 'right', 5],
  [2960, 'left', 6, 'Long'],
  [3060, 'right', 6],
  [3106, 'left', 4],
  [3220, 'right', 6],
  [3388, 'left', 3],
  [3427, 'right', 4, 'Opens'],
  [3605, 'right', 5],
  [3667, 'left', 6, 'Tightens'],
  [3721, 'left', 3, 'Junction'],
  [3791, 'right', 4, 'Over crest'],
  [3955, 'crest', 0, 'Keep straight'],
  [4075, 'crest', 0, 'Loose'],
  [4154, 'right', 6],
  [4233, 'right', 1, 'Hairpin'],
  [4315, 'left', 1, 'Hairpin'],
  [4391, 'right', 1, 'Hairpin'],
  [4435, 'left', 3, 'Uphill'],
  [4506, 'right', 3],
  [4713, 'left', 4, 'Tightens'],
  [4763, 'left', 1, 'Junction'],
  [4835, 'right', 2, 'Uphill'],
  [4950, 'right', 2, 'Over crest'],
  [4991, 'left', 3],
  [5032, 'left', 2],
  [5093, 'right', 4],
  [5123, 'left', 5],
  [5171, 'right', 3, 'Over crest'],
  [5218, 'left', 4],
  [5246, 'right', 4],
  [5273, 'left', 2],
  [5310, 'right', 5],
  [5370, 'left', 1, 'Hairpin'],
  [5435, 'right', 3, 'Steep down'],
  [5516, 'left', 4],
  [5554, 'right', 4],
  [5581, 'left', 3],
  [5631, 'right', 1, 'Tightens'],
  [5719, 'left', 4, 'Downhill'],
  [5794, 'right', 2],
  [5876, 'left', 1, 'Hairpin'],
  [5927, 'right', 4],
  [5949, 'left', 1, 'Opens'],
  [6041, 'crest', 0, 'Hard gravel'],
  [6132, 'left', 4],
  [6202, 'right', 5],
  [6394, 'left', 6],
  [6423, 'right', 6],
  [6602, 'left', 5],
  [6705, 'left', 6],
  [6750, 'right', 6],
  [6793, 'left', 6, 'Over crest'],
  [6870, 'left', 4, 'To finish'],
  [6960, 'finish'],
].map(note)

function note([s, type, grade, detail]) {
  const corner = type === 'left' || type === 'right'
  const named = detail === 'Square' || detail === 'Hairpin'
  const name = corner ? (named ? detail + ' ' + type : type + ' ' + grade) : type
  const modifier = detail && !named && detail !== 'Big jump' ? ', ' + detail : ''
  const call = (detail === 'Big jump' ? detail : name) + modifier
  return { s, type, grade, detail, name, call }
}

const books = new WeakMap()
export function paceNotes() {
  if (circuit.notes) {
    if (!books.has(circuit)) books.set(circuit, circuit.notes.map(note))
    return books.get(circuit)
  }
  return circuit.id === 'argentiera' ? argentiera : notes
}

export function callIndex(s, book = paceNotes()) {
  // Hairpins are called 22–25 m before the apex. Leave another few
  // metres for the driver to release the handbrake and countersteer.
  return book.findIndex(n => {
    const hold = n.detail === 'Hairpin' ? 30 : n.grade === 1 || n.detail === 'Junction' ? 23 : 7
    return n.s + hold >= s
  })
}

// Only an immediate "into" call can share the display with the next note.
function linked(note, next) {
  return next && next.s - note.s < 55
}

// Speed controls when a call appears. Keep it visible under braking, but
// never extend a pair to a third note, even in a long sequence of bends.
export function paceWindow(s, speed, book, previous) {
  const first = callIndex(s, book)
  if (first < 0) return null
  const horizon = s + Math.max(120, Math.min(280, speed * 5.2))
  const shown = previous && first >= previous.first ? previous.last : -1
  const note = book[first], next = book[first + 1]
  let last = first - 1
  if (note.s <= horizon || shown >= first) {
    last = first
    if (linked(note, next) && (next.s <= horizon || shown > first)) last++
  }
  // On longer straights give a distance call on its own. Round the
  // approach in 50 m steps so the readout stays steady at speed.
  const distance = last < first ? Math.ceil((book[first].s - s) / 50) * 50 : 0
  if (previous?.first === first && previous.last === last && previous.distance === distance) return previous
  return { first, last, distance }
}

export function linkNotes(note, next) {
  if (note.detail === 'Tightens') return '>'
  if (note.detail === 'Opens') return '<'
  return linked(note, next) ? '→' : ''
}
