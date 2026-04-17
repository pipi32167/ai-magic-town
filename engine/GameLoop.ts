import { AgentState, PlanAction, Vec2, WorldState, Zone, MapData, Monster, ResourceNode } from "@/types";
import { findPath } from "./Pathfinder";
import { addMemory } from "./Agent";
import { resolveCombat, defeatMonster, faintAgent, tickCooldowns } from "./Combat";
import { tryGather, tryCraft } from "./LifeSkills";
import { RECIPES } from "./Items";
import { generateMonsterPlan } from "./Planner";
import { executeMonsterAction, setMonsterPlan, getMonsterRuntime } from "./MonsterAI";

const CHAT_DISTANCE = 2.5;
const CHAT_COOLDOWN = 10;
const GATHER_DISTANCE = 1.5;
const COMBAT_DISTANCE = 1.5;

interface ChatCooldownEntry {
  pair: string;
  until: number;
}

let chatCooldowns: ChatCooldownEntry[] = [];

function getPairKey(a: string, b: string) {
  return [a, b].sort().join("-");
}

function canChat(a: AgentState, b: AgentState, now: number): boolean {
  if (a.isChatting || b.isChatting) return false;
  const key = getPairKey(a.id, b.id);
  const entry = chatCooldowns.find((c) => c.pair === key);
  return !entry || now >= entry.until;
}

function setChatCooldown(a: string, b: string, now: number) {
  const key = getPairKey(a, b);
  chatCooldowns = chatCooldowns.filter((c) => c.pair !== key);
  chatCooldowns.push({ pair: key, until: now + CHAT_COOLDOWN });
}

export function initWorld(agents: AgentState[], monsters: Monster[] = [], resources: ResourceNode[] = []): WorldState {
  return {
    agents,
    eventLog: [],
    paused: false,
    speed: 1,
    tickCount: 0,
    lastTickTime: Date.now(),
    monsters,
    resources,
    combatLogs: [],
  };
}

export function tick(world: WorldState, mapData: MapData, now: number): string[] {
  const newEvents: string[] = [];
  if (world.paused) return newEvents;

  world.tickCount++;
  world.lastTickTime = now;
  const delta = 10 * world.speed;

  // Faint recovery & cooldowns
  for (const agent of world.agents) {
    tickCooldowns(agent, delta);
    if (agent.isFainted && now >= (agent.faintRespawnAt || 0)) {
      agent.isFainted = false;
      agent.stats.hp = Math.max(1, Math.floor(agent.stats.maxHp * 0.3));
      agent.stats.mp = Math.max(1, Math.floor(agent.stats.maxMp * 0.3));
      newEvents.push(`${agent.name} 在城镇中心苏醒了`);
    }
    if (agent.isFainted) {
      agent.currentAction = null;
      agent.path = [];
    }
  }

  // Resource respawn
  for (const res of world.resources) {
    if (res.quantity <= 0 && now >= res.respawnAt) {
      res.quantity = 3 + Math.floor(Math.random() * 3);
    }
  }

  // Monster respawn
  for (const mon of world.monsters) {
    if (mon.hp <= 0 && now >= (mon as any).respawnAt) {
      mon.hp = mon.maxHp;
    }
  }

  for (const agent of world.agents) {
    if (agent.isFainted) continue;

    if (agent.isChatting && now >= agent.chatExpiry) {
      agent.isChatting = false;
      agent.chatPartnerId = null;
      agent.chatContent = "";
    }

    if (agent.currentAction) {
      executeAction(agent, agent.currentAction, mapData, world, delta, now, newEvents);
    }

    if (!agent.currentAction || agent.actionTimer <= 0) {
      agent.currentAction = null;
    }
  }

  // Monster AI loop
  for (const monster of world.monsters) {
    if (monster.hp <= 0) {
      setMonsterPlan(monster, null);
      continue;
    }
    const rt = getMonsterRuntime(monster.id);
    if (!rt.currentAction) {
      const plan = generateMonsterPlan(monster, world, mapData);
      if (plan) {
        setMonsterPlan(monster, plan);
      }
    }
    if (rt.currentAction) {
      executeMonsterAction(monster, mapData, world, delta, now, newEvents);
    }
    // Replan every few seconds if no active plan
    if (!rt.currentAction && world.tickCount % 3 === 0) {
      const plan = generateMonsterPlan(monster, world, mapData);
      if (plan) setMonsterPlan(monster, plan);
    }
  }

  return newEvents;
}

