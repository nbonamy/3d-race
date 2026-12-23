"""Rebuild Ruuhimäki SS5/9. Run with the path to a local download cache.

Requires numpy, scipy, networkx, pyproj and Pillow. No runtime network access.
The plan and elevation remain separate, reusable open data extracts.
See docs/rally.md for sources, licences and survey limitations.
"""
import json
from pathlib import Path
import sys
import urllib.request
import xml.etree.ElementTree as ET
from math import dist

import networkx as nx
import numpy as np
from PIL import Image
from pyproj import Transformer
from scipy.ndimage import gaussian_filter1d as blur, map_coordinates

ROOT = Path(__file__).resolve().parents[1]
CACHE = Path(sys.argv[1])
CACHE.mkdir(exist_ok=True, parents=True)
MAP = ROOT / 'public/maps/ruuhimaki'
MAP.mkdir(exist_ok=True, parents=True)
LAYOUT = ROOT / 'src/circuits/layouts'
STAGE = 7760
DIRECTORY = 'https://www.nic.funet.fi/index/geodata/mml/dem2m/2008_latest/N4/N43/N4342'
API = 'https://api.openstreetmap.org/api/0.6/map?bbox=26.134,62.202,26.21,62.248'


def read(name, url):
    f = CACHE / name
    if not f.exists():
        req = urllib.request.Request(url, headers={'User-Agent': 'Rainline-track-import/1.0'})
        with urllib.request.urlopen(req, timeout=90) as r:
            f.write_bytes(r.read())
    return f


def write(path, data):
    path.write_text(json.dumps(data, separators=(',', ':'), ensure_ascii=False) + '\n')


def roads():
    osm = ET.parse(read('roads.osm', API)).getroot()
    project = Transformer.from_crs(4326, 3067, always_xy=True).transform
    nodes = {n.get('id'): project(float(n.get("lon")), float(n.get("lat"))) for n in osm.findall("node")}
    g = nx.Graph()
    for w in osm.findall("way"):
        if w.find("tag[@k='highway']") is None:
            continue
        refs = [x.get("ref") for x in w.findall("nd")]
        for a, b in zip(refs, refs[1:]):
            g.add_edge(a, b, weight=dist(nodes[a], nodes[b]), way=w.get('id'))
    # ETRS-TM35FIN. Control points from the road book, plus intermediate
    # junctions on Kotamäenkaari and both legs through the finish arena.
    controls = [(458487, 6897489), (457608, 6897775), (457345, 6898034),
                (456181, 6899132), (455412, 6900783), (455328, 6901326),
                (455549, 6901456), (455633, 6901014), (455687, 6901443), (455702, 6901454)]
    via = [min(g, key=lambda n: dist(nodes[n], p)) for p in controls]
    ids = [via[0]]
    for a, b in zip(via, via[1:]):
        ids.extend(nx.shortest_path(g, a, b, weight='weight')[1:])
    ways = list(dict.fromkeys(g[a][b]['way'] for a, b in zip(ids, ids[1:])))
    p = np.array([nodes[n] for n in ids])
    write(MAP / 'roads.json', dict(source=API, credit='© OpenStreetMap contributors, ODbL 1.0',
                                   crs='EPSG:3067', ways=ways, metres=p.round(3).tolist()))
    return p


def distance(p):
    return np.r_[0, np.cumsum(np.linalg.norm(np.diff(p, axis=0), axis=1))]


def plan(p):
    # Fair the long flowing arcs on Ruuhimäentie without rounding off the
    # square junctions. Extend endpoint tangents before convolution.
    length = distance(p)[-1]
    if abs(length - STAGE) > 80:
        raise ValueError('Check the road graph against the SS5 road book')
    ext = np.vstack([p[0] + (p[0] - p[1]) * 4, p, p[-1] + (p[-1] - p[-2]) * 40])
    us = distance(ext)
    us -= us[1]
    s = np.arange(-140, length + 140)
    line = np.column_stack([np.interp(s, us, col) for col in ext.T])
    junctions = np.array([742, 1545, 2390, 3818, 6518, 6805])
    nearest = np.min(abs(s[:, None] - junctions), axis=1)
    main = np.clip(np.minimum(s - 3840, 6490 - s) / 60, 0, 1)
    narrow = np.clip((nearest - 11) / 48, 0, 1)
    narrow = narrow * narrow * (3 - 2 * narrow)
    natural = blur(line, 16, axis=0) * (1 - main[:, None]) + blur(line, 24, axis=0) * main[:, None]
    q = blur(line, 10, axis=0) * (1 - narrow[:, None]) + natural * narrow[:, None]
    return q[140:-140]


