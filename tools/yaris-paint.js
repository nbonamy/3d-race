// Original two-sided Rally1 wrap, UV coordinates in src/cars/yaris.js.
// Run with node tools/yaris-paint.js. No runtime fonts or remote assets.
import { readFile, writeFile } from 'node:fs/promises'
import { chromium } from 'playwright'

const browser = await chromium.launch()
try {
  const page = await browser.newPage()
  const font = await readFile('node_modules/@fontsource/barlow/files/barlow-latin-700-normal.woff')
  const data = await page.evaluate(async data => {
    const font = new FontFace('Barlow', 'url(data:font/woff;base64,' + data + ')')
    document.fonts.add(await font.load())
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = 2048
    const c = canvas.getContext('2d')
    const ink = '#12151a', snow = '#fbfdff', red = '#eb001b', gold = '#ffcb13'
    function box(x, y, w, h, color) {
      c.fillStyle = color
      c.fillRect(x, y, w, h)
    }
    function word(label, x, y, w, h, color = snow, italic = 0) {
      c.save()
      c.font = '100px Barlow'
      c.textBaseline = 'alphabetic'
      c.textAlign = 'center'
      c.fillStyle = color
      c.translate(x, y)
      c.transform(1, 0, -italic, 1, 0, 0)
      c.scale(w / c.measureText(label).width, h / 70)
      c.fillText(label, 0, 35)
      c.restore()
    }
    function polygon(color, points) {
      c.beginPath()
      for (const [x, y] of points) c.lineTo(x, y)
      c.closePath()
      c.fillStyle = color
      c.fill()
    }
    function logo(x, y, w) {
      box(x, y, w / 2, w * .46, ink)
      box(x + w / 2, y, w / 2, w * .46, red)
      word('GR', x + w * .5, y + w * .23, .868 * w, w * .36, snow, .23)
    }
    for (const side of [-1, 1]) {
      const dy = side < 0 ? 0 : 660
      const x = z => 1024 - 455 * z * side, y = h => 676 + dy - 440 * h
      const badge = (text, z, h, w, size, color, italic) => word(text, x(z), y(h), w * 455, size * 440, color, italic)
      const block = (z, h, w, l, color) => box(x(z) - w * 227.5, y(h) - l * 220, w * 455, l * 440, color)
      const draw = (color, pts) => polygon(color, pts.map(([z, h]) => [x(z), y(h)]))
      c.save()
      c.beginPath()
      c.rect(0, dy, 2048, 660)
      c.clip()
      box(0, dy, 2048, 660, ink)
      draw(red, [[-2.25, 0], [-.91, 0], [-.76, .25], [-.66, .53], [.75, .86], [1.71, 1.01], [1.73, 1.51], [-2.25, 1.51]])
      draw(snow, [[-1.42, 1.47], [-1.23, .95], [-.86, .882], [-.79, .877], [-.711, .876], [-.58, .88], [1.39, 1.032], [1.1, 1.5]])
      draw(ink, [[.35, .39], [1.77, .87], [1.54, 1.01], [1.02, .947], [.61, .827]])
      draw(red, [[-1.11, .83], [.58, .92], [.45, .806], [-.72, .64]])
      if (side === -1) {
        draw(snow, [[-.04, .326], [.207, .827], [.328, .902], [1.209, 1.029], [1.128, .893], [.47, .776], [.338, .507],
          [.785, .578], [.826, .656], [.65, .624], [.716, .748], [1.202, .816], [1.053, .527], [.966, .445], [.125, .295]])
        draw(red, [[1.156, .488], [1.438, 1.02], [1.681, 1.057], [1.49, .653]])
      } else {
        draw(red, [[-.14, .8], [.71, .961], [1.059, .979], [.877, .458], [.604, .406], [.734, .669], [.337, .338],
          [.053, .299], [.327, .553], [-.012, .538], [-.119, .602], [-.157, .695]])
        draw(ink, [[.085, .7], [.171, .759], [.731, .858], [.653, .723], [.207, .649], [.126, .652]])
        draw(snow, [[1.487, 1.032], [1.009, .948], [.78, .462], [1.273, .52], [1.594, .748], [1.166, .711],
          [1.226, .816], [1.653, .883]])
      }
      block(-.433, .773, .278, .21, snow)
      block(-.433, .773, .259, .191, ink)
      badge('18', -.433, .771, .194, .134, gold, .15)
      badge('TOYOTA', -.41, .465, .39, .061, snow, .06)
      c.restore()
    }
    // Bonnet. Centreline is x = 576. The windscreen starts at y = 1310.
    box(0, 1310, 1130, 738, red)
    polygon(ink, [[28, 1320], [1010, 1310], [950, 1450], [796, 1480], [544, 1533], [279, 1533]])
    polygon(snow, [[621, 1310], [987, 1310], [926, 1358], [757, 1400], [649, 1491], [533, 1498]])
    polygon(red, [[307, 1323], [475, 1356], [321, 1500], [565, 1376], [646, 1323]])
    word('TOYOTA', 576, 1575, 335, 65, snow, .08)
    // Sun strip, rear wing, sidewall, grille band and hatch badge.
    box(1130, 1310, 918, 738, ink)
    logo(1250, 1351, 142)
    word('TOYOTA  GAZOO  Racing', 1655, 1382, 488, 51)
    box(1140, 1444, 901, 13, red)
    word('TOYOTA', 1587, 1550, 510, 75, snow, .08)
    word('Hankook', 1584, 1665, 640, 96, snow, .21)
    logo(1518, 1969, 152)
    word('YARIS', 1835, 2005, 259, 52, snow, .14)
    return canvas.toDataURL('image/webp', .97).split(',')[1]
  }, font.toString('base64'))
  await writeFile('public/yaris.webp', Buffer.from(data, 'base64'))
} finally {
  await browser.close()
}
