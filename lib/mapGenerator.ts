import { MapData, Zone } from "@/types";

const MAP_W = 160;
const MAP_H = 160;
const TILE_SIZE = 16;
const MAGE_FIRSTGID = 10001;
const MAGE_COLS = 16;

const GRASS_TILES = [202, 203, 204, 205];
const GRASS_VAR = [302, 303, 304, 305, 402, 403, 404, 405];
const WATER_TILES = [512, 513, 514, 515, 612, 613, 614, 615];
const PATH_TILES = [
  8201, 8202, 8203, 8204, 8205, 8301, 8302, 8303, 8304, 8305, 8401, 8402, 8403,
  8404, 8405,
];
const PATH_EDGE_TILES = [8501, 8502, 8503, 8504, 8505];
const TREE_TILES = [
  101, 102, 103, 104, 105, 106, 107, 108, 109, 110, 201, 202, 203, 204, 205, 206,
  207, 208,
];
const FLOWER_TILES = [2936, 2937, 2940, 2941, 3036, 3037, 3040, 3041];
const ROCK_TILES = [2740, 2741, 2840, 2841];

function mage(row: number, col: number) {
  return MAGE_FIRSTGID + row * MAGE_COLS + col;
}

const DECOR_ITEMS = {
  barrel: [mage(85, 0), mage(85, 1)],
  crate: [mage(86, 0), mage(86, 1), mage(86, 2)],
  sign: [mage(87, 0), mage(87, 1), mage(87, 2), mage(87, 3)],
  well: [mage(88, 0)],
  bucket: [mage(89, 0), mage(89, 1)],
  lamp: [mage(90, 0), mage(90, 1)],
  plant: [mage(91, 0), mage(91, 1), mage(91, 2)],
};

type BuildingTemplate = [number, number, { dx: number; dy: number; tid: number }[]];

const BUILDING_TEMPLATES: BuildingTemplate[] = [
  [
    4,
    3,
    [
      { dx: 0, dy: 0, tid: mage(75, 0) },
      { dx: 1, dy: 0, tid: mage(75, 1) },
      { dx: 2, dy: 0, tid: mage(75, 2) },
      { dx: 3, dy: 0, tid: mage(75, 3) },
      { dx: 0, dy: 1, tid: mage(76, 0) },
      { dx: 1, dy: 1, tid: mage(76, 1) },
      { dx: 2, dy: 1, tid: mage(76, 2) },
      { dx: 3, dy: 1, tid: mage(76, 3) },
      { dx: 0, dy: 2, tid: mage(77, 0) },
      { dx: 1, dy: 2, tid: mage(77, 1) },
      { dx: 2, dy: 2, tid: mage(77, 2) },
      { dx: 3, dy: 2, tid: mage(77, 3) },
    ],
  ],
  [
    4,
    3,
    [
      { dx: 0, dy: 0, tid: mage(75, 4) },
      { dx: 1, dy: 0, tid: mage(75, 5) },
      { dx: 2, dy: 0, tid: mage(75, 6) },
      { dx: 3, dy: 0, tid: mage(75, 7) },
      { dx: 0, dy: 1, tid: mage(76, 4) },
      { dx: 1, dy: 1, tid: mage(76, 5) },
      { dx: 2, dy: 1, tid: mage(76, 6) },
      { dx: 3, dy: 1, tid: mage(76, 7) },
      { dx: 0, dy: 2, tid: mage(77, 4) },
      { dx: 1, dy: 2, tid: mage(77, 5) },
      { dx: 2, dy: 2, tid: mage(77, 6) },
      { dx: 3, dy: 2, tid: mage(77, 7) },
    ],
  ],
  [
    5,
    3,
    [
      { dx: 0, dy: 0, tid: mage(78, 0) },
      { dx: 1, dy: 0, tid: mage(78, 1) },
      { dx: 2, dy: 0, tid: mage(78, 2) },
      { dx: 3, dy: 0, tid: mage(78, 3) },
      { dx: 4, dy: 0, tid: mage(78, 4) },
      { dx: 0, dy: 1, tid: mage(79, 0) },
      { dx: 1, dy: 1, tid: mage(79, 1) },
      { dx: 2, dy: 1, tid: mage(79, 2) },
      { dx: 3, dy: 1, tid: mage(79, 3) },
      { dx: 4, dy: 1, tid: mage(79, 4) },
      { dx: 0, dy: 2, tid: mage(80, 0) },
      { dx: 1, dy: 2, tid: mage(80, 1) },
      { dx: 2, dy: 2, tid: mage(80, 2) },
      { dx: 3, dy: 2, tid: mage(80, 3) },
      { dx: 4, dy: 2, tid: mage(80, 4) },
    ],
  ],
  [
    3,
    2,
    [
      { dx: 0, dy: 0, tid: mage(81, 0) },
      { dx: 1, dy: 0, tid: mage(81, 1) },
      { dx: 2, dy: 0, tid: mage(81, 2) },
      { dx: 0, dy: 1, tid: mage(82, 0) },
      { dx: 1, dy: 1, tid: mage(82, 1) },
      { dx: 2, dy: 1, tid: mage(82, 2) },
    ],
  ],
  [
    4,
    2,
    [
      { dx: 0, dy: 0, tid: mage(83, 0) },
      { dx: 1, dy: 0, tid: mage(83, 1) },
      { dx: 2, dy: 0, tid: mage(83, 2) },
      { dx: 3, dy: 0, tid: mage(83, 3) },
      { dx: 0, dy: 1, tid: mage(84, 0) },
      { dx: 1, dy: 1, tid: mage(84, 1) },
      { dx: 2, dy: 1, tid: mage(84, 2) },
      { dx: 3, dy: 1, tid: mage(84, 3) },
    ],
  ],
];

