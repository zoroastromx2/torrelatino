"""Build the local coordinate dataset used by the Bellas Artes pocket-city scene.

The extract is intentionally small, so the pipeline keeps every OpenStreetMap
attribute that carries architectural meaning (levels, height, roof shape, wall
and roof colours, building class) and only falls back to inference where the
source has nothing to say.  Named buildings get documented dimensions and a
style that drives the facade, roof and trim geometry in the renderer.
"""

from __future__ import annotations

import hashlib
import json
import math
import random
import re
import xml.etree.ElementTree as ET
from pathlib import Path

from shapely.geometry import LineString, Point, Polygon, box
from shapely.ops import unary_union


ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / "data"

LAT0 = 19.434242
LON0 = -99.140864
METERS_PER_DEG_LAT = 111_320.0
METERS_PER_DEG_LON = METERS_PER_DEG_LAT * math.cos(math.radians(LAT0))
BASE_HALF = 200.0
EDGE = 198.0

# Documented dimensions (metres to the eaves / wall top) and material character.
# Bellas Artes: 42.5 m to the roof, 53 m to the dome finial (INBA / Wikipedia).
# Torre Latinoamericana: 182 m structural height, 44 floors, glass-aluminium
# curtain wall.  Postal: cantera palace, mansard roof and clock tower.
KNOWN_BUILDINGS = {
    "palacio de bellas artes": {
        "height": 42.5, "floors": 3, "style": "marble", "landmark": "bellas-artes",
        "roof": "flat", "roof_color": "#933a2c", "trim": "#f1ebde", "wall": "#ece5d7",
    },
    "torre latinoamericana": {
        "height": 182.0, "floors": 44, "style": "glass", "landmark": "torre-latino",
        "roof": "flat", "roof_color": "#b6bbb8", "trim": "#d9dcd7", "wall": "#c6cdcb",
    },
    "palacio postal": {
        "height": 26.0, "floors": 3, "style": "cantera", "landmark": "postal",
        "roof": "mansard", "roof_height": 8.0, "roof_color": "#59665f", "trim": "#e6dcc7",
    },
    "palacio de iturbide": {
        "height": 16.0, "floors": 2, "style": "tezontle", "landmark": "iturbide",
        "roof": "flat", "roof_color": "#9d5945", "trim": "#dccfb8",
    },
    "casa de los azulejos": {
        "height": 13.5, "floors": 3, "style": "talavera", "landmark": "azulejos",
        "roof": "flat", "roof_color": "#a55a44", "trim": "#e7dfcf",
    },
    "banco de mexico": {
        "height": 32.0, "floors": 8, "style": "stone", "landmark": "banxico",
        "roof": "flat", "roof_color": "#a09a8e",
    },
    "edificio la nacional": {
        "height": 55.0, "floors": 13, "style": "artdeco", "landmark": "nacional",
        "roof": "flat", "roof_color": "#a5a094",
    },
    "edificio la nacional ii": {
        "height": 20.0, "floors": 5, "style": "stone", "landmark": "nacional2",
        "roof": "flat", "roof_color": "#a09a8e",
    },
    "edificio miguel e. abed": {
        "height": 109.0, "floors": 29, "style": "modern", "landmark": "abed",
        "roof": "flat", "roof_color": "#9c998f",
    },
    "edificio guardiola": {
        "height": 22.0, "floors": 6, "style": "stone", "landmark": "guardiola",
        "roof": "flat", "roof_color": "#9d978b",
    },
    "iglesia de san francisco": {
        "height": 19.0, "floors": 1, "style": "cantera", "landmark": "church",
        "roof": "gabled", "roof_height": 7.0, "roof_color": "#9d5a43",
    },
    "templo expiatorio de san felipe de jesus": {
        "height": 20.0, "floors": 1, "style": "cantera", "landmark": "church",
        "roof": "gabled", "roof_height": 6.5, "roof_color": "#9d5a43",
    },
    "templo de la santisima trinidad (iglesia metodista de mexico)": {
        "height": 18.0, "floors": 1, "style": "cantera", "landmark": "church",
        "roof": "gabled", "roof_height": 6.0, "roof_color": "#9d5a43",
    },
    "palacio de mineria": {
        "height": 21.0, "floors": 2, "style": "cantera", "landmark": "palace",
        "roof": "flat", "roof_color": "#8b867a",
    },
    "museo nacional de arte": {
        "height": 21.0, "floors": 3, "style": "cantera", "landmark": "palace",
        "roof": "flat", "roof_color": "#8b867a",
    },
    "museo interactivo de economia": {
        "height": 23.0, "floors": 3, "style": "tezontle", "landmark": "palace",
        "roof": "flat", "roof_color": "#8b867a",
    },
    "salon corona": {
        "height": 14.0, "floors": 3, "style": "stucco", "landmark": "corona",
        "roof": "flat", "roof_color": "#a09a8e",
    },
    "hotel marlowe": {
        "height": 21.0, "floors": 6, "style": "stucco", "landmark": "marlowe",
        "roof": "flat", "roof_color": "#a09a8e",
    },
    "museo del ejercito y fuerza aerea mexicanos bethlemitas": {
        "height": 17.0, "floors": 2, "style": "stone", "landmark": "museum",
        "roof": "flat", "roof_color": "#8f8a80",
    },
    "capilla de betlemitas": {
        "height": 13.0, "floors": 1, "style": "cantera", "landmark": "church",
        "roof": "gabled", "roof_height": 5.0, "roof_color": "#9d5a43",
    },
    "fan center": {
        "height": 19.2, "floors": 6, "style": "modern", "landmark": "retail",
        "roof": "flat", "roof_color": "#a09a8e",
    },
    "frikiplaza": {
        "height": 19.2, "floors": 6, "style": "modern", "landmark": "retail",
        "roof": "flat", "roof_color": "#a09a8e",
    },
}

