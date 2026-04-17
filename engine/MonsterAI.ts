import { Monster, MapData, WorldState, PlanAction } from "@/types";
import { findPath } from "./Pathfinder";
import { resolveCombat, faintAgent } from "./Combat";

const COMBAT_DISTANCE = 1.5;

export interface MonsterRuntime {
  currentAction: PlanAction | null;
  actionTimer: number;
  targetX: number | null;
  targetY: number | null;
  path: { x: number; y: number }[];
}

const monsterRuntimes: Map<string, MonsterRuntime> = new Map();

export function getMonsterRuntime(monsterId: string): MonsterRuntime {
  if (!monsterRuntimes.has(monsterId)) {
    monsterRuntimes.set(monsterId, {
      currentAction: null,
      actionTimer: 0,
      targetX: null,
      targetY: null,
      path: [],
    });
  }
  return monsterRuntimes.get(monsterId)!;
}

export function clearMonsterRuntime(monsterId: string) {
  monsterRuntimes.delete(monsterId);
}

function stepMonster(monster: Monster, delta: number, mapData: MapData) {
  const rt = getMonsterRuntime(monster.id);
  if (rt.path.length === 0) return;
  const next = rt.path[0];
  const dx = next.x - monster.x;
  const dy = next.y - monster.y;
  const dist = Math.hypot(dx, dy);
  const speed = 1.2;
  const step = speed * delta * 0.5;

  if (dist <= step || dist < 0.05) {
    monster.x = next.x;
    monster.y = next.y;
    rt.path.shift();
    return;
  }

  const nx = monster.x + (dx / dist) * step;
  const ny = monster.y + (dy / dist) * step;
  const ix = Math.round(nx);
  const iy = Math.round(ny);
  if (ix >= 0 && ix < mapData.width && iy >= 0 && iy < mapData.height && mapData.layers.objmap[iy][ix] === 0) {
    monster.x = nx;
    monster.y = ny;
  }
}

export function setMonsterPlan(monster: Monster, plan: PlanAction | null) {
  const rt = getMonsterRuntime(monster.id);
  rt.currentAction = plan;
  rt.path = [];
  rt.targetX = null;
  rt.targetY = null;
  if (!plan) {
    rt.actionTimer = 0;
    return;
  }
  if (plan.type === "combat") {
    rt.actionTimer = 1;
  } else if (plan.type === "wait") {
    rt.actionTimer = plan.duration;
  } else if (plan.type === "wander" || plan.type === "move") {
    rt.actionTimer = 20;
  } else {
    rt.actionTimer = 10;
  }
}

export function executeMonsterAction(
  monster: Monster,
  mapData: MapData,
  world: WorldState,
  delta: number,
  now: number,
  newEvents: string[]
) {
  const rt = getMonsterRuntime(monster.id);
  if (!rt.currentAction) return;

  switch (rt.currentAction.type) {
    case "move": {
      const moveAction = rt.currentAction;
      if (moveAction.type !== "move") break;
      if (rt.path.length === 0 && (rt.targetX === null || rt.targetY === null)) {
        const zone = mapData.zones.find((z) => z.id === moveAction.targetZoneId);
        if (zone) {
          let attempts = 0;
          let tx = 0, ty = 0;
          do {
            tx = Math.floor(zone.x + Math.random() * zone.w);
            ty = Math.floor(zone.y + Math.random() * zone.h);
            attempts++;
          } while (mapData.layers.objmap[ty]?.[tx] === 1 && attempts < 20);
          rt.targetX = tx;
          rt.targetY = ty;
          rt.path = findPath(mapData.layers.objmap, Math.round(monster.x), Math.round(monster.y), tx, ty);
        }
      }
      stepMonster(monster, delta, mapData);
      if (rt.path.length === 0 && rt.targetX !== null && Math.abs(monster.x - rt.targetX) < 0.1 && Math.abs(monster.y - rt.targetY!) < 0.1) {
        setMonsterPlan(monster, null);
      }
      break;
    }
    case "wander": {
      if (rt.path.length === 0 && (rt.targetX === null || rt.targetY === null)) {
        const candidates: { x: number; y: number }[] = [];
        const ix = Math.round(monster.x);
        const iy = Math.round(monster.y);
        const dirs = [{ x: 1, y: 0 }, { x: -1, y: 0 }, { x: 0, y: 1 }, { x: 0, y: -1 }];
        for (const d of dirs) {
          const radius = monster.patrolRadius || 8;
          const nx = ix + d.x * (2 + Math.floor(Math.random() * (radius - 2)));
          const ny = iy + d.y * (2 + Math.floor(Math.random() * (radius - 2)));
          const spawnDist = Math.hypot(nx - monster.spawnX, ny - monster.spawnY);
          if (nx >= 0 && nx < mapData.width && ny >= 0 && ny < mapData.height && mapData.layers.objmap[ny][nx] === 0 && spawnDist <= (monster.patrolRadius || 999)) {
            candidates.push({ x: nx, y: ny });
          }
        }
        if (candidates.length) {
          const dest = candidates[Math.floor(Math.random() * candidates.length)];
          rt.targetX = dest.x;
          rt.targetY = dest.y;
          rt.path = findPath(mapData.layers.objmap, ix, iy, dest.x, dest.y);
        }
      }
      stepMonster(monster, delta, mapData);
      if (rt.path.length === 0 && rt.targetX !== null && Math.abs(monster.x - rt.targetX) < 0.1 && Math.abs(monster.y - rt.targetY!) < 0.1) {
        rt.targetX = null;
        rt.targetY = null;
        if (Math.random() < 0.3) {
          setMonsterPlan(monster, null);
        }
      }
      break;
    }
    case "combat": {
      const action = rt.currentAction;
      if (action.type !== "combat") return;
      const target = world.agents.find((a) => a.id === action.targetMonsterId && !a.isFainted && a.stats.hp > 0);
      if (!target) {
        setMonsterPlan(monster, null);
        break;
      }
      const dist = Math.hypot(monster.x - target.x, monster.y - target.y);
      if (dist > COMBAT_DISTANCE) {
        if (rt.path.length === 0 || rt.targetX !== target.x || rt.targetY !== target.y) {
          rt.targetX = target.x;
          rt.targetY = target.y;
          rt.path = findPath(mapData.layers.objmap, Math.round(monster.x), Math.round(monster.y), target.x, target.y);
        }
        stepMonster(monster, delta, mapData);
      } else {
        rt.path = [];
        rt.targetX = null;
        rt.targetY = null;
        rt.actionTimer -= delta;
        if (rt.actionTimer <= 0) {
          // Monster attacks agent
          const dmg = Math.max(1, monster.atk - Math.floor(target.stats.vit / 3));
          target.stats.hp = Math.max(0, target.stats.hp - dmg);
          newEvents.push(`${monster.name} 攻击 ${target.name} 造成 ${dmg} 伤害`);
          if (target.stats.hp <= 0) {
            const faintLog = faintAgent(target, mapData.width, mapData.height);
            newEvents.push(faintLog);
            setMonsterPlan(monster, null);
          } else {
            rt.actionTimer = 1.5;
          }
        }
      }
      break;
    }
    case "wait": {
      rt.actionTimer -= delta;
      if (rt.actionTimer <= 0) {
        setMonsterPlan(monster, null);
      }
      break;
    }
  }
}