function executeAction(
  agent: AgentState,
  action: PlanAction,
  mapData: MapData,
  world: WorldState,
  delta: number,
  now: number,
  newEvents: string[]
) {
  switch (action.type) {
    case "move": {
      if (agent.path.length === 0 && (agent.targetX === null || agent.targetY === null)) {
        const zone = mapData.zones.find((z) => z.id === action.targetZoneId);
        if (zone) {
          let attempts = 0;
          let tx = 0;
          let ty = 0;
          do {
            tx = Math.floor(zone.x + Math.random() * zone.w);
            ty = Math.floor(zone.y + Math.random() * zone.h);
            attempts++;
          } while (mapData.layers.objmap[ty][tx] === 1 && attempts < 20);
          agent.targetX = tx;
          agent.targetY = ty;
          agent.path = findPath(mapData.layers.objmap, Math.round(agent.x), Math.round(agent.y), tx, ty);
        }
      }
      stepAgent(agent, delta, mapData, world.agents);
      if (agent.path.length === 0 && agent.targetX !== null && Math.abs(agent.x - agent.targetX) < 0.1 && Math.abs(agent.y - agent.targetY!) < 0.1) {
        agent.currentAction = null;
        agent.targetX = null;
        agent.targetY = null;
      }
      break;
    }
    case "chat": {
      const target = world.agents.find((a) => a.id === action.targetAgentId);
      if (!target) {
        agent.currentAction = null;
        break;
      }
      const dist = Math.hypot(agent.x - target.x, agent.y - target.y);
      if (dist > CHAT_DISTANCE) {
        if (agent.path.length === 0 || agent.targetX !== Math.round(target.x) || agent.targetY !== Math.round(target.y)) {
          agent.targetX = Math.round(target.x);
          agent.targetY = Math.round(target.y);
          agent.path = findPath(mapData.layers.objmap, Math.round(agent.x), Math.round(agent.y), agent.targetX, agent.targetY);
        }
        stepAgent(agent, delta, mapData, world.agents);
      } else {
        agent.path = [];
        agent.targetX = null;
        agent.targetY = null;
        if (canChat(agent, target, now)) {
          agent.actionTimer = Math.max(agent.actionTimer - delta, 0);
          if (agent.actionTimer <= 0) {
            agent.currentAction = null;
          }
        } else {
          agent.currentAction = null;
        }
      }
      break;
    }
    case "wait": {
      agent.actionTimer -= delta;
      if (agent.actionTimer <= 0) {
        agent.currentAction = null;
      }
      break;
    }
    case "wander": {
      if (agent.path.length === 0 && (agent.targetX === null || agent.targetY === null)) {
        const candidates: Vec2[] = [];
        const ix = Math.round(agent.x);
        const iy = Math.round(agent.y);
        const dirs = [{ x: 1, y: 0 }, { x: -1, y: 0 }, { x: 0, y: 1 }, { x: 0, y: -1 }];
        for (const d of dirs) {
          const nx = ix + d.x * (2 + Math.floor(Math.random() * 4));
          const ny = iy + d.y * (2 + Math.floor(Math.random() * 4));
          if (nx >= 0 && nx < mapData.width && ny >= 0 && ny < mapData.height && mapData.layers.objmap[ny][nx] === 0) {
            candidates.push({ x: nx, y: ny });
          }
        }
        if (candidates.length) {
          const dest = candidates[Math.floor(Math.random() * candidates.length)];
          agent.targetX = dest.x;
          agent.targetY = dest.y;
          agent.path = findPath(mapData.layers.objmap, ix, iy, dest.x, dest.y);
        }
      }
      stepAgent(agent, delta, mapData, world.agents);
      if (agent.path.length === 0 && agent.targetX !== null && Math.abs(agent.x - agent.targetX) < 0.1 && Math.abs(agent.y - agent.targetY!) < 0.1) {
        agent.targetX = null;
        agent.targetY = null;
        if (Math.random() < 0.3) {
          agent.currentAction = null;
        }
      }
      break;
    }
    case "gather": {
      const node = world.resources.find((r) => r.id === action.targetResourceId && r.quantity > 0);
      if (!node) {
        agent.currentAction = null;
        break;
      }
      const dist = Math.hypot(agent.x - node.x, agent.y - node.y);
      if (dist > GATHER_DISTANCE) {
        if (agent.path.length === 0 || agent.targetX !== node.x || agent.targetY !== node.y) {
          agent.targetX = node.x;
          agent.targetY = node.y;
          agent.path = findPath(mapData.layers.objmap, Math.round(agent.x), Math.round(agent.y), node.x, node.y);
        }
        stepAgent(agent, delta, mapData, world.agents);
      } else {
        agent.path = [];
        agent.targetX = null;
        agent.targetY = null;
        agent.actionTimer -= delta;
        if (agent.actionTimer <= 0) {
          const result = tryGather(agent, node);
          if (result.success) {
            node.quantity -= 1;
            if (node.quantity <= 0) {
              node.respawnAt = now + 60000;
            }
          }
          newEvents.push(result.log);
          agent.currentAction = null;
        }
      }
      break;
    }
    case "combat": {
      const monster = world.monsters.find((m) => m.id === action.targetMonsterId && m.hp > 0);
      if (!monster) {
        agent.currentAction = null;
        break;
      }
      const dist = Math.hypot(agent.x - monster.x, agent.y - monster.y);
      if (dist > COMBAT_DISTANCE) {
        if (agent.path.length === 0 || agent.targetX !== monster.x || agent.targetY !== monster.y) {
          agent.targetX = monster.x;
          agent.targetY = monster.y;
          agent.path = findPath(mapData.layers.objmap, Math.round(agent.x), Math.round(agent.y), monster.x, monster.y);
        }
        stepAgent(agent, delta, mapData, world.agents);
      } else {
        agent.path = [];
        agent.targetX = null;
        agent.targetY = null;
        // Attack every second
        agent.actionTimer -= delta;
        if (agent.actionTimer <= 0) {
          const result = resolveCombat(agent, monster);
          newEvents.push(result.log);
          world.combatLogs.push(result.log);
          if (monster.hp <= 0) {
            const defeat = defeatMonster(agent, monster);
            newEvents.push(defeat.log);
            (monster as any).respawnAt = now + 90000;
            agent.currentAction = null;
          } else {
            // Monster counter-attack
            const counterDmg = Math.max(1, monster.atk - Math.floor(agent.stats.vit / 3));
            agent.stats.hp = Math.max(0, agent.stats.hp - counterDmg);
            newEvents.push(`${monster.name} 反击造成 ${counterDmg} 伤害 → ${agent.name}`);
            if (agent.stats.hp <= 0) {
              const faintLog = faintAgent(agent, mapData.width, mapData.height);
              newEvents.push(faintLog);
              agent.currentAction = null;
            } else {
              agent.actionTimer = 1;
            }
          }
        }
      }
      break;
    }
    case "craft": {
      const recipe = RECIPES.find((r) => r.id === action.recipeId);
      if (!recipe) {
        agent.currentAction = null;
        break;
      }
      agent.actionTimer -= delta;
      if (agent.actionTimer <= 0) {
        const result = tryCraft(agent, action.recipeId);
        newEvents.push(result.log);
        agent.currentAction = null;
      }
      break;
    }
    case "rest": {
      agent.stats.hp = Math.min(agent.stats.maxHp, agent.stats.hp + agent.stats.maxHp * 0.05 * delta);
      agent.stats.mp = Math.min(agent.stats.maxMp, agent.stats.mp + agent.stats.maxMp * 0.05 * delta);
      agent.actionTimer -= delta;
      if (agent.actionTimer <= 0) {
        agent.currentAction = null;
      }
      break;
    }
  }
}