# Curated palette grounded in the Centro Histórico: stucco ochres and corals,
# cantera limestone, tezontle volcanic stone, pigeon-grey concrete.
STYLE_WALLS = {
    "stucco": ["#d9c5a5", "#cfb58f", "#c9a87e", "#c17c5c", "#b56a52",
               "#c9a25e", "#8f9d8c", "#7d8f88", "#d6b98c", "#e0d2bc",
               "#a9b3a6", "#c98f74", "#d7bb93", "#bc8f6d"],
    "palace": ["#e5dccb", "#d9ccb4", "#d3c2a6", "#e8e0d2"],
    "cantera": ["#d6c9b0", "#c9baa0", "#b8ab93", "#ded3bd", "#cfc2a8"],
    "stone": ["#d6c9b0", "#c9baa0", "#b8ab93", "#ded3bd"],
    "tezontle": ["#9a5140", "#a65a47", "#8f4a3b", "#a85f4b"],
    "glass": ["#b9c3c4", "#aab7ba", "#c4cdcd", "#9fb0b4"],
    "concrete": ["#c2bfb5", "#b5b1a6", "#cecbc2", "#aba89e"],
    "brick": ["#b2705a", "#a8654f", "#c08169", "#9d5c48"],
    "tile": ["#e3ddd0"],
    "marble": ["#ece5d7"],
    "talavera": ["#e9e3d5"],
    "artdeco": ["#cfc9bb", "#c3bcae", "#d6d0c2"],
    "modern": ["#c7c3b8", "#b9b6ac", "#d2cfc6", "#aeb3b0"],
}

ROOF_FLAT = ["#8f8a80", "#9a9489", "#827d74", "#a39a8a", "#7f7a72",
             "#948c7c", "#8a8072", "#9f9483"]
ROOF_TILE = ["#a95842", "#b5654c", "#9e4e39", "#b76a45", "#a35b41"]
ROOF_SPECIAL = ["#6f7b74", "#7d7f78", "#8b8d88"]

OSM_COLORS = {
    "white": "#eee9dc", "whitesmoke": "#e8e4d9", "black": "#3f3d38",
    "grey": "#a8a49b", "gray": "#a8a49b", "dimgrey": "#6d6b64",
    "darkgrey": "#7c7971", "lightgrey": "#c9c5ba", "silver": "#b9bcbb",
    "yellow": "#d7b45e", "gold": "#c9a24c", "indianred": "#af5a47",
    "red": "#a9503d", "brown": "#8a6448", "beige": "#d9cbb2",
    "papayawhip": "#eadfc7", "navajowhite": "#e2c89b", "seagreen": "#5e7c66",
    "whitesmoke ": "#e8e4d9", "orange": "#c98355", "tan": "#d1b58c",
}

ROAD_WIDTHS = {
    "primary": 18.0, "primary_link": 10.0, "secondary": 14.0,
    "tertiary": 10.0, "residential": 7.0, "unclassified": 6.5,
    "service": 4.2, "living_street": 6.0, "pedestrian": 8.0,
    "footway": 2.2, "path": 1.8, "steps": 2.2,
}
PATH_CLASSES = {"footway", "path", "steps", "pedestrian"}


def local_xy(lon: float, lat: float) -> tuple[float, float]:
    return (
        (lon - LON0) * METERS_PER_DEG_LON,
        -(lat - LAT0) * METERS_PER_DEG_LAT,
    )


def clean_number(value: float) -> float:
    return round(float(value), 2)


def ring_coords(points) -> list[list[float]]:
    return [[clean_number(x), clean_number(y)] for x, y in points]


def polygon_parts(geom, min_area: float = 3.0) -> list[dict]:
    if geom.is_empty:
        return []
    if geom.geom_type == "Polygon":
        polygons = [geom]
    elif geom.geom_type == "MultiPolygon":
        polygons = list(geom.geoms)
    else:
        return []

    result = []
    for polygon in polygons:
        if polygon.area < min_area:
            continue
        result.append(
            {
                "outer": ring_coords(polygon.exterior.coords)[:-1],
                "holes": [
                    ring_coords(interior.coords)[:-1]
                    for interior in polygon.interiors
                ],
            }
        )
    return result


