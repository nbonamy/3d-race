"""Rebuild La Bollène-Vésubie – Col de Turini with an on-disk source cache.

python3 tools/import-turini.py node_modules/.cache/turini
Needs numpy, scipy, networkx, pyproj and shapely. Sources and terms are in
public/circuits-LICENSE.txt. Lambert-93 x points east, game z points south.
"""

import itertools
import json
import sys
import urllib.request
from pathlib import Path
from xml.etree import ElementTree

import networkx as nx
import numpy as np
import shapely
from pyproj import Transformer
from scipy.ndimage import gaussian_filter1d as blur
from scipy.ndimage import map_coordinates
from scipy.signal import find_peaks
from scipy.spatial import Delaunay, cKDTree

ROOT = Path(__file__).resolve().parents[1]
CACHE = Path(sys.argv[1])
CACHE.mkdir(exist_ok=True, parents=True)
LENGTH = 14800
RIM_WIDTH = 6.2  # Centreline to the seam behind the wall, in metres
START, END, STEP = -48, LENGTH + 116, 4
ORIGIN = np.array([1047000, 6331000])
OSM_URL = 'https://api.openstreetmap.org/api/0.6/map?bbox=7.319,43.972,7.408,44.013'


def fetch(name, url):
    f = CACHE / name
    if not f.exists():
        req = urllib.request.Request(url, headers={'User-Agent': 'Rainline-stage-import/1.0'})
        with urllib.request.urlopen(req, timeout=100) as response:
            f.write_bytes(response.read())
    return f


def elevation(name, x, y, cols, rows, step):
    url = (
        'https://data.geopf.fr/wms-r/wms?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&'
        'LAYERS=ELEVATION.ELEVATIONGRIDCOVERAGE.HIGHRES&STYLES=&CRS=EPSG:2154&'
        f'BBOX={x},{y},{x + step * cols},{y + step * rows}&WIDTH={cols}&HEIGHT={rows}&'
        'FORMAT=image%2Fx-bil%3Bbits%3D32'
    )
    data = np.fromfile(fetch(name, url), '<f').reshape(rows, cols)
    offset = np.array([ORIGIN[1] - y, x - ORIGIN[0]])

    def sample(points):
        ij = points[:, ::-1] - offset
        return map_coordinates(data, (ij.T / step) + [[rows - 0.5], [-0.5]], order=1, mode='nearest')

    return sample


near = elevation('high.bil', 1046000, 6328000, 3500, 2000, 2)
far = elevation('far.bil', 1034000, 6317000, 1600, 1600, 20)


def roads():
    xml = ElementTree.parse(fetch('turini.osm', OSM_URL))
    coord = {int(n.get('id')): (float(n.get('lon')), float(n.get('lat'))) for n in xml.iter('node')}
    projection = Transformer.from_crs(4326, 2154, always_xy=True)
    xy = np.array(projection.transform(*np.array(list(coord.values())).T)).T
    pos = dict(zip(coord, (xy - ORIGIN) * [1, -1]))
    graph = nx.Graph()
    houses = []
    for way in xml.iter('way'):
        tags = {t.get('k'): t.get('v') for t in way.iter('tag')}
        ids = [int(n.get('ref')) for n in way.iter('nd')]
        if tags.get('highway') in ('primary', 'secondary', 'tertiary', 'unclassified', 'residential'):
            for a, b in itertools.pairwise(ids):
                graph.add_edge(
                    a, b, d=np.linalg.norm(pos[a] - pos[b]), span='bridge' in tags, bore='tunnel' in tags
                )
        if 'building' in tags and len(ids) >= 4:
            houses.append((np.array([pos[n] for n in ids[:-1]]), tags['building']))
    route = nx.shortest_path(graph, 846949189, 3753021811, 'd')
    segments = [graph[a][b] for a, b in itertools.pairwise(route)]
    q = np.r_[0, np.cumsum([e['d'] for e in segments])]

    def structures(key):
        changes = np.diff(np.array([False] + [e[key] for e in segments] + [False]))
        return q[changes].reshape(-1, 2)

    return np.array([pos[i] for i in route]), q, structures('span'), structures('bore'), houses


