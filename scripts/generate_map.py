#!/usr/bin/env python3
"""Procedurally generate a 120x120 village map with buildings, roads, and nature."""

import json
import random
from collections import deque

random.seed(42)

MAP_W = 120
MAP_H = 120
TILE_SIZE = 16

# Tileset constants
RPG_FIRSTGID = 1
RPG_COLS = 100
MAGE_FIRSTGID = 10001
MAGE_COLS = 16

# RPG tile IDs (already 1-based)
GRASS_TILES = [202, 203, 204, 205]
GRASS_VAR = [302, 303, 304, 305, 402, 403, 404, 405]
WATER_TILES = [512, 513, 514, 515, 612, 613, 614, 615]
PATH_TILES = [8201, 8202, 8203, 8204, 8205, 8301, 8302, 8303, 8304, 8305,
              8401, 8402, 8403, 8404, 8405]
PATH_EDGE_TILES = [8501, 8502, 8503, 8504, 8505]
# Simple tree tops from rpg-tileset rows 1-2
TREE_TILES = [101, 102, 103, 104, 105, 106, 107, 108, 109, 110,
              201, 202, 203, 204, 205, 206, 207, 208]
FLOWER_TILES = [2936, 2937, 2940, 2941, 3036, 3037, 3040, 3041]
ROCK_TILES = [2740, 2741, 2840, 2841]


def mage(row, col):
    """Return magecity tile ID (0-based row/col)."""
    return MAGE_FIRSTGID + row * MAGE_COLS + col


# Building templates using magecity tiles
# Each template is (width, height, list of (dx, dy, tile_id))
BUILDING_TEMPLATES = [
    # Stone house 4x3
    (4, 3, [
        (0, 0, mage(75, 0)), (1, 0, mage(75, 1)), (2, 0, mage(75, 2)), (3, 0, mage(75, 3)),
        (0, 1, mage(76, 0)), (1, 1, mage(76, 1)), (2, 1, mage(76, 2)), (3, 1, mage(76, 3)),
        (0, 2, mage(77, 0)), (1, 2, mage(77, 1)), (2, 2, mage(77, 2)), (3, 2, mage(77, 3)),
    ]),
    # Stone house with door 4x3
    (4, 3, [
        (0, 0, mage(75, 4)), (1, 0, mage(75, 5)), (2, 0, mage(75, 6)), (3, 0, mage(75, 7)),
        (0, 1, mage(76, 4)), (1, 1, mage(76, 5)), (2, 1, mage(76, 6)), (3, 1, mage(76, 7)),
        (0, 2, mage(77, 4)), (1, 2, mage(77, 5)), (2, 2, mage(77, 6)), (3, 2, mage(77, 7)),
    ]),
    # Larger stone building 5x3
    (5, 3, [
        (0, 0, mage(78, 0)), (1, 0, mage(78, 1)), (2, 0, mage(78, 2)), (3, 0, mage(78, 3)), (4, 0, mage(78, 4)),
        (0, 1, mage(79, 0)), (1, 1, mage(79, 1)), (2, 1, mage(79, 2)), (3, 1, mage(79, 3)), (4, 1, mage(79, 4)),
        (0, 2, mage(80, 0)), (1, 2, mage(80, 1)), (2, 2, mage(80, 2)), (3, 2, mage(80, 3)), (4, 2, mage(80, 4)),
    ]),
    # Small hut 3x2
    (3, 2, [
        (0, 0, mage(81, 0)), (1, 0, mage(81, 1)), (2, 0, mage(81, 2)),
        (0, 1, mage(82, 0)), (1, 1, mage(82, 1)), (2, 1, mage(82, 2)),
    ]),
    # Market stall 4x2
    (4, 2, [
        (0, 0, mage(83, 0)), (1, 0, mage(83, 1)), (2, 0, mage(83, 2)), (3, 0, mage(83, 3)),
        (0, 1, mage(84, 0)), (1, 1, mage(84, 1)), (2, 1, mage(84, 2)), (3, 1, mage(84, 3)),
    ]),
]

# Decor items (barrels, crates, signs, well, etc.)
DECOR_ITEMS = {
    "barrel": [mage(85, 0), mage(85, 1)],
    "crate": [mage(86, 0), mage(86, 1), mage(86, 2)],
    "sign": [mage(87, 0), mage(87, 1), mage(87, 2), mage(87, 3)],
    "well": [mage(88, 0)],
    "bucket": [mage(89, 0), mage(89, 1)],
    "lamp": [mage(90, 0), mage(90, 1)],
    "plant": [mage(91, 0), mage(91, 1), mage(91, 2)],
}


def in_bounds(x, y):
    return 0 <= x < MAP_W and 0 <= y < MAP_H


def neighbors(x, y):
    for dx, dy in [(-1, 0), (1, 0), (0, -1), (0, 1)]:
        nx, ny = x + dx, y + dy
        if in_bounds(nx, ny):
            yield nx, ny