function stepAgent(agent: AgentState, delta: number, mapData: MapData, allAgents: AgentState[]) {
  if (agent.path.length === 0) return;
  const next = agent.path[0];
  const dx = next.x - agent.x;
  const dy = next.y - agent.y;
  const dist = Math.hypot(dx, dy);
  const scale = 32 / mapData.tileSize;
  const step = agent.speed * delta * 0.5 * scale;

  if (dist <= step || dist < 0.05) {
    agent.x = next.x;
    agent.y = next.y;
    agent.path.shift();
    return;
  }

  const nx = agent.x + (dx / dist) * step;
  const ny = agent.y + (dy / dist) * step;

  let rx = 0;
  let ry = 0;
  const repel = 0.05 * scale;
  for (const other of allAgents) {
    if (other.id === agent.id) continue;
    const odx = nx - other.x;
    const ody = ny - other.y;
    const odist = Math.hypot(odx, ody);
    if (odist < 0.6 && odist > 0.01) {
      rx -= (odx / odist) * repel;
      ry -= (ody / odist) * repel;
    }
  }

  const finalX = nx + rx;
  const finalY = ny + ry;

  const ix = Math.round(finalX);
  const iy = Math.round(finalY);
  if (ix >= 0 && ix < mapData.width && iy >= 0 && iy < mapData.height && mapData.layers.objmap[iy][ix] === 0) {
    agent.x = finalX;
    agent.y = finalY;
  }
}

export function triggerAgentChat(
  a: AgentState,
  b: AgentState,
  content: string,
  now: number
): string {
  a.isChatting = true;
  b.isChatting = true;
  a.chatPartnerId = b.id;
  b.chatPartnerId = a.id;
  a.chatContent = content;
  b.chatContent = content;
  a.chatExpiry = now + 6;
  b.chatExpiry = now + 6;
  setChatCooldown(a.id, b.id, now);

  addMemory(a, {
    id: `${a.id}-${now}`,
    timestamp: now,
    type: "conversation",
    content: `你对${b.name}说：${content}`,
    importance: 5,
  });
  addMemory(b, {
    id: `${b.id}-${now}`,
    timestamp: now,
    type: "conversation",
    content: `${a.name}对你说：${content}`,
    importance: 5,
  });

  return `${a.name} 对 ${b.name} 说：「${content}」`;
}

export function setAgentPlan(agent: AgentState, plan: PlanAction, now: number) {
  agent.currentAction = plan;
  agent.lastPlanTime = now;
  agent.path = [];
  agent.targetX = null;
  agent.targetY = null;
  if (plan.type === "chat") {
    agent.chatPartnerId = plan.targetAgentId;
    agent.actionTimer = 15;
  } else if (plan.type === "gather") {
    agent.actionTimer = 3;
  } else if (plan.type === "combat") {
    agent.actionTimer = 1;
  } else if (plan.type === "craft") {
    agent.actionTimer = 5;
  } else if (plan.type === "rest") {
    agent.actionTimer = 10;
  } else if (plan.type === "wait") {
    agent.actionTimer = plan.duration;
  } else {
    agent.chatPartnerId = null;
    agent.actionTimer = 60;
  }
}
