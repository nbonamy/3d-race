// Map fittings once at the original model coordinates, before the first
// suspension or steering transform. World projection would slide over the car.
export const finishes = [
  { id: 15, texture: 'trim', roughness: 0.78 },
  { id: 16, texture: 'trim', roughness: 0.38, reflection: 0.054 },
  { id: 17, texture: 'trim', roughness: 0.81 },
]

export function mapFittings({ attributes: { pigment, position, uv } }, open = false) {
  // The closed cars reserve their top quarter for gauges and gloves.
  const scale = open ? 1 : 0.75
  for (let i = 0; i < pigment.count; i++) {
    const id = pigment.getW(i)
    if (id === 15 && !open) uv.setY(i, uv.getY(i) * scale)
    if (id !== 16 && id !== 17) continue
    const x = position.getX(i),
      y = position.getY(i),
      z = position.getZ(i)
    // Keep the perforations upright on both the nose and the flanks.
    if (id === 17) uv.setXY(i, (x + z) / 5.76, scale * (0.342 + y / 8.64))
    else if (open) uv.setXY(i, (x + 0.72 * z) / 7.68, 0.067 + (y - 0.38 * z) / 18)
    else uv.setXY(i, (x + 0.72 * z) / 7.68, (scale * (1.3 + y - 0.48 * z)) / 11.52)
  }
}