def init_grid(default=0):
    return [[default for _ in range(MAP_W)] for _ in range(MAP_H)]


# Generate base terrain
bgtiles = init_grid(random.choice(GRASS_TILES))
objmap = init_grid(0)
deco = init_grid(0)

# Mark borders as blocked
for x in range(MAP_W):
    objmap[0][x] = 1
    objmap[MAP_H - 1][x] = 1
for y in range(MAP_H):
    objmap[y][0] = 1
    objmap[y][MAP_W - 1] = 1

# Place lakes (random circles)
num_lakes = 5
for _ in range(num_lakes):
    cx = random.randint(10, MAP_W - 10)
    cy = random.randint(10, MAP_H - 10)
    radius = random.randint(4, 10)
    for y in range(max(0, cy - radius - 2), min(MAP_H, cy + radius + 2)):
        for x in range(max(0, cx - radius - 2), min(MAP_W, cx + radius + 2)):
            dist = ((x - cx) ** 2 + (y - cy) ** 2) ** 0.5
            if dist < radius:
                bgtiles[y][x] = random.choice(WATER_TILES)
                objmap[y][x] = 1

# Place roads
# Main crossroad
road_y = MAP_H // 2
road_x = MAP_W // 2
for x in range(1, MAP_W - 1):
    if bgtiles[road_y][x] not in WATER_TILES:
        bgtiles[road_y][x] = random.choice(PATH_TILES)
for y in range(1, MAP_H - 1):
    if bgtiles[y][road_x] not in WATER_TILES:
        bgtiles[y][road_x] = random.choice(PATH_TILES)

# Ring road around central plaza
ring_r = 14
cx, cy = MAP_W // 2, MAP_H // 2
for angle in range(0, 360, 5):
    import math
    rx = int(cx + ring_r * math.cos(math.radians(angle)))
    ry = int(cy + ring_r * math.sin(math.radians(angle)))
    if in_bounds(rx, ry) and bgtiles[ry][rx] not in WATER_TILES:
        bgtiles[ry][rx] = random.choice(PATH_TILES)

# Add road edge transitions around roads
for y in range(1, MAP_H - 1):
    for x in range(1, MAP_W - 1):
        if bgtiles[y][x] in PATH_TILES:
            continue
        neighbors_path = sum(1 for nx, ny in neighbors(x, y) if bgtiles[ny][nx] in PATH_TILES)
        if neighbors_path > 0 and bgtiles[y][x] not in WATER_TILES and random.random() < 0.3:
            bgtiles[y][x] = random.choice(PATH_EDGE_TILES)

# Branching roads to districts
branches = [
    (random.randint(15, 35), random.randint(10, 30), "down"),
    (random.randint(85, 105), random.randint(15, 35), "left"),
    (random.randint(15, 35), random.randint(85, 105), "right"),
    (random.randint(85, 105), random.randint(85, 105), "up"),
]
for bx, by, direction in branches:
    if direction in ("down", "up"):
        start_y = by if direction == "down" else road_y
        end_y = road_y if direction == "down" else by
        for y in range(start_y, end_y + 1):
            if in_bounds(bx, y) and bgtiles[y][bx] not in WATER_TILES:
                bgtiles[y][bx] = random.choice(PATH_TILES)
    else:
        start_x = bx if direction == "left" else road_x
        end_x = road_x if direction == "left" else bx
        for x in range(start_x, end_x + 1):
            if in_bounds(x, by) and bgtiles[by][x] not in WATER_TILES:
                bgtiles[by][x] = random.choice(PATH_TILES)

# Place buildings
building_rects = []
zones = []
num_buildings = 45
attempts = 0
while len(building_rects) < num_buildings and attempts < 800:
    attempts += 1
    template = random.choice(BUILDING_TEMPLATES)
    tw, th, ttiles = template
    x = random.randint(2, MAP_W - tw - 2)
    y = random.randint(2, MAP_H - th - 2)

    # Check overlap with water, existing buildings, and keep clear of ring road center
    dist_to_center = ((x + tw/2 - cx) ** 2 + (y + th/2 - cy) ** 2) ** 0.5
    if dist_to_center < 10:
        continue

    valid = True
    for dy in range(-1, th + 1):
        for dx in range(-1, tw + 1):
            nx, ny = x + dx, y + dy
            if not in_bounds(nx, ny) or objmap[ny][nx] == 1:
                valid = False
                break
        if not valid:
            break

    if not valid:
        continue

    # Place building
    for dx, dy, tid in ttiles:
        deco[y + dy][x + dx] = tid
        objmap[y + dy][x + dx] = 1
    building_rects.append((x, y, tw, th))

    # Add building decorations around entrance
    decor_attempts = 0
    placed_decor = 0
    while placed_decor < 3 and decor_attempts < 20:
        decor_attempts += 1
        dx = random.randint(-1, tw)
        dy = random.randint(-1, th)
        # Only place outside building footprint
        if 0 <= dx < tw and 0 <= dy < th:
            continue
        nx, ny = x + dx, y + dy
        if in_bounds(nx, ny) and objmap[ny][nx] == 0 and bgtiles[ny][nx] not in WATER_TILES and deco[ny][nx] == 0:
            item_type = random.choice(list(DECOR_ITEMS.keys()))
            deco[ny][nx] = random.choice(DECOR_ITEMS[item_type])
            if item_type in ("barrel", "crate", "well"):
                objmap[ny][nx] = 1
            placed_decor += 1

    # Create zone for larger buildings
    if tw >= 4 and random.random() < 0.4:
        zone_id = f"building_{len(zones)}"
        zone_name = random.choice(["民居", "商铺", "工坊", "酒馆", "杂货铺", "铁匠铺", "药草店"])
        zones.append({
            "id": zone_id,
            "name": zone_name,
            "x": x,
            "y": y,
            "w": tw,
            "h": th,
            "color": random.randint(0x333333, 0xFFFFFF),
        })

