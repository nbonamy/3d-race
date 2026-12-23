"""Rebuild Sassari–Argentiera (SS18/20, 2018) with an on-disk download cache.

Run python3 tools/import-argentiera.py node_modules/.cache/argentiera
Requires NumPy, SciPy and pyproj. No runtime network access.
Source data © Regione Autonoma della Sardegna, CC BY 4.0. See docs/rally-italy.md.
"""
import json
from pathlib import Path
import sys
import urllib.request
from zipfile import ZipFile

import numpy as np
from pyproj import Transformer
from scipy.ndimage import gaussian_filter1d as blur, map_coordinates
from scipy.spatial import cKDTree

CACHE = Path(sys.argv[1])
CACHE.mkdir(exist_ok=True, parents=True)
DEST = Path(__file__).resolve().parents[1] / 'src/circuits/layouts/argentiera.json'
SERVICE = 'https://webgis.regione.sardegna.it'
TILES = SERVICE + '/scaricocartografiaETL/modelliDigitali/'
ROADS = 'dbgt_10k_22_v05_01_elemento_viabilita_mista_secondaria'
STAGE = 6960
ORIGIN = np.array([428000, 4510000])
UTM = Transformer.from_crs(3003, 32632, always_xy=True)


def fetch(name, url):
    f = CACHE / name
    if not f.exists():
        req = urllib.request.Request(url, headers={'User-Agent': 'Rainline-track-import/1.0'})
        with urllib.request.urlopen(req, timeout=100) as response:
            f.write_bytes(response.read())
    return f


def roads():
    url = (SERVICE + '/geoserver/ows?service=WFS&version=1.0.0&request=GetFeature&typeName=dbu:' + ROADS +
           '&outputFormat=application/json&srsName=EPSG:3003&bbox=1427000,4509800,1433000,4514400,EPSG:3003')
    features = json.loads(fetch(ROADS + '.json', url).read_text())['features']
    ways = {item['properties']['segmentid']: item['geometry']['coordinates'][0] for item in features}

    def leg(key):
        x, y = np.array(ways['EL_VMS_SG_' + str(abs(key))]).T[:2]
        return (np.array(UTM.transform(x, y)).T - ORIGIN)[::1 if key > 0 else -1]

    # Follow the event map from SP57. The farm-road inventory omits two
    # temporary links. Local UTM32N controls describe the right-left-right
    # at spectator area 11, then the short spur above the beach. The left
    # off the ridge is widened to carry a realistic radius into the descent.
    approach, climb = leg(72893), leg(77645)
    descent, finish = leg(-72795), leg(-77681)
    p = np.vstack([
        leg(-73072), leg(77185), leg(77730), leg(77733), leg(72891), leg(72892),
        approach[approach[:, 0] > 1006],
        [[995, 1300], [984, 1304], [978, 1311], [978, 1321], [996, 1347], [1013, 1371],
         [1015, 1382], [1009, 1392], [992, 1397], [966, 1393], [948, 1396], [942, 1406],
         [945, 1416], [960, 1425]],
        climb[climb[:, 1] >= 1430], leg(-72791), leg(-72797)[:-4],
        [[1415, 2115], [1413, 2124], [1405, 2130], [1397, 2129], [1385, 2118], [1370, 2098]],
        descent[(descent[:, 0] > 1188) & (descent[:, 0] < 1369)],
        [[1177, 2070], [1168, 2074], [1161, 2090], [1157, 2123], [1161, 2151], [1158, 2170],
         [1152, 2195], [1153, 2223], [1158, 2235], [1170, 2242], [1208, 2248], [1220, 2253],
         [1227, 2263], [1227, 2272], [1218, 2281], [1190, 2284], [1175, 2297], [1164, 2296],
         [1140, 2265], [1114, 2237]],
        leg(-75704), leg(-75703), leg(-75702), leg(-75701), finish[finish[:, 1] > 1416],
    ])
    gaps = np.linalg.norm(np.diff(p, axis=0), axis=1)
    if max(gaps) > 62 or not 7000 < sum(gaps) < 7090:
        raise ValueError('Check road network against the Sassari–Argentiera event map')
    return p[np.r_[True, gaps > .05]]


def distance(p):
    return np.r_[0, np.cumsum(np.linalg.norm(np.diff(p, axis=0), axis=1))]


def plan(p):
    # Fair polygonal road samples but preserve the discrete coastal elbows.
    ext = np.vstack([p[0] + (p[0] - p[1]) * 100, p, p[-1] + (p[-1] - p[-2]) * 100])
    chain = distance(ext)
    chain -= chain[1]
    s = np.arange(-80, chain[-2] + 80)
    line = np.column_stack([np.interp(s, chain, col) for col in ext.T])
    return blur(line, 10, axis=0)[80:-80]


