import { PlanAction, AgentState, Monster, ResourceNode, Zone } from "@/types";
import { AIState, BehaviorProfile, StateMachineContext, ScoredCandidate } from "./BehaviorProfile";

function getTraitWeight(profile: BehaviorProfile, state: AIState): number {
  switch (state) {
    case "combat": return profile.traits.combat;
    case "gather": return profile.traits.gather;
    case "social": return profile.traits.social;
    case "craft": return profile.traits.craft;
    case "wander":
    case "idle":
      return profile.traits.explore;
    case "rest": return profile.traits.rest;
    case "flee": return profile.traits.flee;
    default:
      return 0;
  }
}

function urgencyModifier(
  profile: BehaviorProfile,
  ctx: StateMachineContext,
  state: AIState
): number {
  let bonus = 0;
  if (state === "rest") {
    if (ctx.hpPercent <= profile.thresholds.hpPercentToRest) bonus += 2.0;
    if (ctx.mpPercent <= profile.thresholds.mpPercentToRest) bonus += 1.2;
  }
  if (state === "flee" && ctx.hpPercent <= profile.thresholds.hpPercentToFlee) {
    bonus += 2.5;
  }
  if (state === "combat" && ctx.nearbyMonsters.length > 0) {
    const closest = ctx.nearbyMonsters[0];
    if (closest.distance <= 3) bonus += 0.6;
  }
  if (state === "gather" && ctx.nearbyResources.length > 0) {
    const top = ctx.nearbyResources[0];
    const pref = profile.targetPreferences?.resourceType?.[top.type] ?? 0.5;
    bonus += pref * 0.5;
  }
  if (state === "social" && ctx.nearbyAgents.length > 0) {
    bonus += 0.3;
  }
  return bonus;
}

function inertiaBonus(profile: BehaviorProfile, current: AIState, candidate: AIState): number {
  if (current === candidate) {
    return profile.stateInertia[current] ?? 0;
  }
  return 0;
}

function goalKeywordMatch(profile: BehaviorProfile, ctx: StateMachineContext, state: AIState): number {
  const tags = profile.tags || [];
  if (tags.length === 0 || !ctx.goalKeywords || ctx.goalKeywords.length === 0) return 0;
  let match = 0;
  for (const kw of ctx.goalKeywords) {
    for (const tag of tags) {
      if (kw.includes(tag) || tag.includes(kw)) {
        match += 0.3;
      }
    }
  }
  if (state === "gather" && (tags.includes("炼金") || tags.includes("草药") || tags.includes("魔药"))) match += 0.2;
  if (state === "craft" && (tags.includes("炼金") || tags.includes("魔药"))) match += 0.25;
  if (state === "combat" && (tags.includes("决斗") || tags.includes("挑战"))) match += 0.25;
  if (state === "social" && (tags.includes("秩序") || tags.includes("恶作剧"))) match += 0.15;
  return match;
}

function allowedState(profile: BehaviorProfile, from: AIState, to: AIState): boolean {
  if (!profile.allowedTransitions) return true;
  const allowed = profile.allowedTransitions[from];
  if (!allowed) return true;
  return allowed.includes(to);
}

function pickBestResource(
  ctx: StateMachineContext,
  resources: ResourceNode[]
): ResourceNode | null {
  if (ctx.nearbyResources.length === 0) return null;
  const scored = ctx.nearbyResources.map((nr) => {
    const res = resources.find((r) => r.id === nr.id);
    return { nr, res, score: 1 / (nr.distance + 0.1) };
  }).filter((x) => x.res && x.res.quantity > 0);
  scored.sort((a, b) => b.score - a.score);
  return scored[0]?.res || null;
}

function pickBestMonster(
  ctx: StateMachineContext,
  profile: BehaviorProfile
): { id: string; distance: number } | null {
  if (ctx.nearbyMonsters.length === 0) return null;
  const sorted = [...ctx.nearbyMonsters].sort((a, b) => {
    let sa = 1 / (a.distance + 0.1);
    let sb = 1 / (b.distance + 0.1);
    if (profile.targetPreferences?.monsterWeak === true) {
      sa += (1 - a.hpPercent) * 0.5;
      sb += (1 - b.hpPercent) * 0.5;
    } else if (profile.targetPreferences?.monsterWeak === false) {
      sa += a.hpPercent * 0.3;
      sb += b.hpPercent * 0.3;
    }
    return sb - sa;
  });
  return sorted[0] || null;
}

function pickBestAgent(ctx: StateMachineContext): { id: string } | null {
  if (ctx.nearbyAgents.length === 0) return null;
  const sorted = [...ctx.nearbyAgents].sort((a, b) => a.distance - b.distance);
  return sorted[0] || null;
}

