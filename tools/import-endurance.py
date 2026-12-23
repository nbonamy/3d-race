"""Import the full Le Mans and Nordschleife layouts; retain reusable source data.

Run from the game root. Geometry is ODbL; elevation is Open-Meteo/Copernicus,
CC BY 4.0. Cached responses make regeneration deterministic and offline.
"""
import bisect
import json
import math
from pathlib import Path
import urllib.request
import urllib.parse
import time

ROOT = Path(__file__).resolve().parents[1]
SOURCES = ROOT / 'public/maps/endurance'
SOURCES.mkdir(parents=True, exist_ok=True)
ATLAS = 'https://raw.githubusercontent.com/tobi/track-atlas/8c12ac414ea74ffe4a3ef74b294a2eafab7ee60d/tracks/circuit-de-la-sarthe/raw/'


def load(name, url):
    dest = SOURCES / name
    if not dest.exists():
        req = urllib.request.Request(url, headers={'User-Agent': 'Rainline-track-import/1.0'})
        for attempt in range(5):
            try:
                with urllib.request.urlopen(req, timeout=40) as response:
                    data = json.load(response)
                break
            except urllib.error.HTTPError as error:
                if error.code != 429 or attempt == 4:
                    raise
                print('Elevation request rate limit; waiting before retry:', name, flush=True)
                time.sleep(30)
        # Map source metadata needs no contributor account identifiers.
        for item in data.get('elements', []):
            for key in ['user', 'uid', 'changeset']:
                item.pop(key, None)
        dest.write_text(json.dumps(data, separators=(',', ':')) + '\n')
    return json.loads(dest.read_text())


def metres(coords, origin):
    lon, lat = origin
    return [((x-lon)*111195*math.cos(math.radians(lat)), (lat-y)*111195) for x, y in coords]


def distances(points):
    out = [0]
    for a, b in zip(points, points[1:]):
        out.append(out[-1] + math.dist(a, b))
    return out


def interpolate(points, stations, s):
    j = min(len(stations)-1, max(1, bisect.bisect_left(stations, s)))
    u = (s-stations[j-1]) / (stations[j]-stations[j-1])
    return [a+(b-a)*u for a, b in zip(points[j-1], points[j])]


def elevation(name, coordinates):
    result = []
    for start in range(0, len(coordinates), 100):
        part = coordinates[start:start+100]
        url = 'https://api.open-meteo.com/v1/elevation?' + urllib.parse.urlencode({
            'latitude': ','.join(f'{p[1]:.6f}' for p in part),
            'longitude': ','.join(f'{p[0]:.6f}' for p in part),
        })
        result.extend(load(f'{name}-elevation-{start//100}.json', url)['elevation'])
    assert len(result) == len(coordinates) and all(isinstance(h, (int, float)) for h in result)
    return result


def nearest_distance(p, edge):
    best = float('inf')
    for a, b in zip(edge, edge[1:]):
        dx, dz = b[0]-a[0], b[1]-a[1]
        if dx*dx+dz*dz == 0:
            continue
        t = max(0, min(1, ((p[0]-a[0])*dx+(p[1]-a[1])*dz)/(dx*dx+dz*dz)))
        best = min(best, math.hypot(p[0]-a[0]-t*dx, p[1]-a[1]-t*dz))
    return best


def smooth(values, sigma):
    weights = [(d, math.exp(-0.5*(d/sigma)**2)) for d in range(-math.ceil(3*sigma), math.ceil(3*sigma)+1)]
    return [sum(values[(i+d) % len(values)]*w for d, w in weights)/sum(w for _, w in weights) for i in range(len(values))]


def build(name, coords, official, width_at, sections, source, cache_name=None):
    cache_name = cache_name or name
    origin = coords[0]
    points = metres(coords, origin)
    if points[-1] != points[0]:
        points.append(points[0])
        coords.append(coords[0])
    stations = distances(points)
    actual = stations[-1]
    # Uniform width/elevation stations allow smooth changes at OSM way joins.
    count = math.ceil(official/20)
    widths = smooth([width_at(interpolate(points, stations, actual*i/count), actual*i/count)/2 for i in range(count)], 1)
    assert min(widths) > 3 and max(widths) < 14, (name, min(widths), max(widths))
    count_y = math.ceil(official/50)
    road_coords = [interpolate(coords, stations, actual*i/count_y) for i in range(count_y)]
    road_y = smooth(elevation(cache_name+'-road', road_coords), 2.5 if name == 'nordschleife' else 1.25)
    if name == 'nordschleife':
        # A 90 m DEM sees steep adjacent hillsides and tree tops. Bound the
        # reconstructed road grades by the published +17% / -11% limits.
        step = official / count_y
        for _ in range(100):
            for i in range(len(road_y)):
                j = (i + 1) % len(road_y)
                delta = road_y[j] - road_y[i]
                excess = delta - max(-0.11 * step, min(0.17 * step, delta))
                road_y[i] += excess / 2
                road_y[j] -= excess / 2
    levels = [[round(official*i/count_y, 3), round(y-road_y[0], 3)] for i, y in enumerate(road_y)] + [[official, 0]]
    # Terrain elevations use the same local datum as the road.
    pad = 800
    left, right = min(p[0] for p in points)-pad, max(p[0] for p in points)+pad
    top, bottom = min(p[1] for p in points)-pad, max(p[1] for p in points)+pad
    n = 32
    grid_coords = [[origin[0]+(left+(right-left)*i/(n-1))/(111195*math.cos(math.radians(origin[1]))),
                    origin[1]-(bottom-(bottom-top)*j/(n-1))/111195] for j in range(n) for i in range(n)]
    heights = elevation(cache_name+'-terrain', grid_coords)
    terrain = dict(left=left, right=right, top=top, bottom=bottom, gridSize=n, heights=heights)
    layout = dict(id=name, origin=origin, points=[[round(x, 3), round(z, 3)] for x, z in points[:-1]],
                  widths=[[round(official*i/count, 3), round(w, 3)] for i, w in enumerate(widths)] + [[official, round(widths[0], 3)]],
                  levels=levels, sections=sections, source=source, sourceLength=round(actual, 3),
                  credit='© OpenStreetMap contributors', license='https://opendatacommons.org/licenses/odbl/1-0/')
    for folder, data in [('layouts', layout), ('venues', terrain)]:
        (ROOT / f'src/circuits/{folder}/{name}.json').write_text(json.dumps(data, separators=(',', ':'))+'\n')
    print(name, 'source metres', round(actual, 2), 'official', official, 'width', round(min(widths)*2, 2), round(max(widths)*2, 2),
          'relief', round(max(road_y)-min(road_y), 1), flush=True)


