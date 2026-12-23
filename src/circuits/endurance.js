import lemans from './layouts/lemans.json' with { type: 'json' }
import nordschleife from './layouts/nordschleife.json' with { type: 'json' }

// The edge trace includes pit and service entrances. Keep the two Ford
// chicanes on the racing surface and the 12 m grid clear of the pit lane.
const sartheWidths = [
  [0, 6], [250, 6], [370, 6.5],
  ...lemans.widths.filter(([s]) => s > 415 && s < 12650),
  [12700, 5.45], [12980, 5.6], [13080, 5.15],
  ...lemans.widths.filter(([s]) => s > 13100 && s < 13330),
  [13390, 6], [13626, 6],
]

const common = (survey, widths = survey.widths) => ({
  survey, category: 'other', mapCredit: true,
  widths, levels: survey.levels,
  halfWidth: widths[0][1], rail: widths[0][1] + 2.4,
  roadColumns: 10, smoothing: 4, runoffs: [],
})
const section = (name) => nordschleife.sections.find((s) => s.name === name).s
const karussell = section('Karussell'), little = section('Mini-Karussell')

export const endurance = [
  {
    ...common(lemans, sartheWidths), id: 'lemans', name: 'Circuit de la Sarthe · Le Mans', shortName: 'Le Mans', country: 'France',
    length: 13626, load: () => import('./venues/lemans.js'),
    bunting: [[0.025, 0.075, 0.42, 8], [0.95, 0.95, 0.9, 8], [0.82, 0.035, 0.035, 8]],
    stops: [730, 1385, 1800, 3940, 5925, 7628, 9747, 10048, 11482, 13145, 13296],
    runoffs: [
      [-1, 360, 540, 607, 696, 25, 'gravel-edge'],
      [1, 620, 710, 735, 793, 29, 'gravel-edge'],
      [-1, 762, 813, 852, 950, 17],
      [-1, 1220, 1370, 1450, 1560, 20, 'gravel'],
      [-1, 1690, 1800, 1860, 1940, 26, 'gravel'],
      [-1, 3800, 3950, 4030, 4150, 22],
      [1, 5790, 5910, 6020, 6110, 22],
      [-1, 7470, 7640, 7670, 7810, 29, 'gravel'],
      [1, 9600, 9750, 9800, 9900, 26, 'gravel'],
      [-1, 9920, 10050, 10090, 10170, 24, 'gravel'],
      [1, 11280, 11500, 11570, 11720, 23, 'gravel'],
      [-1, 11920, 12020, 12130, 12220, 24, 'gravel'],
      [1, 13030, 13150, 13210, 13270, 20],
    ],
  },
  {
    ...common(nordschleife), id: 'nordschleife', name: 'Nürburgring Nordschleife', shortName: 'Nürburgring', country: 'Germany',
    length: 20832, load: () => import('./venues/nordschleife.js'),
    bunting: [[0.014, 0.016, 0.02, 8], [0.78, 0.035, 0.025, 8], [0.98, 0.65, 0.02, 8]],
    stops: ['Hatzenbach', 'Flugplatz', 'Aremberg', 'Adenauer Forst', 'Kallenhard', 'Wehrseifen',
      'Bergwerk', 'Karussell', 'Wippermann', 'Brünnchen', 'Mini-Karussell', 'Galgenkopf', 'Hohenrain'].map(section),
    // Outside gravel beds, with bare grass along the fast forest sections.
    runoffs: [
      [1, 131, 244, 263, 332, 18, 'gravel-edge'],
      [-1, 2242, 2350, 2413, 2508, 14, 'gravel-edge'],
      [-1, 3755, 3902, 3949, 4049, 39, 'gravel-edge'],
      [-1, 5034, 5147, 5167, 5217, 16, 'gravel-edge'],
      [1, 5176, 5254, 5279, 5320, 18, 'gravel-edge'],
      [-1, 6415, 6513, 6555, 6660, 19, 'gravel-edge'],
      [-1, 8862, 8988, 9019, 9096, 16, 'gravel-edge'],
      [-1, 11537, 11639, 11706, 11815, 20, 'gravel-edge'],
      [-1, 13573, 13665, 13688, 13758, 15, 'gravel-edge'],
      [-1, 14194, 14288, 14314, 14406, 15, 'gravel-edge'],
      [-1, 14417, 14512, 14562, 14668, 23, 'gravel-edge'],
      [1, 14691, 14793, 14816, 14873, 16, 'gravel-edge'],
      [-1, 15261, 15384, 15475, 15559, 15, 'gravel-edge'],
      [-1, 17343, 17433, 17481, 17583, 14, 'gravel-edge'],
      [-1, 20569, 20629, 20652, 20702, 16, 'gravel-edge'],
    ],
    // Approximate progressive banking over the two concrete bowl sections.
    banks: [[karussell + 10, karussell + 55, karussell + 120, karussell + 155, 17],
      [little + 105, little + 150, little + 220, little + 260, 15]],
  },
]
