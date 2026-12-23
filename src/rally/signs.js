// UV rectangles for the event signs. One atlas covers the entire stage.
export const signs = {
  start: [0, 0, 2048, 226],
  rail: [0, 226, 1024, 198],
  stage: [1024, 226, 1024, 198],
  flag: [0, 424, 1024, 150],
  fin: [1024, 424, 1024, 150],
  turn: [1536, 574, 256, 224],
  stop: [1792, 574, 256, 224],
  crest: [1536, 798, 256, 224],
  clock: [1792, 798, 256, 224],
}

// Mirrors the game's own type and colour scheme. The scene is also
// built without a DOM by the geometry checks.
export function rallySigns(stage) {
  if (!globalThis.document) return
  const canvas = document.createElement('canvas')
  canvas.width = 2048
  canvas.height = 1024
  const c = canvas.getContext('2d')
  const italy = stage.id === 'argentiera'
  const blue = italy ? '#006189' : '#103caa', dark = '#111d37', lime = '#dcff39', red = '#ee253a', white = '#ffffff'
  const green = '#00985c', country = italy ? 'ITALIA' : 'FINLAND'
  const box = (x, y, w, h, color) => {
    c.fillStyle = color
    c.fillRect(x, y, w, h)
  }
  const text = (value, x, y, w, h, color, italic = true) => {
    c.font = (italic ? 'italic ' : '') + '700 ' + h + 'px "Barlow Condensed", sans-serif'
    c.textAlign = 'center'
    c.fillStyle = color
    c.fillText(value, x, y + .33 * h, w)
  }
  const flag = (x, y, w, h) => {
    box(x, y, w, h, white)
    if (italy) {
      box(x, y, w / 3, h, green)
      box(x + w * 2 / 3, y, w / 3, h, red)
      return
    }
    box(x + w * .28, y, w * .165, h, blue)
    box(x, y + .36 * h, w, .278 * h, blue)
  }
  box(0, 0, 2048, 1024, dark)
  for (let k = 0; k < 4; k++) {
    c.save()
    c.transform(1, 0, -.26, 1, 64, 0)
    box(75 * k, 0, 50, 226, italy ? green : lime)
    box(1713 + k * 72, 0, 50, 226, italy ? red : blue)
    c.restore()
  }
  text(italy ? 'RALLY SARDEGNA' : 'RALLY FINLAND', 1066, 110, 1253, 212, white)
  box(0, 226, 1024, 198, blue)
  text(country, 592, 320, 730, 165, white)
  flag(46, 267, 171, 106)
  box(1024, 226, 1024, 198, white)
  text(italy ? 'ARGENTIERA' : 'RUUHIMÄKI', 1530, 324, 961, 158, dark)
  box(0, 424, 1024, 150, lime)
  text('RAINLINE', 519, 499, 916, 132, dark)
  box(1024, 424, 1024, 150, red)
  text('FINISH', 1528, 497, 820, 148, white)
  for (let i = 0; i < 12; i++) {
    const x = (i % 6) * 256, y = 574 + Math.floor(i / 6) * 224
    box(x, y + 54, 256, 170, i % 2 ? blue : '#fb5424')
    text(country, x + 128, y + 27, 207, 42, white)
    text(String((i + 1) * 5), x + 128, y + 137, 226, 172, white)
  }
  box(1536, 574, 256, 224, '#ffc319')
  c.fillStyle = dark
  c.fill(new Path2D('M1550 578 L1666 578 L1780 686 L1666 794 L1550 794 L1664 686 Z'))
  for (const [x, y] of [[1920, 686], [1664, 910], [1920, 910]]) {
    box(x - 128, y - 112, 256, 224, white)
    c.fillStyle = y === 686 || x === 1920 ? red : '#ffba00'
    c.beginPath()
    c.arc(x, y, 101, 0, Math.PI * 2)
    c.fill()
  }
  for (let j = 0; j < 4; j++) for (let k = 0; k < 5; k++)
    box(1851 + k * 28, 630 + j * 28, 28, 28, (j + k) % 2 ? dark : white)
  c.fillStyle = dark
  c.fill(new Path2D('M1578 939 Q1664 867 1750 939 L1750 954 L1578 954 Z'))
  c.strokeStyle = dark
  c.lineWidth = 12
  c.beginPath()
  c.arc(1920, 910, 70, 0, Math.PI * 2)
  c.stroke()
  box(1915, 849, 10, 64, dark)
  box(1916, 905, 59, 10, dark)
  return canvas.toDataURL()
}