def terrain():
    tiles = []
    for tile in 'ABC':
        with Image.open(read(tile + '.tif', DIRECTORY + tile + '.tif')) as im:
            x, y = im.tag_v2[33922][3:5]
            tiles.append((x, y, np.asarray(im)))

    def sample(points):
        x, y = points.T
        h = np.full(len(x), np.nan)
        for a, b, tile in tiles:
            mask = (x >= a) & (x < a + 6000) & (y <= b) & (y > b - 6000)
            h[mask] = map_coordinates(tile, [(b - y[mask]) / 2 - .5, (x[mask] - a) / 2 - .5],
                                      order=1, mode='nearest')
        if not np.all(np.isfinite(h)) or np.min(h) < 0:
            raise ValueError('Elevation sample outside expected tile coverage')
        return h
    return sample


def generate():
    sample = terrain()
    p = roads()
    q = plan(p)
    # Estimate camber and remove ditch/vegetation outliers before smoothing.
    tangent = np.gradient(q, axis=0)
    right = tangent[:, ::-1] * [1, -1] / np.linalg.norm(tangent, axis=1)[:, None]
    left, middle, outside = [sample(q + x * right) for x in (-1.25, 0, 1.25)]
    level = (left + 2 * middle + outside) / 4
    camber = np.clip(blur((outside - left) / 2.5, 14), -.046, .046)
    write(MAP / 'elevation.json', dict(
        credit='National Land Survey of Finland, Elevation model 2 m, 12/2026, CC BY 4.0',
        tiles=['N4342' + x for x in 'ABC'], datum='N2000',
        description='Centre heights in cm on smoothed road plan every 2 m of raw chainage',
        cm=np.rint(level[::2] * 100).astype(int).tolist()))
    # Keep real convex/concave transitions on the jump straight. The arena
    # was reworked after this survey. The constructed takeoff is added in JS.
    h = blur(level, 7)
    s = np.arange(len(q))
    blend = np.clip(np.minimum(s - 5700, 6320 - s) / 60, 0, 1)
    h += (blur(level, 5) - h) * blend
    arena = np.clip(np.minimum(s - 6690, 7570 - s) / 75, 0, 1)
    h += (blur(level, 15) - h) * arena
    local = (q - q[0]) * [1, -1]
    # Distribute the few metres lost to smoothing along each leg, keeping
    # junctions and the jump straight at the road book chainages.
    knots = [0, 743, 1545, 2390, 3818, 5282, 5904, 6518, 6805, len(q) - 1]
    measured = [0, 730, 1550, 2390, 3830, 5260, 5880, 6510, 6800, STAGE]
    for _ in range(3):
        old = distance(np.column_stack([local, h]))
        scale = np.diff(measured) / np.diff(old[knots])
        factors = np.repeat(scale, np.diff(knots))
        local[1:] = np.cumsum(np.diff(local, axis=0) * factors[:, None], axis=0)
    chain = distance(np.column_stack([local, h]))
    def samples(values, step, scale=1):
        return np.rint(np.interp(np.arange(0, STAGE + 1, step), chain, values) * scale).astype(int)
    # Centimetres retain a smooth pitch over crests. Store crossfall per mille.
    data = np.column_stack([samples(c, 5, 100) for c in (local[:, 0], h, local[:, 1])])
    profile = np.column_stack([samples(camber, 20, 1000)] +
                              [samples(blur(sample(q + dx * right) - h, 10), 20, 10)
                               for dx in (-90, -32, -10, 10, 32, 90)])
    write(LAYOUT / 'ruuhimaki.json', dict(points=data.tolist(), banks=profile.tolist()))
    print('Road distance %.1f m, levels %.1f – %.1f m' % (chain[-1], h.min(), h.max()))


if __name__ == '__main__':
    generate()