def grid(name, url):
    with ZipFile(fetch(name, url)) as archive, archive.open(archive.namelist()[0]) as data:
        info = {k.lower(): float(v) for k, v in (data.readline().decode().split() for _ in range(6))}
        a = np.fromstring(data.read(), sep=' ', dtype='f').reshape(int(info['nrows']), int(info['ncols']))
        return a[::-1], info


def terrain():
    # 1 m coastal LiDAR tiles in WGS84 UTM zone 32N. Adjacent tiles overlap.
    dem = np.full((3500, 4500), -9999, dtype='f')
    for tile in ['020_20', '020_25', '030_16', '030_17', '030_21', '030_22', '060_05', '070_01', '070_02']:
        name = '458' + tile + '.ZIP'
        a, meta = grid(name, TILES + 'Fascia_costiera_2008_DTM1m/' + name)
        x, y = np.array([meta['xllcenter'], meta['yllcenter']], dtype=int) - ORIGIN
        h, w = a.shape
        dem[y:y+h, x:x+w] = np.maximum(dem[y:y+h, x:x+w], a)
    return lambda p: map_coordinates(dem, p.T[::-1], order=1, mode='nearest').astype(float)


def hills(road, sample, scale):
    # The LiDAR coverage ends outside the road. Join it to the regional
    # 10 m grid, then use a common 20 m mesh on both sides of the hills.
    dtm, meta = grid('458.zip', TILES + 'DTM10m/458.zip')
    cols, rows = np.meshgrid(np.arange(-216, 96), np.arange(-96, 192))
    xy = np.column_stack([cols.ravel(), -rows.ravel()]) * 20 / scale + road[0]
    x, y = UTM.transform(*(xy + ORIGIN).T, direction='INVERSE')
    ix, iy = (x - meta['xllcorner']) / 10 - .5, (y - meta['yllcorner']) / 10 - .5
    h = map_coordinates(dtm.clip(min=-3), [iy, ix], order=1, mode='constant', cval=-3)
    d, _ = cKDTree(road).query(xy)
    lidar = sample(xy)
    h = np.where((d < 175) & (lidar > -.5), lidar, h)
    h[h < .6] = -3  # keep the offshore samples below the wave surface
    return np.rint(h).astype(int).reshape(cols.shape).tolist()


def generate():
    sample = terrain()
    road = plan(roads())
    tangent = np.gradient(road, axis=0)
    right = tangent[:, ::-1] * [1, -1] / np.linalg.norm(tangent, axis=1)[:, None]
    left, centre, outer = [sample(road + x * right) for x in (-1.1, 0, 1.1)]
    if not np.all(np.isfinite(centre)) or centre.min() < 5:
        raise ValueError('Check LiDAR coverage')
    camber = np.clip(blur((outer - left) / 2.2, 14), -.05, .05)
    level = (left + 2 * centre + outer) / 4
    # A dirt road cut into a steep bank may be narrower than the plan
    # uncertainty. Smooth the ridge transition over a longer wheel path.
    s = np.arange(len(road))
    ridge = np.clip(np.minimum(s - 4670, 5760 - s) / 130, 0, 1)
    h = blur(level, 9)
    h += (blur(level, 25) - h) * ridge
    # Match the event distance in 3D without altering the measured heights.
    scale = 1
    for _ in range(4):
        local = (road - road[0]) * [scale, -scale]
        chain = distance(np.column_stack([local, h]))
        scale *= STAGE / chain[-1]
    if abs(scale - 1) > .01:
        raise ValueError('Verify the road book chainage')

    def stations(values, spacing, factor):
        return np.rint(np.interp(np.arange(0, STAGE + 1, spacing), chain, values) * factor).astype(int)

    points = np.column_stack([stations(v, 5, 100) for v in (local[:, 0], h, local[:, 1])])
    banks = [stations(camber, 10, 1000)]
    for x in (-90, -32, -10, 10, 32, 90):
        terrain_level = sample(road + right * x).clip(min=-.5)
        # Keep the ditch open on tight bends where the road has been graded.
        relief = blur(terrain_level - h, 9)
        banks.append(stations(relief, 10, 10))
    # Find the right-hand waterline along the last headland. This also
    # records the bays beyond the 90 m outer terrain samples.
    stations_s = np.arange(5700, STAGE + 1, 5)
    i = np.searchsorted(chain, stations_s).clip(max=len(road)-1)
    rays = road[i, None] + np.arange(134)[None, :, None] * right[i, None]
    low = sample(rays.reshape(-1, 2)).reshape(len(i), -1) < .6
    low[:, -1] = True
    coast = np.rint(blur(low.argmax(axis=1).astype(float), 1.15)).astype(int)
    data = dict(points=points.tolist(), banks=np.column_stack(banks).tolist(), coast=coast.tolist(),
                hills=hills(road, sample, scale))
    DEST.write_text(json.dumps(data, separators=(',', ':')) + '\n')
    print('Length %.1f m, levels %.1f to %.1f m, horizontal scale %.6f' % (chain[-1], h.min(), h.max(), scale))


if __name__ == '__main__':
    generate()