def line_parts(geom) -> list[list[list[float]]]:
    if geom.is_empty:
        return []
    if geom.geom_type == "LineString":
        lines = [geom]
    elif geom.geom_type == "MultiLineString":
        lines = list(geom.geoms)
    else:
        return []
    return [
        [[clean_number(x), clean_number(y)] for x, y in line.coords]
        for line in lines
        if line.length > 0.4
    ]


def hash01(value: str) -> float:
    digest = hashlib.sha256(value.encode("utf-8")).digest()
    return int.from_bytes(digest[:8], "big") / 2**64


def parse_number(value: str | None) -> float | None:
    if not value:
        return None
    match = re.search(r"-?\d+(?:\.\d+)?", str(value))
    return float(match.group()) if match else None


def blend(hex_a: str, hex_b: str, amount: float) -> str:
    """Mix two #rrggbb colours, amount 0..1 toward b."""
    a = [int(hex_a[i : i + 2], 16) for i in (1, 3, 5)]
    b = [int(hex_b[i : i + 2], 16) for i in (1, 3, 5)]
    mixed = [round(a[i] + (b[i] - a[i]) * amount) for i in range(3)]
    return "#" + "".join(f"{c:02x}" for c in mixed)


def normalize_name(name: str | None) -> str:
    if not name:
        return ""
    text = name.lower().replace("á", "a").replace("é", "e").replace("í", "i")
    text = text.replace("ó", "o").replace("ú", "u").replace("ñ", "n")
    return re.sub(r"\s+", " ", text).strip()


def known_for(name: str | None) -> dict | None:
    key = normalize_name(name)
    if not key:
        return None
    if key in KNOWN_BUILDINGS:
        return KNOWN_BUILDINGS[key]
    for known_key, value in KNOWN_BUILDINGS.items():
        if key.startswith(known_key) or known_key in key:
            return value
    return None


def way_line(element) -> LineString | None:
    geometry = element.get("geometry") or []
    if len(geometry) < 2:
        return None
    return LineString([local_xy(node["lon"], node["lat"]) for node in geometry])


def way_polygon(element) -> Polygon | None:
    geometry = element.get("geometry") or []
    if len(geometry) < 3:
        return None
    points = [local_xy(node["lon"], node["lat"]) for node in geometry]
    if points[0] != points[-1]:
        points.append(points[0])
    try:
        polygon = Polygon(points)
    except ValueError:
        return None
    if not polygon.is_valid:
        polygon = polygon.buffer(0)
    return polygon if not polygon.is_empty else None


def wall_color(tags: dict, style: str, seed: str) -> str:
    explicit = OSM_COLORS.get((tags.get("building:colour") or "").strip().lower())
    if explicit:
        return explicit
    palette = STYLE_WALLS[style]
    return palette[int(hash01(seed + "wall") * len(palette))]


def trim_color(wall: str) -> str:
    return blend(wall, "#f6f0e2", 0.32) if _luminance(wall) < 0.62 else blend(wall, "#8a7c66", 0.18)


def _luminance(hex_color: str) -> float:
    r = int(hex_color[1:3], 16) / 255
    g = int(hex_color[3:5], 16) / 255
    b = int(hex_color[5:7], 16) / 255
    return 0.2126 * r + 0.7152 * g + 0.0722 * b


def resolve_style(tags: dict, name: str | None, height: float, area: float) -> str:
    known = known_for(name)
    if known:
        return known["style"]
    material = (tags.get("building:material") or "").lower()
    material_style = {
        "glass": "glass", "metal": "modern", "stone": "stone",
        "brick": "brick", "concrete": "concrete", "wood": "stucco",
        "plaster": "stucco", "marble": "marble",
    }.get(material)
    if material_style:
        return material_style
    building_class = tags.get("building")
    if building_class in ("church", "chapel", "cathedral") or tags.get("amenity") == "place_of_worship":
        return "cantera"
    if height >= 60:
        return "glass"
    if height >= 26:
        return "modern"
    if name and ("palacio" in normalize_name(name) or "museo" in normalize_name(name)):
        return "cantera"
    return "stucco"


def resolve_height(tags: dict, name: str | None, area: float, seed: str) -> float:
    known = known_for(name)
    if known:
        return float(known["height"])

    explicit = parse_number(tags.get("height"))
    if explicit:
        return round(min(max(explicit, 4.0), 130.0), 2)

    levels = parse_number(tags.get("building:levels"))
    if levels:
        return round(min(max(levels * 3.15 + 0.9, 4.0), 130.0), 2)

    roll = hash01(seed + "height")
    building_class = tags.get("building")
    if building_class in ("commercial", "office", "hotel") and area > 650:
        height = 18.0 + roll * 22.0
    elif area > 2600:
        height = 12.0 + roll * 10.0
    elif area > 1200:
        height = 10.0 + roll * 9.0
    elif area > 500:
        height = 8.0 + roll * 7.0
    elif area > 150:
        height = 6.5 + roll * 5.5
    else:
        height = 5.0 + roll * 4.0
    return round(min(height, 45.0), 2)