function buildCandidates(
  profile: BehaviorProfile,
  ctx: StateMachineContext,
  zones: Zone[],
  resources: ResourceNode[],
  agent?: AgentState
): ScoredCandidate[] {
  const candidates: ScoredCandidate[] = [];

  // 1. rest
  if (allowedState(profile, ctx.currentState, "rest")) {
    candidates.push({
      state: "rest",
      action: { type: "rest" },
      score: 0,
    });
  }

  // 2. flee
  if (allowedState(profile, ctx.currentState, "flee")) {
    candidates.push({
      state: "flee",
      action: { type: "wander" }, // fallback, real flee handled by executor
      score: 0,
    });
  }

  // 3. combat
  if (allowedState(profile, ctx.currentState, "combat")) {
    const target = pickBestMonster(ctx, profile);
    if (target) {
      candidates.push({
        state: "combat",
        action: { type: "combat", targetMonsterId: target.id },
        score: 0,
      });
    }
  }

  // 4. gather
  if (allowedState(profile, ctx.currentState, "gather")) {
    const res = pickBestResource(ctx, resources);
    if (res) {
      candidates.push({
        state: "gather",
        action: { type: "gather", targetResourceId: res.id },
        score: 0,
      });
    }
  }

  // 5. social (chat)
  if (allowedState(profile, ctx.currentState, "social")) {
    const target = pickBestAgent(ctx);
    if (target) {
      candidates.push({
        state: "social",
        action: { type: "chat", targetAgentId: target.id },
        score: 0,
      });
    }
  }

  // 6. craft
  if (allowedState(profile, ctx.currentState, "craft") && agent && ctx.canCraft) {
    candidates.push({
      state: "craft",
      action: { type: "craft", recipeId: "potion_hp" }, // default, Planner can override
      score: 0,
    });
  }

  // 7. wander / idle
  if (allowedState(profile, ctx.currentState, "wander")) {
    if (zones.length > 0) {
      const zone = zones[Math.floor(Math.random() * zones.length)];
      candidates.push({
        state: "wander",
        action: { type: "move", targetZoneId: zone.id },
        score: 0,
      });
    }
    candidates.push({
      state: "idle",
      action: { type: "wait", duration: 3 + Math.floor(Math.random() * 5) },
      score: 0,
    });
  }

  return candidates;
}

export function evaluateCandidates(
  profile: BehaviorProfile,
  ctx: StateMachineContext,
  candidates: ScoredCandidate[]
): ScoredCandidate[] {
  return candidates.map((c) => {
    let score =
      getTraitWeight(profile, c.state) * 1.0 +
      urgencyModifier(profile, ctx, c.state) * 1.5 +
      inertiaBonus(profile, ctx.currentState, c.state) * 0.5 +
      goalKeywordMatch(profile, ctx, c.state) * 1.0 +
      (Math.random() * 0.1);
    return { ...c, score };
  });
}

export function decideNextState(
  profile: BehaviorProfile,
  ctx: StateMachineContext,
  zones: Zone[],
  resources: ResourceNode[],
  agent?: AgentState
): ScoredCandidate {
  const candidates = buildCandidates(profile, ctx, zones, resources, agent);
  const scored = evaluateCandidates(profile, ctx, candidates);
  scored.sort((a, b) => b.score - a.score);
  return scored[0] || { state: "idle", action: { type: "wait", duration: 3 }, score: 0 };
}

export function buildContext(
  self: { x: number; y: number; hp: number; maxHp: number; mp?: number; maxMp?: number },
  currentState: AIState,
  world: {
    agents?: { id: string; x: number; y: number; hp?: number }[];
    monsters?: { id: string; x: number; y: number; hp: number; maxHp: number }[];
    resources?: ResourceNode[];
  },
  canCraft: boolean,
  goalKeywords?: string[],
  profile?: { thresholds: { socialRadius: number; combatRadius: number; gatherRadius: number } }
): StateMachineContext {
  const th = profile?.thresholds || { socialRadius: 6, combatRadius: 6, gatherRadius: 6 };
  const hpPercent = self.maxHp > 0 ? self.hp / self.maxHp : 1;
  const mpPercent = self.maxMp && self.maxMp > 0 ? (self.mp || 0) / self.maxMp : 1;

  const nearbyMonsters = (world.monsters || [])
    .filter((m) => m.hp > 0)
    .map((m) => ({
      id: m.id,
      hpPercent: m.maxHp > 0 ? m.hp / m.maxHp : 1,
      distance: Math.hypot(m.x - self.x, m.y - self.y),
    }))
    .filter((m) => m.distance <= th.combatRadius)
    .sort((a, b) => a.distance - b.distance);

  const nearbyResources = (world.resources || [])
    .filter((r) => r.quantity > 0)
    .map((r) => ({
      id: r.id,
      type: r.type,
      distance: Math.hypot(r.x - self.x, r.y - self.y),
    }))
    .filter((r) => r.distance <= th.gatherRadius)
    .sort((a, b) => a.distance - b.distance);

  const nearbyAgents = (world.agents || [])
    .filter((a) => a.id !== (self as any).id && (a.hp || 1) > 0)
    .map((a) => ({
      id: a.id,
      distance: Math.hypot(a.x - self.x, a.y - self.y),
    }))
    .filter((a) => a.distance <= th.socialRadius)
    .sort((a, b) => a.distance - b.distance);

  return {
    hpPercent,
    mpPercent,
    nearbyMonsters,
    nearbyResources,
    nearbyAgents,
    canCraft,
    currentState,
    goalKeywords,
  };
}
