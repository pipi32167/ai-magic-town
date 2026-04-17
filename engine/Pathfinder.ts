import { Vec2 } from "@/types";

export function findPath(
  grid: number[][],
  startX: number,
  startY: number,
  goalX: number,
  goalY: number
): Vec2[] {
  const h = grid.length;
  const w = grid[0].length;

  if (
    startX < 0 ||
    startX >= w ||
    startY < 0 ||
    startY >= h ||
    goalX < 0 ||
    goalX >= w ||
    goalY < 0 ||
    goalY >= h
  ) {
    return [];
  }

  if (grid[goalY][goalX] === 1) {
    // Goal blocked, try neighbors
    const neighbors = [
      { x: goalX + 1, y: goalY },
      { x: goalX - 1, y: goalY },
      { x: goalX, y: goalY + 1 },
      { x: goalX, y: goalY - 1 },
    ].filter((p) => p.x >= 0 && p.x < w && p.y >= 0 && p.y < h && grid[p.y][p.x] === 0);
    if (neighbors.length === 0) return [];
    const alt = neighbors[0];
    goalX = alt.x;
    goalY = alt.y;
  }

  const queue: { x: number; y: number; path: Vec2[] }[] = [
    { x: startX, y: startY, path: [] },
  ];
  const visited = new Set<string>();
  visited.add(`${startX},${startY}`);

  const dirs = [
    { x: 1, y: 0 },
    { x: -1, y: 0 },
    { x: 0, y: 1 },
    { x: 0, y: -1 },
  ];

  while (queue.length) {
    const curr = queue.shift()!;
    if (curr.x === goalX && curr.y === goalY) {
      return curr.path;
    }
    for (const d of dirs) {
      const nx = curr.x + d.x;
      const ny = curr.y + d.y;
      if (nx >= 0 && nx < w && ny >= 0 && ny < h && grid[ny][nx] === 0) {
        const key = `${nx},${ny}`;
        if (!visited.has(key)) {
          visited.add(key);
          queue.push({
            x: nx,
            y: ny,
            path: [...curr.path, { x: nx, y: ny }],
          });
        }
      }
    }
  }

  return [];
}