def resolve_roof(tags: dict, known: dict | None, style: str, height: float, area: float, seed: str) -> dict:
    if known and known.get("roof"):
        return {
            "type": known["roof"],
            "height": float(known.get("roof_height", 0.0)),
            "color": known.get("roof_color", ROOF_SPECIAL[0]),
        }

    shape = (tags.get("roof:shape") or "").strip().lower()
    roof_height = parse_number(tags.get("roof:height"))
    roof_levels = parse_number(tags.get("roof:levels"))
    if roof_height is None and roof_levels:
        roof_height = roof_levels * 3.1

    if shape in ("gabled", "gable", "hipped", "half-hipped", "pyramidal", "pyramid", "skillion", "lean_to"):
        roof_height = roof_height or min(6.5, max(2.4, math.sqrt(max(area, 10.0)) * 0.16))
        color = OSM_COLORS.get((tags.get("roof:colour") or "").lower()) or ROOF_TILE[int(hash01(seed + "roof") * len(ROOF_TILE))]
        return {"type": shape, "height": round(roof_height, 2), "color": color}

    if shape in ("dome", "round", "circular"):
        return {
            "type": "dome",
            "height": round(roof_height or max(3.0, math.sqrt(max(area, 10.0)) * 0.18), 2),
            "color": OSM_COLORS.get((tags.get("roof:colour") or "").lower()) or "#b0713f",
        }

    if shape == "mansard":
        return {
            "type": "mansard",
            "height": round(roof_height or max(4.0, min(9.0, height * 0.28)), 2),
            "color": OSM_COLORS.get((tags.get("roof:colour") or "").lower()) or ROOF_SPECIAL[0],
        }

    # Flat roofs dominate the Centro Histórico.  Keep a small share of pitched
    # tile roofs on low, pre-modern volumes so the skyline is not a grey sea.
    explicit_color = OSM_COLORS.get((tags.get("roof:colour") or "").lower())
    if style in ("stucco", "brick") and height <= 13 and area < 900:
        pitch = hash01(seed + "pitch")
        if pitch > 0.82:
            return {
                "type": "gabled",
                "height": round(min(5.0, max(2.2, math.sqrt(area) * 0.13)), 2),
                "color": explicit_color or ROOF_TILE[int(hash01(seed + "rtile") * len(ROOF_TILE))],
            }
    return {
        "type": "flat",
        "height": 0.0,
        "color": explicit_color or ROOF_FLAT[int(hash01(seed + "roof") * len(ROOF_FLAT))],
    }


def make_domes(polygon: Polygon, tags: dict, known: dict | None, name: str | None) -> list[dict]:
    is_church = (
        tags.get("building") in ("church", "chapel", "cathedral")
        or tags.get("amenity") == "place_of_worship"
        or (known and known.get("landmark") == "church")
    )
    if not is_church:
        return []
    area = polygon.area
    if area < 160:
        return []
    centroid = polygon.centroid
    radius = min(7.6, max(3.4, math.sqrt(area) * 0.17))
    return [
        {
            "x": clean_number(centroid.x),
            "z": clean_number(centroid.y),
            "radius": round(radius, 2),
            "rise": round(radius * 1.08, 2),
            "tone": "#b0713f",
            "lantern": True,
        }
    ]


def make_roof_units(buildings, rng):  # kept for data compatibility, unused by the renderer
    return []


