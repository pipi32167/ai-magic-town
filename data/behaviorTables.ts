import { BehaviorProfile } from "@/engine/BehaviorProfile";

export const AGENT_BEHAVIOR_TABLE: Record<string, BehaviorProfile> = {
  // Generic archetypes for randomly generated agents
  archetype_warrior: {
    id: "archetype_warrior",
    displayName: "战士型",
    traits: { combat: 0.9, gather: 0.15, social: 0.3, craft: 0.2, explore: 0.5, rest: 0.2, flee: 0.15 },
    stateInertia: { combat: 0.35, wander: 0.1 },
    targetPreferences: { monsterWeak: false },
    thresholds: { hpPercentToRest: 0.2, hpPercentToFlee: 0.1, mpPercentToRest: 0.15, socialRadius: 5, combatRadius: 9, gatherRadius: 4 },
  },
  archetype_scholar: {
    id: "archetype_scholar",
    displayName: "学者型",
    traits: { combat: 0.15, gather: 0.7, social: 0.3, craft: 0.8, explore: 0.4, rest: 0.35, flee: 0.6 },
    stateInertia: { gather: 0.25, craft: 0.3 },
    targetPreferences: { resourceType: { herb: 0.9, crystal: 0.8, ore: 0.4, wood: 0.3 } },
    thresholds: { hpPercentToRest: 0.25, hpPercentToFlee: 0.15, mpPercentToRest: 0.2, socialRadius: 5, combatRadius: 4, gatherRadius: 8 },
  },
  archetype_social: {
    id: "archetype_social",
    displayName: "社交型",
    traits: { combat: 0.2, gather: 0.3, social: 0.9, craft: 0.4, explore: 0.4, rest: 0.3, flee: 0.4 },
    stateInertia: { social: 0.3, wander: 0.1 },
    targetPreferences: {},
    thresholds: { hpPercentToRest: 0.3, hpPercentToFlee: 0.15, mpPercentToRest: 0.2, socialRadius: 9, combatRadius: 4, gatherRadius: 5 },
  },
  archetype_gatherer: {
    id: "archetype_gatherer",
    displayName: "采集型",
    traits: { combat: 0.1, gather: 0.9, social: 0.4, craft: 0.4, explore: 0.5, rest: 0.35, flee: 0.5 },
    stateInertia: { gather: 0.3, wander: 0.1 },
    targetPreferences: { resourceType: { herb: 1.0, wood: 0.8, crystal: 0.5, ore: 0.3 } },
    thresholds: { hpPercentToRest: 0.3, hpPercentToFlee: 0.2, mpPercentToRest: 0.2, socialRadius: 6, combatRadius: 3, gatherRadius: 8 },
  },
  archetype_trickster: {
    id: "archetype_trickster",
    displayName: "捣蛋型",
    traits: { combat: 0.05, gather: 0.1, social: 0.8, craft: 0.1, explore: 0.9, rest: 0.1, flee: 0.35 },
    stateInertia: { wander: 0.25, social: 0.2 },
    targetPreferences: {},
    thresholds: { hpPercentToRest: 0.15, hpPercentToFlee: 0.15, mpPercentToRest: 0.1, socialRadius: 8, combatRadius: 2, gatherRadius: 3 },
  },
  archetype_guardian: {
    id: "archetype_guardian",
    displayName: "守护者型",
    traits: { combat: 0.5, gather: 0.25, social: 0.7, craft: 0.4, explore: 0.3, rest: 0.25, flee: 0.2 },
    stateInertia: { social: 0.25, rest: 0.1 },
    targetPreferences: {},
    thresholds: { hpPercentToRest: 0.3, hpPercentToFlee: 0.1, mpPercentToRest: 0.2, socialRadius: 8, combatRadius: 6, gatherRadius: 5 },
  },
  elena: {
    id: "elena",
    displayName: "艾琳娜",
    traits: { combat: 0.1, gather: 0.9, social: 0.3, craft: 0.85, explore: 0.5, rest: 0.4, flee: 0.6 },
    stateInertia: { gather: 0.3, craft: 0.3, rest: 0.1 },
    targetPreferences: { resourceType: { herb: 1.0, crystal: 0.8, wood: 0.3, ore: 0.2 } },
    thresholds: { hpPercentToRest: 0.25, hpPercentToFlee: 0.15, mpPercentToRest: 0.2, socialRadius: 6, combatRadius: 4, gatherRadius: 8 },
    tags: ["炼金", "学识", "古籍"],
  },
  malcolm: {
    id: "malcolm",
    displayName: "马尔科姆",
    traits: { combat: 0.5, gather: 0.4, social: 0.2, craft: 0.9, explore: 0.4, rest: 0.35, flee: 0.4 },
    stateInertia: { craft: 0.35, combat: 0.2 },
    targetPreferences: { resourceType: { herb: 1.0, crystal: 0.5, ore: 0.4, wood: 0.2 }, monsterWeak: true },
    thresholds: { hpPercentToRest: 0.3, hpPercentToFlee: 0.15, mpPercentToRest: 0.25, socialRadius: 4, combatRadius: 6, gatherRadius: 7 },
    tags: ["魔药", "野心", "完美"],
  },
  lilith: {
    id: "lilith",
    displayName: "莉莉丝",
    traits: { combat: 0.95, gather: 0.1, social: 0.4, craft: 0.2, explore: 0.6, rest: 0.2, flee: 0.1 },
    stateInertia: { combat: 0.4, wander: 0.15 },
    targetPreferences: { monsterWeak: false },
    thresholds: { hpPercentToRest: 0.2, hpPercentToFlee: 0.08, mpPercentToRest: 0.15, socialRadius: 5, combatRadius: 10, gatherRadius: 4 },
    tags: ["决斗", "挑战", "最强"],
  },
  cedric: {
    id: "cedric",
    displayName: "塞德里克",
    traits: { combat: 0.05, gather: 0.9, social: 0.75, craft: 0.5, explore: 0.4, rest: 0.4, flee: 0.5 },
    stateInertia: { gather: 0.3, social: 0.25 },
    targetPreferences: { resourceType: { herb: 1.0, wood: 0.9, ore: 0.3, crystal: 0.4 } },
    thresholds: { hpPercentToRest: 0.35, hpPercentToFlee: 0.2, mpPercentToRest: 0.2, socialRadius: 7, combatRadius: 3, gatherRadius: 8 },
    tags: ["草药", "发光", "植物"],
  },
  mcgonagall: {
    id: "mcgonagall",
    displayName: "麦格教授",
    traits: { combat: 0.4, gather: 0.3, social: 0.8, craft: 0.5, explore: 0.4, rest: 0.3, flee: 0.2 },
    stateInertia: { social: 0.3, rest: 0.1 },
    targetPreferences: { resourceType: { crystal: 0.6, herb: 0.5, ore: 0.3, wood: 0.3 } },
    thresholds: { hpPercentToRest: 0.3, hpPercentToFlee: 0.1, mpPercentToRest: 0.2, socialRadius: 8, combatRadius: 5, gatherRadius: 6 },
    tags: ["秩序", "变形术", "学生"],
  },
  peeves: {
    id: "peeves",
    displayName: "皮皮鬼",
    traits: { combat: 0.0, gather: 0.0, social: 0.85, craft: 0.0, explore: 0.95, rest: 0.1, flee: 0.3 },
    stateInertia: { wander: 0.25, social: 0.2 },
    targetPreferences: {},
    thresholds: { hpPercentToRest: 0.1, hpPercentToFlee: 0.1, mpPercentToRest: 0.1, socialRadius: 8, combatRadius: 2, gatherRadius: 2 },
    tags: ["恶作剧", "吓人", "游荡"],
    allowedTransitions: {
      idle: ["wander", "social"],
      wander: ["wander", "social", "idle"],
      social: ["wander", "idle"],
    },
  },
};

