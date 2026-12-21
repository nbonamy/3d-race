// Occupy one standard mapped surface for the venue's bridge signs. The font
// is bundled with the HUD, so this also works with no network after loading.
export function eventTexture(title, colors) {
  const canvas = document.createElement('canvas')
  canvas.width = 2048
  canvas.height = 192
  const ctx = canvas.getContext('2d')
  ctx.fillStyle = '#111927'
  ctx.fillRect(0, 0, 2048, 192)
  ctx.font = 'italic 700 132px "Barlow Condensed", sans-serif'
  ctx.textAlign = 'center'
  ctx.fillStyle = '#fff'
  ctx.fillText(title.toUpperCase(), 1024, 141, 1290)
  ctx.transform(1, 0, -0.38, 1, 38, 0)
  for (let i = 0; i < 3; i++) {
    ctx.fillStyle = colors[i]
    for (const k of [0, 1694]) ctx.fillRect(k + 80 + 67 * i, 0, 55, 192)
  }
  return canvas.toDataURL()
}
