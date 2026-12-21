import { readFile, writeFile } from 'node:fs/promises'

for (const [id, title, detail, distance] of [
  ['lemans', 'LE MANS', 'CIRCUIT DE LA SARTHE', '13.626 KM'],
  ['nordschleife', 'NORDSCHLEIFE', 'NÜRBURGRING', '20.832 KM'],
]) {
  const { points } = JSON.parse(await readFile(`src/circuits/layouts/${id}.json`, 'utf8'))
  const xs = points.map(p => p[0]), zs = points.map(p => p[1])
  const x = Math.min(...xs), z = Math.min(...zs), w = Math.max(...xs) - x, h = Math.max(...zs) - z
  const scale = Math.min(780 / w, 490 / h)
  const project = ([a, b]) => [600 + (a - x - w / 2) * scale, 360 + (b - z - h / 2) * scale]
  const line = points.map(p => project(p).map(n => n.toFixed(1)).join(',')).join(' ')
  const [sx, sy] = project(points[0])
  const forest = Array.from({ length: 95 }, (_, i) => {
    const a = (i * 193) % 1200, b = 120 + ((i * 137) % 600), r = 30 + (i % 5) * 11
    return `<circle cx="${a}" cy="${b}" r="${r}" fill="${i % 2 ? '#233d2d' : '#294737'}" opacity=".55"/>`
  }).join('')
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 800">
<defs><linearGradient id="sky" x2="0" y2="1"><stop stop-color="#263d54"/><stop offset="1" stop-color="#0a1720"/></linearGradient>
<filter id="shadow"><feGaussianBlur stdDeviation="8"/></filter></defs>
<rect width="1200" height="800" fill="url(#sky)"/>${forest}
<path d="M0 600Q250 420 450 620T1200 480V800H0Z" fill="#162831" opacity=".8"/>
<polyline points="${line}" fill="none" stroke="#000" stroke-width="26" filter="url(#shadow)"/>
<polygon points="${line}" fill="none" stroke="#657880" stroke-width="15" stroke-linejoin="round"/>
<polygon points="${line}" fill="none" stroke="#deff3d" stroke-width="5" stroke-linejoin="round"/>
<circle cx="${sx}" cy="${sy}" r="9" fill="white" stroke="#14202b" stroke-width="4"/>
<text x="60" y="78" fill="#deff3d" font-family="sans-serif" font-size="22" letter-spacing="5">${detail}</text>
<text x="60" y="735" fill="white" font-family="sans-serif" font-size="58" font-weight="800" font-style="italic">${title}</text>
<text x="1140" y="776" text-anchor="end" fill="#bacbd6" font-family="sans-serif" font-size="20">${distance} · FULL CIRCUIT</text></svg>`
  await writeFile(`public/setup/${id}.svg`, svg)
}