export const MONSTER_BEHAVIOR_TABLE: Record<string, BehaviorProfile> = {
  beast_aggressive: {
    id: "beast_aggressive",
    displayName: " aggressive 野兽",
    traits: { combat: 0.9, gather: 0.0, social: 0.1, craft: 0.0, explore: 0.3, rest: 0.1, flee: 0.1 },
    stateInertia: { combat: 0.35, wander: 0.1 },
    targetPreferences: { preferLowHpAgent: true },
    thresholds: { hpPercentToRest: 0.15, hpPercentToFlee: 0.08, mpPercentToRest: 0.1, socialRadius: 3, combatRadius: 10, gatherRadius: 2 },
  },
  beast_territorial: {
    id: "beast_territorial",
    displayName: " territorial 野兽",
    traits: { combat: 0.6, gather: 0.0, social: 0.1, craft: 0.0, explore: 0.2, rest: 0.2, flee: 0.3 },
    stateInertia: { combat: 0.25, wander: 0.15 },
    targetPreferences: { preferLowHpAgent: false },
    thresholds: { hpPercentToRest: 0.25, hpPercentToFlee: 0.15, mpPercentToRest: 0.1, socialRadius: 3, combatRadius: 7, gatherRadius: 2 },
  },
  beast_passive: {
    id: "beast_passive",
    displayName: " passive 野兽",
    traits: { combat: 0.2, gather: 0.0, social: 0.2, craft: 0.0, explore: 0.4, rest: 0.3, flee: 0.8 },
    stateInertia: { wander: 0.2, flee: 0.25 },
    targetPreferences: {},
    thresholds: { hpPercentToRest: 0.35, hpPercentToFlee: 0.25, mpPercentToRest: 0.1, socialRadius: 4, combatRadius: 4, gatherRadius: 2 },
  },
  beast_social: {
    id: "beast_social",
    displayName: " social 野兽",
    traits: { combat: 0.4, gather: 0.0, social: 0.8, craft: 0.0, explore: 0.3, rest: 0.2, flee: 0.4 },
    stateInertia: { wander: 0.15, social: 0.2 },
    targetPreferences: {},
    thresholds: { hpPercentToRest: 0.25, hpPercentToFlee: 0.15, mpPercentToRest: 0.1, socialRadius: 8, combatRadius: 5, gatherRadius: 2 },
  },
};