def make_trees(green_polygons, buildings, roads, road_union, parking, water, base_box):
    rng = random.Random(44117)
    if not green_polygons:
        return []
    green_union = unary_union(green_polygons).intersection(base_box)
    if green_union.is_empty:
        return []
    green_parts = (
        [green_union]
        if green_union.geom_type == "Polygon"
        else list(getattr(green_union, "geoms", []))
    )

    occupied = buildings.buffer(1.2).union(road_union).union(parking).union(water)

    trees: list[dict] = []

    def add_tree(point: Point, park: bool) -> None:
        species_roll = rng.random()
        if park and species_roll > 0.9:
            species, radius, height = "jacaranda", rng.uniform(4.2, 6.0), rng.uniform(9.0, 14.0)
            tone = rng.choice(["#7d6f9c", "#8a7caa", "#6f6392"])
        elif species_roll > 0.96:
            species, radius, height = "cypress", rng.uniform(1.4, 2.2), rng.uniform(9.0, 14.0)
            tone = rng.choice(["#3f5740", "#4a6146"])
        else:
            species = "broadleaf"
            radius = rng.uniform(3.6, 6.2) if park else rng.uniform(2.5, 4.0)
            height = rng.uniform(9.0, 17.0) if park else rng.uniform(6.0, 10.5)
            tone = rng.choice(["#4f6240", "#60724a", "#718054", "#3f5b45", "#899264"])
        trees.append(
            {
                "x": clean_number(point.x),
                "z": clean_number(point.y),
                "height": round(height, 1),
                "radius": round(radius, 1),
                "rotation": round(rng.uniform(0, math.tau), 2),
                "tone": tone,
                "species": species,
            }
        )

    for part in green_parts:
        if part.geom_type != "Polygon" or part.area < 30:
            continue
        min_x, min_y, max_x, max_y = part.bounds
        target = min(300, max(2, int(part.area / 72)))
        minimum_spacing = 4.2
        placed = 0
        for _ in range(target * 30):
            if placed >= target:
                break
            point = Point(rng.uniform(min_x, max_x), rng.uniform(min_y, max_y))
            if not part.contains(point) or occupied.contains(point):
                continue
            if any(
                (point.x - tree["x"]) ** 2 + (point.y - tree["z"]) ** 2
                < minimum_spacing**2
                for tree in trees
            ):
                continue
            add_tree(point, park=part.area > 2000)
            placed += 1

    tree_points = [(tree["x"], tree["z"]) for tree in trees]
    for road in roads:
        if road["class"] not in ("primary", "secondary", "tertiary"):
            continue
        if len(trees) >= 280:
            break
        line = LineString(road["points"])
        offset = road["width"] / 2 + 4.0
        for side in (-1, 1):
            try:
                verge = line.offset_curve(side * offset)
            except Exception:
                continue
            if verge.geom_type != "LineString":
                continue
            for distance in range(10, int(verge.length), 15):
                if len(trees) >= 280:
                    break
                point = verge.interpolate(distance)
                if abs(point.x) > 194 or abs(point.y) > 194:
                    continue
                if occupied.contains(point):
                    continue
                if any(
                    (point.x - x) ** 2 + (point.y - z) ** 2 < 5.4**2
                    for x, z in tree_points
                ):
                    continue
                tree_points.append((point.x, point.y))
                add_tree(point, park=False)
    return trees


def make_cars(parking_polygons, buildings, rng):
    if not parking_polygons:
        return []
    cars: list[dict] = []
    colors = ["#e7e3d8", "#d8d4c8", "#9da3a4", "#6f7a7d", "#4c5b60",
              "#a34a3f", "#b08a52", "#4d6580", "#c9c3b4"]
    taxi_colors = ["#d98a9b", "#e0a0ae"]
    for polygon in parking_polygons:
        if polygon.area < 60:
            continue
        rectangle = polygon.minimum_rotated_rectangle
        corners = list(rectangle.exterior.coords)
        edges = [
            (corners[i], corners[i + 1])
            for i in range(min(4, len(corners) - 1))
        ]
        longest = max(edges, key=lambda edge: math.dist(edge[0], edge[1]))
        angle = math.atan2(
            longest[1][1] - longest[0][1],
            longest[1][0] - longest[0][0],
        )
        target = min(8, max(1, int(polygon.area / 180)))
        placed = 0
        min_x, min_y, max_x, max_y = polygon.bounds
        for _ in range(target * 32):
            if placed >= target or len(cars) >= 20:
                break
            point = Point(rng.uniform(min_x, max_x), rng.uniform(min_y, max_y))
            if not polygon.contains(point) or point.distance(polygon.boundary) < 2.4:
                continue
            if buildings.contains(point):
                continue
            if any(
                (point.x - car["x"]) ** 2 + (point.y - car["z"]) ** 2 < 4.6**2
                for car in cars
            ):
                continue
            cars.append(
                {
                    "x": clean_number(point.x),
                    "z": clean_number(point.y),
                    "angle": round(angle + math.pi / 2 + rng.uniform(-0.06, 0.06), 3),
                    "tone": rng.choice(taxi_colors) if rng.random() < 0.18 else rng.choice(colors),
                }
            )
            placed += 1
    return cars


def add_road_cars(roads, buildings, cars, rng):
    colors = ["#e7e3d8", "#d8d4c8", "#9da3a4", "#6f7a7d", "#4c5b60",
              "#a34a3f", "#b08a52", "#4d6580", "#c9c3b4"]
    taxi_colors = ["#d98a9b", "#e0a0ae"]
    candidates = [
        road
        for road in roads
        if road["class"] in ("primary", "secondary", "tertiary")
        and len(road["points"]) > 1
    ]
    for road in candidates:
        line = LineString(road["points"])
        if line.length < 18:
            continue
        for index, distance in enumerate(range(9, int(line.length) - 6, 26)):
            if len(cars) >= 18:
                return cars
            point = line.interpolate(distance)
            ahead = line.interpolate(min(line.length, distance + 2))
            behind = line.interpolate(max(0, distance - 2))
            dx = ahead.x - behind.x
            dz = ahead.y - behind.y
            length = math.hypot(dx, dz)
            if length < 0.1:
                continue
            normal_x = -dz / length
            normal_z = dx / length
            side = 1 if index % 2 == 0 else -1
            offset = road["width"] * 0.22 * side
            x = point.x + normal_x * offset
            z = point.y + normal_z * offset
            if abs(x) > 194 or abs(z) > 194:
                continue
            if buildings.buffer(1.5).contains(Point(x, z)):
                continue
            if any((x - car["x"]) ** 2 + (z - car["z"]) ** 2 < 5.2**2 for car in cars):
                continue
            cars.append(
                {
                    "x": clean_number(x),
                    "z": clean_number(z),
                    "angle": round(math.atan2(dz, dx), 3),
                    "tone": rng.choice(taxi_colors) if rng.random() < 0.16 else rng.choice(colors),
                }
            )
    return cars


