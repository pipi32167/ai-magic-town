import { AgentState, PlanAction, Zone, Monster, ResourceNode, MapData } from "@/types";
import { AGENT_BEHAVIOR_TABLE, MONSTER_BEHAVIOR_TABLE } from "@/data/behaviorTables";
import { AIState, BehaviorProfile } from "./BehaviorProfile";
import { buildContext, decideNextState } from "./StateMachine";
import { RECIPES } from "./Items";

function getAgentCurrentState(agent: AgentState): AIState {
  if (!agent.currentAction) return "idle";
  const t = agent.currentAction.type;
  if (t === "chat") return "social";
  if (t === "move") return "wander";
  if (t === "wait") return "idle";
  return t as AIState;
}

function getMonsterCurrentState(monster: Monster): AIState {
  return (monster.aiState as AIState) || "wander";
}

function extractGoalKeywords(goal: string): string[] {
  if (!goal) return [];
  const keywords: string[] = [];
  const dict = ["炼金", "魔药", "草药", "决斗", "战斗", "古籍", "配方", "植物", "发光", "秩序", "变形", "学生", "恶作剧", "吓人"];
  for (const w of dict) {
    if (goal.includes(w)) keywords.push(w);
  }
  return keywords;
}

function canCraftAnything(agent: AgentState): boolean {
  return RECIPES.some((recipe) =>
    recipe.materials.every((mat) => {
      const have = agent.inventory.items.find((it) => it.id === mat.itemId);
      return (have?.quantity || 0) >= mat.count;
    })
  );
}

function pickCraftRecipe(agent: AgentState): string | null {
  const valid = RECIPES.filter((recipe) =>
    recipe.materials.every((mat) => {
      const have = agent.inventory.items.find((it) => it.id === mat.itemId);
      return (have?.quantity || 0) >= mat.count;
    })
  );
  if (valid.length === 0) return null;
  // Preference: potion for herb-heavy agents
  const goal = agent.goal;
  if (goal.includes("炼金") || goal.includes("魔药") || goal.includes("草药")) {
    const potion = valid.find((r) => r.id === "potion-small");
    if (potion) return potion.id;
  }
  return valid[0].id;
}

function resolveAgentPlan(profile: BehaviorProfile, agent: AgentState, zones: Zone[], others: AgentState[], monsters: Monster[], resources: ResourceNode[]): PlanAction {
  const currentState = getAgentCurrentState(agent);
  const goalKeywords = extractGoalKeywords(agent.goal);
  const ctx = buildContext(
    { x: agent.x, y: agent.y, hp: agent.stats.hp, maxHp: agent.stats.maxHp, mp: agent.stats.mp, maxMp: agent.stats.maxMp },
    currentState,
    { agents: others, monsters, resources },
    canCraftAnything(agent),
    goalKeywords,
    profile
  );

  const result = decideNextState(profile, ctx, zones, resources, agent);

  // Override craft recipe if needed
  if (result.state === "craft" && result.action.type === "craft") {
    const recipeId = pickCraftRecipe(agent);
    if (recipeId) {
      return { type: "craft", recipeId };
    }
    // fallback to wander if no valid recipe
    return { type: "wander" };
  }

  return result.action;
}

export function generateAgentPlan(
  agent: AgentState,
  zones: Zone[],
  others: AgentState[],
  monsters: Monster[],
  resources: ResourceNode[]
): PlanAction {
  const profileId = agent.behaviorProfileId || "archetype_social";
  const profile = AGENT_BEHAVIOR_TABLE[profileId] || AGENT_BEHAVIOR_TABLE["archetype_social"];
  return resolveAgentPlan(profile, agent, zones, others, monsters, resources);
}

export function generateMonsterPlan(
  monster: Monster,
  world: { agents: AgentState[]; monsters: Monster[]; resources: ResourceNode[] },
  mapData: MapData
): PlanAction | null {
  const profile = MONSTER_BEHAVIOR_TABLE[monster.behaviorProfileId] || MONSTER_BEHAVIOR_TABLE["beast_aggressive"];
  const currentState = getMonsterCurrentState(monster);

  const ctx = buildContext(
    { x: monster.x, y: monster.y, hp: monster.hp, maxHp: monster.maxHp },
    currentState,
    { agents: world.agents, monsters: world.monsters, resources: world.resources },
    false,
    undefined,
    profile
  );

  const result = decideNextState(profile, ctx, mapData.zones, world.resources);

  // Update monster aiState for next tick
  (monster as any).aiState = result.state;

  if (result.state === "flee") {
    return { type: "wander" };
  }

  if (result.state === "combat") {
    if (result.action.type === "combat") {
      return result.action;
    }
  }

  if (result.state === "wander") {
    // Territorial monsters: if too far from spawn, force move back
    const spawnDist = Math.hypot(monster.x - (monster.spawnX || 0), monster.y - (monster.spawnY || 0));
    const patrol = (monster.patrolRadius || 999);
    if (spawnDist > patrol && currentState !== "wander") {
      // Move toward spawn area
      return { type: "move", targetZoneId: findNearestZone(mapData.zones, monster.spawnX, monster.spawnY) };
    }
    return result.action.type === "move" ? result.action : { type: "wander" };
  }

  if (result.state === "rest") {
    return { type: "wait", duration: 5 };
  }

  if (result.state === "social" && result.action.type === "chat") {
    // Monsters don't chat; fallback to wander
    return { type: "wander" };
  }

  if (result.state === "idle") {
    return result.action;
  }

  return { type: "wander" };
}

function findNearestZone(zones: Zone[], x: number, y: number): string {
  let best = zones[0];
  let bestDist = Infinity;
  for (const z of zones) {
    const cx = z.x + z.w / 2;
    const cy = z.y + z.h / 2;
    const d = Math.hypot(cx - x, cy - y);
    if (d < bestDist) {
      bestDist = d;
      best = z;
    }
  }
  return best?.id || "central_plaza";
}