def survey(nodes, q, bridges, tunnels):
    d = np.arange(0, q[-1])
    raw = np.array([np.interp(d, q, c) for c in nodes.T]).T
    # The DEM follows the ravine floor and the land over the tunnel.
    # Bridge the two abutments before filtering the road profile.
    level = near(raw)
    for a, b in np.vstack((bridges, tunnels)):
        i, j = int(a) - 16, int(b) + 16
        level[i:j] = np.linspace(level[i], level[j], j - i, endpoint=False)
    level = blur(level, 27)
    # Smooth the bearing rather than the XY coordinates. At two junctions
    # mapped as a single point we need space for a full steering-lock turn.
    yaw = np.unwrap(np.arctan2(np.gradient(raw[:, 0]), -np.gradient(raw[:, 1])))
    tight = np.abs(np.gradient(blur(yaw, 12))) > 0.069
    weight = np.minimum(1, 4 * blur(tight.astype(float), 21))

    def fit(sigma):
        smooth = blur(yaw, sigma) * (1 - weight) + blur(yaw, 21) * weight
        unit = np.c_[np.sin(smooth), -np.cos(smooth)]
        xy = np.cumsum(unit, axis=0) - 0.5 * unit
        xy += blur(raw - xy, 78, axis=0)
        line = np.c_[xy[:, 0], level, xy[:, 1]]
        ds = np.r_[0, np.cumsum(np.linalg.norm(np.diff(line, axis=0), axis=1))]
        return line, ds - ds[32]

    # Align the timing beams, leaving space up to the summit crossroads.
    low, high = 8, 24
    for _ in range(16):
        sigma = (low + high) / 2
        line, arc = fit(sigma)
        if arc[-86] > LENGTH:
            low = sigma
        else:
            high = sigma
    grid = np.arange(LENGTH + 1)
    road = np.array([np.interp(grid, arc, c) for c in line.T]).T
    tangent = np.gradient(road[:, [0, 2]], axis=0)
    curve = np.gradient(np.unwrap(np.arctan2(tangent[:, 0], -tangent[:, 1])))
    print(
        'Altitude',
        road[[0, -1], 1].round(1),
        'max grade',
        round(abs(np.gradient(road[:, 1])).max(), 3),
        'radius',
        round(1 / np.abs(curve).max(), 1),
        'sigma',
        round(sigma, 3),
    )

    def station(values):
        return np.rint(np.interp(values, d, arc)).astype(int)

    return road, curve, station(bridges), station(tunnels)


def terrain(road):
    # Cut a single hole out of one terrain mesh for the whole road. The
    # inner ring also defines the seam along the back of the retaining walls.
    xy = road[:, [0, 2]]
    stations = np.arange(START, END + 1, STEP)
    s = np.clip(stations, 0, LENGTH)
    vec = np.gradient(xy, axis=0)[s]
    center = xy[s] + vec * (stations - s)[:, None]
    right = np.c_[-vec[:, 1], vec[:, 0]] / np.linalg.norm(vec, axis=1)[:, None]
    offset = right * RIM_WIDTH
    rim = np.vstack((center - offset, (center + offset)[::-1]))
    polygon = shapely.Polygon(rim)
    assert polygon.is_valid
    shapely.prepare(polygon)

    # Refine only around driving surfaces. Irregular sampling breaks up the
    # straight grid lines visible on otherwise lightly tessellated ridges.
    rng = np.random.default_rng(16)
    tree = cKDTree(center)
    layers = [rim]
    for step, lo, hi in [
        (6, 8.6, 22),
        (12, 22, 68),
        (25, 68, 208),
        (50, 208, 650),
        (79, 650, 1850),
        (125, 1850, 5000),
        (201, 5000, 12500),
    ]:
        x, z = np.mgrid[-200 - hi : 5300 + hi : step, -1000 - hi : 1500 + hi : step]
        points = np.c_[x.ravel(), z.ravel()] + rng.uniform(-0.34, 0.34, (x.size, 2)) * step
        distance, _ = tree.query(points, distance_upper_bound=hi)
        # Preserve the individual ledges where the M70 cuts across the gorge.
        gorge = (np.abs(points[:, 0] - 1070) < 110) & (np.abs(points[:, 1] - 805) < 96)
        layers.append(points[(distance >= lo) & (distance < hi) & ~gorge])
    x, z = np.mgrid[960:1180:3.3, 709:901:3.3]
    rock = np.c_[x.ravel(), z.ravel()] + rng.uniform(-0.91, 0.91, (x.size, 2))
    layers.append(rock[tree.query(rock)[0] >= 8.6])
    vertices = np.round(np.vstack(layers), 1)
    triangles = Delaunay(vertices).simplices
    centroids = vertices[triangles].mean(axis=1)
    triangles = triangles[~shapely.contains_xy(polygon, *centroids.T)]
    # Every adjoining pair along the rim has to be present in the mesh.
    edges = set()
    for a, b, c in triangles[(triangles < len(rim)).any(axis=1)].tolist():
        edges.update([(a, b), (b, c), (c, a)])
    for i in range(len(rim)):
        j = (i + 1) % len(rim)
        assert (i, j) in edges or (j, i) in edges, i

    height = far(vertices)
    inside = (
        (vertices[:, 0] > -980)
        & (vertices[:, 0] < 5980)
        & (vertices[:, 1] > -980)
        & (vertices[:, 1] < 2980)
    )
    height[inside] = near(vertices[inside])
    # Smooth just the retaining wall profile. At bridge and tunnel portals
    # the world continues underneath or over the top of the carriageway.
    for j in [0, 1]:
        a, b = j * len(s), (j + 1) * len(s)
        base = road[s, 1] + np.gradient(road[:, 1])[s] * (stations - s)
        side = height[a:b]
        if j:
            side = side[::-1]
        side[:] = base + blur(side - base, 1.4)
    packed = np.c_[vertices[:, 0], height, vertices[:, 1]]
    print('Terrain vertices', len(vertices), 'faces', len(triangles), 'max height', round(height.max()))
    return {
        'rim': len(center),
        'rimWidth': RIM_WIDTH,
        'vertices': np.rint(packed * 10).astype(int).ravel().tolist(),
        'triangles': triangles[:, ::-1].ravel().tolist(),
    }