def lemans():
    route = load('lemans.geojson', ATLAS+'layers/24h.geojson')
    surface = load('lemans-surface.geojson', ATLAS+'layers/24h.surface.geojson')
    seed = load('lemans-osm-seed.geojson', ATLAS+'seed-24h.geojson')
    # The measured midline contains lane-edge jumps at pit/service junctions.
    # Use the connected OSM raceway for the plan, retaining measured edge widths.
    coords = seed['geometry']['coordinates']
    origin = coords[0]
    edges = [metres(f['geometry']['coordinates'], origin) for f in surface['features'] if f['properties'].get('role') in ['edge_left', 'edge_right']]
    sections = [dict(name=f['properties'].get('display', ''), s=round(f['properties']['marker']*13626, 2))
                for f in route['features'] if f['geometry']['type']=='Point' and f['properties'].get('role')=='corner']
    build('lemans', coords, 13626, lambda p, s: sum(nearest_distance(p, e) for e in edges), sections,
          ATLAS+'seed-24h.geojson', 'lemans-osm')


def nordschleife():
    data = load('nordschleife-osm.json', 'https://api.openstreetmap.org/api/0.6/relation/38566/full.json')
    start = load('nordschleife-start.json', 'https://api.openstreetmap.org/api/0.6/node/344795876.json')['elements'][0]
    nodes = {e['id']: e for e in data['elements'] if e['type']=='node'}
    ways = {e['id']: e for e in data['elements'] if e['type']=='way'}
    relation = next(e for e in data['elements'] if e['type']=='relation' and e['id']==38566)
    chain, widths, labels = [], [], []
    for m in relation['members']:
        way = ways[m['ref']]
        ids = way['nodes']
        assert not chain or chain[-1] == ids[0], 'OSM route must connect in driving direction'
        chain.extend(ids if not chain else ids[1:])
        widths.extend([float(way['tags']['width'])]*(len(ids)-1))
        labels.extend([way['tags'].get('name','')]*(len(ids)-1))
    assert chain[-1] == chain[0]
    coords = [[nodes[n]['lon'], nodes[n]['lat']] for n in chain]
    origin = [start['lon'], start['lat']]
    local = metres(coords, origin)
    # Project the separately mapped T13 timing marker onto its raceway segment.
    candidates = []
    for i, (a, b) in enumerate(zip(local, local[1:])):
        dx, dz = b[0]-a[0], b[1]-a[1]
        u = max(0, min(1, -(a[0]*dx+a[1]*dz)/(dx*dx+dz*dz)))
        candidates.append((math.hypot(a[0]+u*dx, a[1]+u*dz), i, u))
    _, i, u = min(candidates)
    first = [a+(b-a)*u for a, b in zip(coords[i], coords[i+1])]
    coords = [first]+coords[i+1:-1]+coords[:i+1]+[first]
    widths = widths[i:]+widths[:i+1]
    labels = labels[i:]+labels[:i+1]
    stations = distances(metres(coords, first))
    sections = [dict(name=label, s=round(stations[j]/stations[-1]*20832, 2)) for j, label in enumerate(labels)
                if label and (j==0 or label != labels[j-1])]
    # The way tags assign a single width to long sections (almost 7 km at
    # Hatzenbach). Check them against the separately traced asphalt edges.
    asphalt = load('nordschleife-asphalt.json', 'https://api.openstreetmap.org/api/0.6/relation/19275020/full.json')
    vertices = {e['id']: (e['lon'], e['lat']) for e in asphalt['elements'] if e['type']=='node'}
    edges = [metres([vertices[n] for n in e['nodes']], first) for e in asphalt['elements'] if e['type']=='way']
    assert len(edges) == 2 and all(edge[0] == edge[-1] for edge in edges)

    def width_at(p, s):
        tagged = widths[min(len(widths)-1, max(0, bisect.bisect_right(stations, s)-1))]
        measured = sum(nearest_distance(p, edge) for edge in edges)
        # Reject cuts across inside bends and paved side roads. Treat the
        # remaining two estimates equally before the 20 m smoothing pass.
        if not 7 <= measured <= 12.5 or abs(measured-tagged) > 2:
            return tagged
        return (tagged+measured)/2
    build('nordschleife', coords, 20832, width_at, sections, 'https://www.openstreetmap.org/relation/38566')


if __name__ == '__main__':
    lemans()
    nordschleife()
