import lemans from './layouts/lemans.json' with { type: 'json' }
import nordschleife from './layouts/nordschleife.json' with { type: 'json' }

const common = (survey) => ({
  survey, category: 'other', mapCredit: true, poster: '.svg',
  widths: survey.widths, levels: survey.levels,
  halfWidth: survey.widths[0][1], rail: survey.widths[0][1] + 2.4,
  roadColumns: 10, smoothing: 4, runoffs: [],
})
const section = (name) => nordschleife.sections.find((s) => s.name === name).s
const karussell = section('Karussell'), little = section('Mini-Karussell')

export const endurance = [
  {
    ...common(lemans), id: 'lemans', name: 'Circuit de la Sarthe · Le Mans', shortName: 'Le Mans', country: 'France',
    length: 13626, load: () => import('./venues/lemans.js'),
    bunting: [[0.025, 0.075, 0.42, 8], [0.95, 0.95, 0.9, 8], [0.82, 0.035, 0.035, 8]],
    stops: [730, 1385, 1800, 3940, 5925, 7628, 9747, 10048, 11482, 13145, 13296],
    runoffs: [
      [1, 620, 710, 725, 770, 22, 'gravel'],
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
    // Approximate progressive banking over the two concrete bowl sections.
    banks: [[karussell + 10, karussell + 55, karussell + 120, karussell + 155, 17],
      [little + 105, little + 150, little + 220, little + 260, 15]],
  },
]
