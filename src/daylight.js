// The cloud field is stationary in world metres. Larger courses stretch
// its footprint to cover both the road and the visible surrounding hills.
const masks = {
  turini: [
    [-3650, -4210],
    [12288, 9216],
  ],
  alpine: [
    [-1550, -3750],
    [3072, 4608],
  ],
  ruuhimaki: [
    [-3910, -4880],
    [4608, 5632],
  ],
  argentiera: [
    [-3750, -825],
    [4608, 3584],
  ],
  nordschleife: [
    [-3160, -5780],
    [8120, 7150],
  ],
  lemans: [
    [-1650, -2360],
    [5990, 7410],
  ],
}
export function maskBounds(id) {
  return (
    masks[id] ?? [
      [-2304, -2304],
      [4608, 4608],
    ]
  )
}

export function sunMask(track, sunny) {
  if (track.night || (!sunny && !track.stage)) return
  const { id } = track
  const [origin, size] = maskBounds(id)
  const image = track.stage ? id + (id === 'turini' && !sunny ? '-wet' : '') : 'clouds'
  return {
    texture: 'light-' + image + '.png',
    field: { origin, size, strength: sunny ? 0.92 : id === 'alpine' ? 0.955 : 0.78 },
  }
}

export function daylight(track, venue, sunny) {
  const { id, night, gravel, stage } = track
  const lake = id === 'alpine',
    pass = id === 'turini',
    coast = id === 'argentiera'
  const sun =
    venue?.sun?.(sunny)?.slice() ??
    (gravel
      ? [-0.64, 0.793, -0.58]
      : lake
        ? sunny
          ? [-0.8, 0.7, -0.82]
          : [-0.97, 0.163, -0.52]
        : sunny
          ? [-0.71, 0.83, -0.44]
          : [-0.48, 0.074, -1])
  const ambient = id === 'monaco' ? 0.62 : id === 'brume' ? 0.56 : stage ? 0.56 : 0.405
  const lighting = {
    sun,
    sunlight:
      venue?.sunlight?.(sunny) ??
      (night
        ? [0.48, 0.503, 0.596]
        : gravel
          ? [0.392, 0.359, 0.325]
          : lake
            ? [0.92, 0.687, 0.39]
            : [0.24, 0.151, 0.121]),
    ambient: night ? 0.58 : gravel ? 0.638 : pass ? 0.46 : 0.91 * ambient,
    skyTint: night ? [0.54, 0.59, 0.79] : pass ? [0.66, 0.794, 1.06] : stage ? [0.82, 0.91, 1.14] : [0.57, 0.608, 0.74],
    exposure: sunny ? 0.88 : 0.9,
  }

  if (sunny && !night) {
    sun[1] *= gravel ? 0.533 : stage ? 0.669 : 0.523
    lighting.skyTint = [0.76, 0.89, 1.1]
    lighting.exposure = gravel ? 0.795 : 0.787
    lighting.ambient = gravel ? 0.431 : 0.355
    lighting.sunlight = gravel ? [3.04, 2.52, 1.96] : stage ? [2.96, 2.47, 1.98] : [3.77, 3.16, 2.46]
  }

  const haze =
    venue?.haze?.(sunny) ??
    (night
      ? { color: venue?.hazeColor ?? [0.015, 0.021, 0.047], density: 0.00169, sunGlow: 0 }
      : gravel
        ? { color: [0.154, 0.19, 0.228], density: coast ? 0.00266 : 0.00432, sunGlow: 0.083 }
        : lake
          ? { color: [0.083, 0.117, 0.142], density: 0.00134, sunGlow: 0.34 }
          : {
              color: [0.044, 0.066, 0.108],
              density: id === 'monaco' ? 0.00365 : id === 'brume' ? 0.0066 : 0.0047,
              sunGlow: 0.27,
            })
  if (sunny && !night) {
    haze.color = gravel
      ? [0.397, 0.516, 0.69]
      : lake
        ? [0.18, 0.242, 0.292]
        : pass
          ? [0.255, 0.369, 0.495]
          : [0.42, 0.563, 0.74]
    haze.sunGlow = gravel ? 0.083 : lake ? 0.067 : 0.146
    haze.density = gravel ? (coast ? 0.00107 : 0.00228) : id === 'brume' ? 0.0016 : 0.00097
  }
  if (stage) {
    haze.height = pass
      ? { base: 245, falloff: 498 }
      : lake
        ? { base: 21, falloff: 157 }
        : { base: coast ? -120 : 0, falloff: 290 }
    if (lake) haze.density = sunny ? 0.00109 : 0.00134
    if (pass) haze.density = sunny ? 0.00112 : 0.00131
  }
  return { lighting, haze, hemisphere: night ? 0.55 : !sunny ? 0.64 : gravel ? 0.735 : 0.788 }
}