def village(houses, road):
    # Footprints are simplified to oriented boxes. Keep the ridge village,
    # its church, the outlying hamlets and the inns by the col.
    tree = cKDTree(road[:, [0, 2]])
    result = []
    for vertices, kind in houses:
        building = shapely.Polygon(vertices)
        if not building.is_valid or building.area < 24:
            continue
        box = shapely.oriented_envelope(building)
        (x, z) = box.centroid.coords[0]
        if x > 1050 and x < 4950:
            continue
        v, w = np.diff(np.array(box.exterior.coords)[:3], axis=0)
        width, depth = np.linalg.norm(v), np.linalg.norm(w)
        if max(width, depth) > 50 or tree.query([x, z])[0] < np.hypot(width, depth) * 0.5 + RIM_WIDTH + 0.5:
            continue
        result.append(
            [
                round(x, 1),
                round(z, 1),
                round(float(near(np.array([[x, z]]))[0]), 1),
                round(float(width), 1),
                round(float(depth), 1),
                round(float(np.arctan2(-v[1], v[0])), 3),
                int(kind == 'church'),
            ]
        )
    return result


def calls(curve):
    # Detect sustained changes in heading, combining apexes of a single
    # long bend. Call the turn before the apex and reserve grade 1 for the
    # slowest bends. Direction is relative to the climbing crew.
    out = []
    for side in (-1, 1):
        turn = side * curve
        for i in find_peaks(turn, prominence=0.006, height=0.006, distance=35)[0]:
            start = i
            end = i
            while start > 0 and turn[start] > 0.003:
                start -= 1
            while end < LENGTH and turn[end] > 0.003:
                end += 1
            if np.argmax(turn[start:end]) + start != i:
                continue
            sweep = turn[start:end].sum()
            if sweep < 0.27:
                continue
            name = 'right' if side > 0 else 'left'
            grade = int(np.searchsorted([18, 27, 42, 62, 95], 1 / turn[i])) + 1
            row = [int(i - np.clip((i - start) * 0.68, 17, 43)), name, grade]
            if sweep > 2.45 and grade <= 2:
                row.append('Hairpin')
                row[0] = int(i - 23)
            elif (end - start) > 102:
                row.append('Long')
            elif i - start > (end - i) * 1.6:
                row.append('Tightens')
            elif end - i > (i - start) * 1.8:
                row.append('Opens')
            out.append(row)
    notes = sorted(out) + [[LENGTH, 'finish']]
    print('Pace notes', len(notes), 'hairpins', [r[0] for r in notes if r[-1] == 'Hairpin'])
    return notes


def save(name, value):
    out = ROOT / name
    out.write_text(json.dumps(value, separators=(',', ':')) + '\n')
    print(name, out.stat().st_size)


raw, q, spans, bores, houses = roads()
save(
    'public/maps/turini-roads.json',
    {
        'source': OSM_URL,
        'credit': '© OpenStreetMap contributors, ODbL 1.0',
        'crs': 'EPSG:2154',
        'points': np.round(ORIGIN + raw * [1, -1], 2).tolist(),
    },
)
road, curve, bridges, tunnels = survey(raw, q, spans, bores)
print('Bridges', bridges.tolist(), 'tunnel', tunnels.tolist())
layout = {
    'points': np.rint(road[::4] * 100).astype(int).tolist(),
    'bridges': bridges.tolist(),
    'tunnels': tunnels.tolist(),
    'notes': calls(curve),
}
save('src/circuits/layouts/turini.json', layout)
mesh = terrain(road)
mesh['buildings'] = village(houses, road)
save('public/maps/turini.json', mesh)