# Add larger district zones
zones.extend([
    {"id": "north_lake", "name": "北湖", "x": 5, "y": 5, "w": 35, "h": 25, "color": 0x4682B4},
    {"id": "east_market", "name": "东市", "x": 75, "y": 15, "w": 40, "h": 40, "color": 0xD2691E},
    {"id": "west_residential", "name": "西区住宅", "x": 5, "y": 45, "w": 40, "h": 35, "color": 0x228B22},
    {"id": "central_plaza", "name": "中央广场", "x": 45, "y": 45, "w": 30, "h": 30, "color": 0x8B4513},
    {"id": "south_farm", "name": "南郊农场", "x": 20, "y": 80, "w": 80, "h": 35, "color": 0xCD853F},
])

# Place forest clusters
num_forests = 12
for _ in range(num_forests):
    cx = random.randint(5, MAP_W - 6)
    cy = random.randint(5, MAP_H - 6)
    radius = random.randint(2, 4)
    for y in range(max(1, cy - radius), min(MAP_H - 1, cy + radius + 1)):
        for x in range(max(1, cx - radius), min(MAP_W - 1, cx + radius + 1)):
            if objmap[y][x] == 0 and bgtiles[y][x] not in WATER_TILES and random.random() < 0.7:
                deco[y][x] = random.choice(TREE_TILES)
                objmap[y][x] = 1

# Place flowers/rocks
for _ in range(400):
    x = random.randint(2, MAP_W - 3)
    y = random.randint(2, MAP_H - 3)
    if objmap[y][x] == 0 and bgtiles[y][x] not in WATER_TILES and deco[y][x] == 0:
        r = random.random()
        if r < 0.6:
            deco[y][x] = random.choice(FLOWER_TILES)
        elif r < 0.8:
            deco[y][x] = random.choice(ROCK_TILES)
            objmap[y][x] = 1

# Ensure connectivity of walkable tiles
visited = set()
best_comp = set()
for y in range(MAP_H):
    for x in range(MAP_W):
        if objmap[y][x] == 0 and (x, y) not in visited:
            q = deque([(x, y)])
            comp = set()
            visited.add((x, y))
            while q:
                cx, cy = q.popleft()
                comp.add((cx, cy))
                for nx, ny in neighbors(cx, cy):
                    if objmap[ny][nx] == 0 and (nx, ny) not in visited:
                        visited.add((nx, ny))
                        q.append((nx, ny))
            if len(comp) > len(best_comp):
                best_comp = comp

# Remove any small isolated walkable pockets
for y in range(MAP_H):
    for x in range(MAP_W):
        if objmap[y][x] == 0 and (x, y) not in best_comp:
            objmap[y][x] = 1
            bgtiles[y][x] = random.choice(GRASS_TILES)
            if deco[y][x] in TREE_TILES:
                deco[y][x] = 0

# Generate map.ts content
map_ts = f'''import {{ MapData }} from "@/types";

export const TILESET_COLS = 100;
export const MAGE_COLS = 16;

export const mapData: MapData = {{
  width: {MAP_W},
  height: {MAP_H},
  tileSize: {TILE_SIZE},
  layers: {{
    bgtiles: {json.dumps(bgtiles, ensure_ascii=False)},
    objmap: {json.dumps(objmap, ensure_ascii=False)},
    deco: {json.dumps(deco, ensure_ascii=False)},
  }},
  zones: {json.dumps(zones, ensure_ascii=False)},
}};
'''

with open('/Users/million/work/million/stanford_ai_town/data/map.ts', 'w') as f:
    f.write(map_ts)

print(f"Generated {MAP_W}x{MAP_H} map with {len(building_rects)} buildings")
print(f"Walkable tiles: {len(best_comp)} / {MAP_W * MAP_H}")
print(f"Zones: {len(zones)}")