export function pickBehaviorProfileId(personality: string, goal: string, house: string): string {
  const text = ((personality || "") + " " + (goal || "")).toLowerCase();

  // Named characters fallback
  const namedMap: Record<string, string> = {
    "艾琳娜": "elena",
    "马尔科姆": "malcolm",
    "麦格": "mcgonagall",
    "莉莉丝": "lilith",
    "塞德里克": "cedric",
    "皮皮鬼": "peeves",
  };

  for (const [name, id] of Object.entries(namedMap)) {
    if (text.includes(name)) return id;
  }

  // Keyword scoring for archetypes
  let scores: Record<string, number> = {
    archetype_warrior: 0,
    archetype_scholar: 0,
    archetype_social: 0,
    archetype_gatherer: 0,
    archetype_trickster: 0,
    archetype_guardian: 0,
  };

  if (text.includes("决斗") || text.includes("战斗") || text.includes("挑战") || text.includes("勇敢") || text.includes("冒险")) scores.archetype_warrior += 2;
  if (text.includes("学问") || text.includes("研究") || text.includes("炼金") || text.includes("魔药") || text.includes("古籍") || text.includes("论文")) scores.archetype_scholar += 2;
  if (text.includes("帮助") || text.includes("交朋友") || text.includes("社交") || text.includes("温和") || text.includes("幽默")) scores.archetype_social += 2;
  if (text.includes("草药") || text.includes("植物") || text.includes("采集") || text.includes("收集") || text.includes("发光")) scores.archetype_gatherer += 2;
  if (text.includes("恶作剧") || text.includes("捣蛋") || text.includes("吓人") || text.includes("调皮") || text.includes("无法无天")) scores.archetype_trickster += 2;
  if (text.includes("秩序") || text.includes("保护") || text.includes("公正") || text.includes("严厉") || text.includes("守卫")) scores.archetype_guardian += 2;

  // House modifiers
  if (house === "格兰芬多") scores.archetype_warrior += 1;
  if (house === "拉文克劳") scores.archetype_scholar += 1;
  if (house === "赫奇帕奇") scores.archetype_gatherer += 0.5;
  if (house === "赫奇帕奇") scores.archetype_social += 0.5;
  if (house === "斯莱特林") scores.archetype_scholar += 0.5;
  if (house === "教职工") scores.archetype_guardian += 1;
  if (house === "幽灵") scores.archetype_trickster += 1;

  const best = Object.entries(scores).sort((a, b) => b[1] - a[1])[0];
  return best[1] > 0 ? best[0] : "archetype_social";
}