def main() -> None:
    tree = ET.parse(DATA / "osm-context.osm")
    root = tree.getroot()

    nodes = {}
    node_tags = {}
    for element in root:
        if element.tag == "node":
            nodes[element.attrib["id"]] = local_xy(
                float(element.attrib["lon"]),
                float(element.attrib["lat"]),
            )
            tags = {tag.attrib["k"]: tag.attrib["v"] for tag in element.findall("tag")}
            if tags:
                node_tags[element.attrib["id"]] = tags

    ways = {}
    for element in root:
        if element.tag != "way":
            continue
        way_id = element.attrib["id"]
        tags = {tag.attrib["k"]: tag.attrib["v"] for tag in element.findall("tag")}
        points = [
            nodes[node.attrib["ref"]]
            for node in element.findall("nd")
            if node.attrib["ref"] in nodes
        ]
        ways[way_id] = {"points": points, "tags": tags}

    relations = []
    for element in root:
        if element.tag != "relation":
            continue
        tags = {tag.attrib["k"]: tag.attrib["v"] for tag in element.findall("tag")}
        members = [
            (
                member.attrib["type"],
                member.attrib["ref"],
                member.attrib.get("role", ""),
            )
            for member in element.findall("member")
        ]
        relations.append({"tags": tags, "members": members})

    clip = box(-EDGE, -EDGE, EDGE, EDGE)
    rng = random.Random(1856)

    def ring_points(points):
        if len(points) < 3:
            return None
        if points[0] != points[-1]:
            points = points + [points[0]]
        polygon = Polygon(points)
        if not polygon.is_valid:
            polygon = polygon.buffer(0)
        return polygon if not polygon.is_empty else None

    def relation_geometry(relation):
        outer_polygons = []
        inner_polygons = []
        for member_type, member_ref, role in relation["members"]:
            if member_type != "way":
                continue
            points = ways.get(member_ref, {}).get("points") or []
            polygon = ring_points(points)
            if polygon is None:
                continue
            if role == "inner":
                inner_polygons.append(polygon)
            elif role in ("outer", ""):
                outer_polygons.append(polygon)
        if not outer_polygons:
            return None
        geometry = unary_union(outer_polygons)
        if inner_polygons:
            geometry = geometry.difference(unary_union(inner_polygons))
        return geometry if not geometry.is_empty else None

    relation_member_ways = set()
    for relation in relations:
        if relation["tags"].get("type") != "multipolygon":
            continue
        if "building" not in relation["tags"]:
            continue
        for member_type, member_ref, _ in relation["members"]:
            if member_type == "way":
                relation_member_ways.add(member_ref)

    features = []
    for way_id, way in ways.items():
        tags = way["tags"]
        if "building" not in tags or "building:part" in tags:
            continue
        if way_id in relation_member_ways:
            continue
        polygon = ring_points(way["points"])
        if polygon is None:
            continue
        features.append((tags, polygon, way_id))

    for relation in relations:
        tags = relation["tags"]
        if tags.get("type") != "multipolygon" or "building" not in tags:
            continue
        if "building:part" in tags:
            continue
        geometry = relation_geometry(relation)
        if geometry is None:
            continue
        seed = f"rel-{hash01(json.dumps(tags, sort_keys=True)):.8f}"
        if geometry.geom_type == "MultiPolygon":
            for part in geometry.geoms:
                features.append((tags, part, seed))
        else:
            features.append((tags, geometry, seed))

    buildings = []
    building_shapes = []
    for tags, geometry, seed in features:
        if not geometry.is_valid:
            geometry = geometry.buffer(0)
        geometry = geometry.intersection(clip)
        if geometry.is_empty:
            continue
        simplified = geometry.simplify(0.22, preserve_topology=True)
        parts = polygon_parts(simplified, 4.0)
        if not parts:
            continue
        total_area = sum(
            Polygon(part["outer"], part["holes"]).area for part in parts
        )
        if total_area < 7:
            continue

        name = tags.get("name")
        known = known_for(name)
        height = resolve_height(tags, name, total_area, seed)
        style = resolve_style(tags, name, height, total_area)
        wall = known.get("wall") if known and known.get("wall") else wall_color(tags, style, seed)
        trim = known.get("trim") if known and known.get("trim") else trim_color(wall)
        roof = resolve_roof(tags, known, style, height, total_area, seed)

        landmark = known.get("landmark") if known else None
        if tags.get("building") in ("church", "chapel") or tags.get("amenity") == "place_of_worship":
            landmark = landmark or "church"

        floors = int(known["floors"]) if known else None
        if floors is None:
            levels = parse_number(tags.get("building:levels"))
            if levels:
                floors = max(1, round(levels))
            else:
                floors = max(1, round(height / 3.3))
        floors = min(floors, 60)

        domes = make_domes(geometry, tags, known, name)
        buildings.append(
            {
                "id": seed,
                "name": name,
                "class": tags.get("building"),
                "style": style,
                "height": round(height, 2),
                "floors": floors,
                "wall": wall,
                "trim": trim,
                "roof": roof,
                "landmark": landmark,
                "domes": domes,
                "polygons": parts,
            }
        )
        for part in parts:
            building_shapes.append(Polygon(part["outer"], part["holes"]))

    if not building_shapes:
        raise RuntimeError("No building footprints were found")

    building_union = unary_union(building_shapes)

    roads = []
    road_shapes = []
    for way in ways.values():
        tags = way["tags"]
        highway = tags.get("highway")
        if not highway:
            continue
        if tags.get("area") == "yes":
            continue
        points = way["points"]
        if len(points) < 2:
            continue
        piece = LineString(points).intersection(clip)
        is_path = highway in PATH_CLASSES
        for coords in line_parts(piece):
            roads.append(
                {
                    "class": highway,
                    "name": tags.get("name"),
                    "width": ROAD_WIDTHS.get(highway, 5.5),
                    "points": coords,
                    "marking": highway in ("primary", "secondary", "tertiary"),
                    "sidewalk": not is_path and highway != "service",
                }
            )
            road_shapes.append(
                LineString(coords).buffer(
                    ROAD_WIDTHS.get(highway, 5.5) / 2 + (0.7 if is_path else 1.5)
                )
            )

    road_union = unary_union(road_shapes) if road_shapes else Polygon()

    surfaces = {
        "green": [], "garden": [], "plaza": [], "parking": [],
        "water": [], "commercial": [], "retail": [],
    }
    surface_shapes = {key: [] for key in surfaces}

    def surface_category(tags):
        if tags.get("amenity") == "parking":
            return "parking"
        if tags.get("natural") == "water" or tags.get("amenity") == "fountain":
            return "water"
        if tags.get("highway") == "pedestrian" or tags.get("place") == "square":
            return "plaza"
        if tags.get("leisure") == "garden":
            return "garden"
        if tags.get("leisure") == "park" or tags.get("landuse") == "grass":
            return "green"
        if tags.get("landuse") == "commercial":
            return "commercial"
        if tags.get("landuse") == "retail":
            return "retail"
        return None

    def add_surface(tags, geometry):
        category = surface_category(tags)
        if category is None:
            return
        geometry = geometry.intersection(clip)
        if geometry.is_empty or geometry.area < 5:
            return
        geometry = geometry.simplify(0.25, preserve_topology=True)
        parts = polygon_parts(geometry, 5.0)
        if not parts:
            return
        if category == "water":
            for part in parts:
                part["name"] = tags.get("name")
        surfaces[category].extend(parts)
        for part in parts:
            surface_shapes[category].append(Polygon(part["outer"], part["holes"]))

    for way in ways.values():
        tags = way["tags"]
        if "building" in tags and "building:part" not in tags:
            continue
        if surface_category(tags) is None:
            continue
        polygon = ring_points(way["points"])
        if polygon is not None:
            add_surface(tags, polygon)

    for relation in relations:
        tags = relation["tags"]
        if tags.get("type") != "multipolygon" or surface_category(tags) is None:
            continue
        if "building" in tags and "building:part" not in tags:
            continue
        geometry = relation_geometry(relation)
        if geometry is not None:
            add_surface(tags, geometry)

    parking_union = (
        unary_union(surface_shapes["parking"]) if surface_shapes["parking"] else Polygon()
    )
    water_union = (
        unary_union(surface_shapes["water"]) if surface_shapes["water"] else Polygon()
    )
    green_shapes = surface_shapes["green"] + surface_shapes["garden"]
    trees = make_trees(
        green_shapes, building_union, roads, road_union,
        parking_union, water_union, clip,
    )
    cars = make_cars(surface_shapes["parking"], building_union, rng)
    cars = add_road_cars(roads, building_union, cars, rng)

    # Point props: traffic signals, crossings, street lamps, flagpoles.  Crossings
    # borrow the direction of the nearest carriageway so zebra stripes line up.
    major_roads = [
        (LineString(road["points"]), road["width"])
        for road in roads
        if road["class"] not in PATH_CLASSES and len(road["points"]) > 1
    ]
    crossings = []
    signals = []
    lamps = []
    for node_id, tags in node_tags.items():
        point = nodes[node_id]
        if abs(point[0]) > EDGE or abs(point[1]) > EDGE:
            continue
        if tags.get("highway") == "street_lamp":
            lamps.append([clean_number(point[0]), clean_number(point[1])])
            continue
        if tags.get("highway") not in ("crossing", "traffic_signals"):
            continue
        best = None
        for line, width in major_roads:
            distance = line.distance(Point(point))
            if distance > 24:
                continue
            if best is None or distance < best[0]:
                best = (distance, line, width)
        if tags.get("highway") == "traffic_signals":
            signals.append([clean_number(point[0]), clean_number(point[1])])
        if best is None:
            continue
        distance, line, width = best
        projected = line.interpolate(line.project(Point(point)))
        ahead = line.interpolate(min(line.length, line.project(Point(point)) + 2))
        behind = line.interpolate(max(0, line.project(Point(point)) - 2))
        dx = ahead.x - behind.x
        dz = ahead.y - behind.y
        length = math.hypot(dx, dz)
        if length < 0.1:
            continue
        if any(
            (projected.x - item["x"]) ** 2 + (projected.y - item["z"]) ** 2 < 7.0**2
            for item in crossings
        ):
            continue
        crossing = {
            "x": clean_number(projected.x),
            "z": round(projected.y, 2),
            "angle": round(math.atan2(dz, dx), 3),
            "width": round(min(width, 18.0), 1),
            "kind": tags.get("crossing") or "zebra",
        }
        crossings.append(crossing)

    # Add lamps along the avenues where OSM has no explicit nodes.
    lamp_positions = [(x, z) for x, z in lamps]
    for road in roads:
        if road["class"] not in ("primary", "secondary", "tertiary"):
            continue
        line = LineString(road["points"])
        if line.length < 24:
            continue
        for index, distance in enumerate(range(14, int(line.length) - 8, 30)):
            if len(lamp_positions) >= 90:
                break
            point = line.interpolate(distance)
            ahead = line.interpolate(min(line.length, distance + 2))
            dx = ahead.x - point.x
            dz = ahead.y - point.y
            length = math.hypot(dx, dz)
            if length < 0.1:
                continue
            normal_x = -dz / length
            normal_z = dx / length
            side = 1 if index % 2 == 0 else -1
            offset = road["width"] / 2 + 1.3
            x = point.x + normal_x * offset * side
            z = point.y + normal_z * offset * side
            if abs(x) > 196 or abs(z) > 196:
                continue
            if building_union.buffer(0.8).contains(Point(x, z)):
                continue
            if any((x - lx) ** 2 + (z - lz) ** 2 < 9.0 for lx, lz in lamp_positions):
                continue
            lamp_positions.append((x, z))
            lamps.append([clean_number(x), clean_number(z)])

    flags = []
    for node_id, tags in node_tags.items():
        if tags.get("man_made") == "flagpole":
            point = nodes[node_id]
            if abs(point[0]) <= EDGE and abs(point[1]) <= EDGE:
                flags.append([clean_number(point[0]), clean_number(point[1])])

    label_building = next(
        (building for building in buildings if building.get("landmark") == "bellas-artes"),
        None,
    )
    label = None
    if label_building is not None:
        polygon = Polygon(
            label_building["polygons"][0]["outer"],
            label_building["polygons"][0]["holes"],
        )
        centroid = polygon.centroid
        label = {
            "name": "Palacio de Bellas Artes",
            "detail": "Art Nouveau · 1934",
            "x": round(centroid.x, 2),
            "z": round(centroid.y, 2),
            "height": label_building["height"],
        }

    output = {
        "meta": {
            "name": "Bellas Artes",
            "fullName": "Palacio de Bellas Artes",
            "city": "Ciudad de México",
            "country": "México",
            "latitude": LAT0,
            "longitude": LON0,
            "radius": BASE_HALF,
            "sourceDate": "2026-11-22",
            "label": label,
            "counts": {
                "buildings": len(buildings),
                "trees": len(trees),
                "cars": len(cars),
                "lamps": len(lamps),
                "crossings": len(crossings),
            },
        },
        "buildings": buildings,
        "roads": roads,
        "surfaces": surfaces,
        "trees": trees,
        "cars": cars,
        "props": {
            "lamps": lamps,
            "crossings": crossings,
            "signals": signals,
            "flags": flags,
        },
    }

    out_path = ROOT / "src" / "city-data.json"
    out_path.parent.mkdir(parents=True, exist_ok=True)
    with out_path.open("w", encoding="utf-8") as file:
        json.dump(output, file, ensure_ascii=False, separators=(",", ":"))
    print(
        f"buildings={len(buildings)} roads={len(roads)} trees={len(trees)} "
        f"cars={len(cars)} lamps={len(lamps)} crossings={len(crossings)} "
        f"surfaces={sum(len(v) for v in surfaces.values())} "
        f"size={out_path.stat().st_size / 1024:.0f} KB"
    )


if __name__ == "__main__":
    main()
