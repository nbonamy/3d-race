// Reconstructed from the 2026 F1 pole onboards and OpenF1 pedal traces.
// [Rainline distance, lateral metres right]. Align by corner since the
// timing line origins differ. Leave clearance for the entire car even when the real lap
// runs over a kerb. Times below are on the lap clock in the onboards.
const monza = [
  // Gasly, qualifying lap 17. Left under braking at 7.6s, late second apex at 13s.
  [0, -3.6],
  [340, -4.25],
  [553, -4.45],
  [624, 4.35],
  [660, -4.2],
  [747, 4.7],
  // Curva Grande to Roggia (27–33s). Stay right all the way to turn-in.
  [863, -1.7],
  [1120, 3.55],
  [1370, 3.35],
  [1755, 4.3],
  [1835, -4.3],
  [1875, 4.45],
  // Lesmos (37–45s). Run out to the left twice.
  [2010, -4.25],
  [2150, -4.32],
  [2256, 4.45],
  [2370, -4.35],
  [2500, -4.38],
  [2572, 4.55],
  [2660, -4.85],
  // Serraglio, then the left-right-left through Ascari (55.6–61s).
  [2945, -3.9],
  [3320, 4.1],
  [3558, 4.38],
  [3640, -4.5],
  [3736, 4.25],
  [3832, -4.6],
  [3950, 4.9],
  // Cross early on the back straight. Open up the radius on exit (71–78s).
  [4170, 3.8],
  [4550, -4.1],
  [4750, -4.31],
  [4850, 4.55],
  [5020, -3.95],
  [5320, 2.4],
  [5470, 3.65],
  [5793, -3.6],
]

const monaco = [
  // Antonelli, qualifying lap 27. Sainte Devote (1–5s) and the climb to Massenet.
  [0, -1.65],
  [54, 1.35],
  [101, -2.95],
  [137, 2.9],
  [190, -3.1],
  [250, -2.9],
  [395, 1.7],
  [424, -2.15],
  [518, 2.1],
  [589, 2.65],
  // Massenet and Casino (10.8–17s). Stay left between the two corners.
  [695, -2.52],
  [780, -2.28],
  [835, 3.05],
  [895, -2.9],
  [956, 1.6],
  [1012, -3.05],
  // Mirabeau, hairpin and Portier (18–34s). Square off the hairpin entry.
  [1064, 2.95],
  [1122, -2.65],
  [1162, 2.85],
  [1197, -2.8],
  [1238, -2.7],
  [1280, 2.95],
  [1327, -2.85],
  [1370, 2.95],
  [1435, -3.05],
  // Tunnel. Approach Nouvelle on the right, brake at 42.1s, exit at 47.4s.
  [1515, -2.7],
  [1670, -1.25],
  [1810, 2.56],
  [1986, 2.65],
  [2029, -2.5],
  [2050, 2.45],
  [2086, -2.2],
  [2150, 2.5],
  // Tabac then both Swimming Pool changes of direction (49.8–58.5s).
  [2248, 2.72],
  [2310, -2.95],
  [2380, 2.8],
  [2410, 2.6],
  [2465, -2.85],
  [2506, 2.85],
  [2580, -2.95],
  [2633, 2.6],
  [2661, -2.65],
  [2726, 2.9],
  // Rascasse and Antony Noghes (59.8–67.4s). Track out left onto the grid.
  [2816, -2.85],
  [2858, 2.85],
  [2905, -2.7],
  [2946, 2.8],
  [2976, -2.65],
  [3046, 2.45],
  [3130, -2.9],
  [3220, 1.2],
  [3337, -1.65],
]

export function poleLine(id) {
  const anchors = { monaco, monza }[id]
  if (!anchors) return null
  const offsets = new Float32Array(anchors.at(-1)[0])
  for (let i = 1; i < anchors.length; i++) {
    const [a, x] = anchors[i - 1],
      [b, y] = anchors[i]
    for (let s = a; s < b; s++) {
      const u = (s - a) / (b - a)
      offsets[s] = x + (y - x) * u * u * (3 - 2 * u)
    }
  }
  return offsets
}