function randInt(min: number, max: number) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function choice<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

function initGrid(defaultVal = 0): number[][] {
  return Array.from({ length: MAP_H }, () => Array(MAP_W).fill(defaultVal));
}

function inBounds(x: number, y: number) {
  return x >= 0 && x < MAP_W && y >= 0 && y < MAP_H;
}

function* neighbors(x: number, y: number) {
  const dirs = [
    [-1, 0],
    [1, 0],
    [0, -1],
    [0, 1],
  ] as const;
  for (const [dx, dy] of dirs) {
    const nx = x + dx;
    const ny = y + dy;
    if (inBounds(nx, ny)) yield [nx, ny] as const;
  }
}

export function generateMapData(): MapData {
  const bgtiles = initGrid();
  const baseGrass = choice(GRASS_TILES);
  for (let y = 0; y < MAP_H; y++) {
    for (let x = 0; x < MAP_W; x++) {
      bgtiles[y][x] = baseGrass;
    }
  }

  const objmap = initGrid(0);
  const deco = initGrid(0);

  // Borders
  for (let x = 0; x < MAP_W; x++) {
    objmap[0][x] = 1;
    objmap[MAP_H - 1][x] = 1;
  }
  for (let y = 0; y < MAP_H; y++) {
    objmap[y][0] = 1;
    objmap[y][MAP_W - 1] = 1;
  }

  // Lakes
  const numLakes = 6;
  for (let i = 0; i < numLakes; i++) {
    const cx = randInt(10, MAP_W - 10);
    const cy = randInt(10, MAP_H - 10);
    const radius = randInt(4, 10);
    for (let y = Math.max(0, cy - radius - 2); y < Math.min(MAP_H, cy + radius + 2); y++) {
      for (let x = Math.max(0, cx - radius - 2); x < Math.min(MAP_W, cx + radius + 2); x++) {
        const dist = Math.hypot(x - cx, y - cy);
        if (dist < radius) {
          bgtiles[y][x] = choice(WATER_TILES);
          objmap[y][x] = 1;
        }
      }
    }
  }

  const roadY = Math.floor(MAP_H / 2);
  const roadX = Math.floor(MAP_W / 2);

  // Main cross roads
  for (let x = 1; x < MAP_W - 1; x++) {
    if (!WATER_TILES.includes(bgtiles[roadY][x])) {
      bgtiles[roadY][x] = choice(PATH_TILES);
    }
  }
  for (let y = 1; y < MAP_H - 1; y++) {
    if (!WATER_TILES.includes(bgtiles[y][roadX])) {
      bgtiles[y][roadX] = choice(PATH_TILES);
    }
  }

  // Ring road around town center
  const ringR = 14;
  const cx = Math.floor(MAP_W / 2);
  const cy = Math.floor(MAP_H / 2);
  for (let angle = 0; angle < 360; angle += 5) {
    const rx = Math.round(cx + ringR * Math.cos((angle * Math.PI) / 180));
    const ry = Math.round(cy + ringR * Math.sin((angle * Math.PI) / 180));
    if (inBounds(rx, ry) && !WATER_TILES.includes(bgtiles[ry][rx])) {
      bgtiles[ry][rx] = choice(PATH_TILES);
    }
  }

  // Branch roads from ring to edges
  const branches: [number, number, "down" | "up" | "left" | "right"][] = [
    [randInt(20, 45), randInt(10, 35), "down"],
    [randInt(115, 140), randInt(15, 35), "left"],
    [randInt(20, 45), randInt(125, 150), "right"],
    [randInt(115, 140), randInt(125, 150), "up"],
    // extra diagonal-ish branches
    [randInt(55, 75), randInt(10, 30), "down"],
    [randInt(85, 105), randInt(130, 150), "up"],
  ];
  for (const [bx, by, direction] of branches) {
    if (direction === "down" || direction === "up") {
      const startY = direction === "down" ? by : roadY;
      const endY = direction === "down" ? roadY : by;
      for (let y = startY; y <= endY; y++) {
        if (inBounds(bx, y) && !WATER_TILES.includes(bgtiles[y][bx])) {
          bgtiles[y][bx] = choice(PATH_TILES);
        }
      }
    } else {
      const startX = direction === "left" ? bx : roadX;
      const endX = direction === "left" ? roadX : bx;
      for (let x = startX; x <= endX; x++) {
        if (inBounds(x, by) && !WATER_TILES.includes(bgtiles[by][x])) {
          bgtiles[by][x] = choice(PATH_TILES);
        }
      }
    }
  }

  // Path edges
  for (let y = 1; y < MAP_H - 1; y++) {
    for (let x = 1; x < MAP_W - 1; x++) {
      if (PATH_TILES.includes(bgtiles[y][x])) continue;
      let neighborsPath = 0;
      for (const [nx, ny] of neighbors(x, y)) {
        if (PATH_TILES.includes(bgtiles[ny][nx])) neighborsPath++;
      }
      if (neighborsPath > 0 && !WATER_TILES.includes(bgtiles[y][x]) && Math.random() < 0.3) {
        bgtiles[y][x] = choice(PATH_EDGE_TILES);
      }
    }
  }

  // Buildings (town center area only)
  const buildingRects: { x: number; y: number; w: number; h: number }[] = [];
  const zones: Zone[] = [];
  const numBuildings = 80;
  let attempts = 0;
  while (buildingRects.length < numBuildings && attempts < 1200) {
    attempts++;
    const template = choice(BUILDING_TEMPLATES);
    const [tw, th, ttiles] = template;
    const x = randInt(2, MAP_W - tw - 2);
    const y = randInt(2, MAP_H - th - 2);

    const distToCenter = Math.hypot(x + tw / 2 - cx, y + th / 2 - cy);
    if (distToCenter < 10 || distToCenter > 52) continue;

    let valid = true;
    outer: for (let dy = -1; dy <= th; dy++) {
      for (let dx = -1; dx <= tw; dx++) {
        const nx = x + dx;
        const ny = y + dy;
        if (!inBounds(nx, ny) || objmap[ny][nx] === 1) {
          valid = false;
          break outer;
        }
      }
    }
    if (!valid) continue;

    for (const t of ttiles) {
      deco[y + t.dy][x + t.dx] = t.tid;
      objmap[y + t.dy][x + t.dx] = 1;
    }
    buildingRects.push({ x, y, w: tw, h: th });

    if (tw >= 4 && Math.random() < 0.4) {
      const zoneNames = ["民居", "商铺", "工坊", "酒馆", "杂货铺", "铁匠铺", "药草店"];
      const zoneId = `building_${zones.length}`;
      zones.push({
        id: zoneId,
        name: choice(zoneNames),
        x,
        y,
        w: tw,
        h: th,
        color: randInt(0x333333, 0xffffff),
      });
    }

    let decorAttempts = 0;
    let placedDecor = 0;
    while (placedDecor < 3 && decorAttempts < 20) {
      decorAttempts++;
      const dx = randInt(-1, tw);
      const dy = randInt(-1, th);
      if (dx >= 0 && dx < tw && dy >= 0 && dy < th) continue;
      const nx = x + dx;
      const ny = y + dy;
      if (
        inBounds(nx, ny) &&
        objmap[ny][nx] === 0 &&
        !WATER_TILES.includes(bgtiles[ny][nx]) &&
        deco[ny][nx] === 0
      ) {
        const itemTypes = Object.keys(DECOR_ITEMS) as (keyof typeof DECOR_ITEMS)[];
        const itemType = choice(itemTypes);
        const items = DECOR_ITEMS[itemType];
        deco[ny][nx] = choice(items);
        if (["barrel", "crate", "well"].includes(itemType)) {
          objmap[ny][nx] = 1;
        }
        placedDecor++;
      }
    }
  }

  // District / wilderness zones
  zones.push(
    { id: "north_lake", name: "北湖", x: 5, y: 5, w: 45, h: 30, color: 0x4682b4 },
    { id: "east_market", name: "东市", x: 95, y: 20, w: 55, h: 50, color: 0xd2691e },
    { id: "west_residential", name: "西区住宅", x: 5, y: 55, w: 55, h: 45, color: 0x228b22 },
    { id: "central_plaza", name: "中央广场", x: 60, y: 60, w: 40, h: 40, color: 0x8b4513 },
    { id: "south_farm", name: "南郊农场", x: 30, y: 110, w: 100, h: 40, color: 0xcd853f },
    { id: "ne_gathering", name: "迷雾林地 (采集区)", x: 105, y: 5, w: 50, h: 50, color: 0x6b8e23 },
    { id: "sw_monster", name: "暗影荒原 (怪物区)", x: 5, y: 105, w: 50, h: 50, color: 0x8b0000 }
  );

  // Forest clusters
  const numForests = 18;
  for (let i = 0; i < numForests; i++) {
    const fx = randInt(5, MAP_W - 6);
    const fy = randInt(5, MAP_H - 6);
    const fradius = randInt(2, 5);
    for (let y = Math.max(1, fy - fradius); y < Math.min(MAP_H - 1, fy + fradius + 1); y++) {
      for (let x = Math.max(1, fx - fradius); x < Math.min(MAP_W - 1, fx + fradius + 1); x++) {
        if (objmap[y][x] === 0 && !WATER_TILES.includes(bgtiles[y][x]) && Math.random() < 0.7) {
          deco[y][x] = choice(TREE_TILES);
          objmap[y][x] = 1;
        }
      }
    }
  }

  // Flowers / rocks
  for (let i = 0; i < 700; i++) {
    const x = randInt(2, MAP_W - 3);
    const y = randInt(2, MAP_H - 3);
    if (objmap[y][x] === 0 && !WATER_TILES.includes(bgtiles[y][x]) && deco[y][x] === 0) {
      const r = Math.random();
      if (r < 0.6) {
        deco[y][x] = choice(FLOWER_TILES);
      } else if (r < 0.8) {
        deco[y][x] = choice(ROCK_TILES);
        objmap[y][x] = 1;
      }
    }
  }

  // Ensure connectivity
  const visited = new Set<string>();
  let bestComp = new Set<string>();
  for (let y = 0; y < MAP_H; y++) {
    for (let x = 0; x < MAP_W; x++) {
      if (objmap[y][x] === 0 && !visited.has(`${x},${y}`)) {
        const q: [number, number][] = [[x, y]];
        const comp = new Set<string>();
        visited.add(`${x},${y}`);
        comp.add(`${x},${y}`);
        let head = 0;
        while (head < q.length) {
          const [cx2, cy2] = q[head++];
          for (const [nx, ny] of neighbors(cx2, cy2)) {
            if (objmap[ny][nx] === 0 && !visited.has(`${nx},${ny}`)) {
              visited.add(`${nx},${ny}`);
              comp.add(`${nx},${ny}`);
              q.push([nx, ny]);
            }
          }
        }
        if (comp.size > bestComp.size) {
          bestComp = comp;
        }
      }
    }
  }

  for (let y = 0; y < MAP_H; y++) {
    for (let x = 0; x < MAP_W; x++) {
      if (objmap[y][x] === 0 && !bestComp.has(`${x},${y}`)) {
        objmap[y][x] = 1;
        bgtiles[y][x] = choice(GRASS_TILES);
        if (TREE_TILES.includes(deco[y][x])) {
          deco[y][x] = 0;
        }
      }
    }
  }

  return {
    width: MAP_W,
    height: MAP_H,
    tileSize: TILE_SIZE,
    layers: { bgtiles, objmap, deco },
    zones,
  };
}
