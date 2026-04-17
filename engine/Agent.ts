import { AgentConfig, AgentState, Memory, Talent } from "@/types";
import { createItem } from "./Items";
import { pickBehaviorProfileId } from "@/data/behaviorTables";
import { generateAppearance } from "@/lib/appearanceGenerator";
import { generateTalents } from "@/lib/talentGenerator";

function houseBaseStats(house: AgentConfig["house"]) {
  switch (house) {
    case "格兰芬多":
      return { int: 6, str: 10, vit: 8, hp: 50, mp: 20 };
    case "斯莱特林":
      return { int: 10, str: 7, vit: 7, hp: 45, mp: 30 };
    case "拉文克劳":
      return { int: 11, str: 5, vit: 6, hp: 40, mp: 35 };
    case "赫奇帕奇":
      return { int: 6, str: 7, vit: 11, hp: 60, mp: 20 };
    case "教职工":
      return { int: 10, str: 8, vit: 9, hp: 55, mp: 30 };
    case "幽灵":
      return { int: 8, str: 6, vit: 5, hp: 30, mp: 40 };
    default:
      return { int: 7, str: 7, vit: 7, hp: 50, mp: 25 };
  }
}

function applyTalents(
  base: { int: number; str: number; vit: number; hp: number; mp: number },
  speed: number,
  talents: Talent[]
) {
  const stats = { ...base, maxHp: base.hp, maxMp: base.mp };
  let finalSpeed = speed;
  const learnedSkills = new Set<string>(["skill-strike", "skill-gather"]);
  const lifeSkills = { gathering: 1, crafting: 1, alchemy: 1 };
  let gold = 50;
  const items: { item: NonNullable<ReturnType<typeof createItem>>; quantity: number }[] = [];

  // Default potions
  const potionSmall = createItem("potion-small", 3);
  const potionMp = createItem("potion-mp", 2);
  if (potionSmall) items.push({ item: potionSmall, quantity: potionSmall.quantity });
  if (potionMp) items.push({ item: potionMp, quantity: potionMp.quantity });

  for (const t of talents) {
    if (t.statBonus.int) stats.int += t.statBonus.int;
    if (t.statBonus.str) stats.str += t.statBonus.str;
    if (t.statBonus.vit) stats.vit += t.statBonus.vit;
    if (t.statBonus.hp) {
      stats.hp += t.statBonus.hp;
      stats.maxHp += t.statBonus.hp;
    }
    if (t.statBonus.mp) {
      stats.mp += t.statBonus.mp;
      stats.maxMp += t.statBonus.mp;
    }
    if (t.statBonus.speed) finalSpeed += t.statBonus.speed;

    for (const s of t.skillBonus) {
      learnedSkills.add(s);
    }

    if (t.lifeSkillAffinity.gathering) lifeSkills.gathering += t.lifeSkillAffinity.gathering;
    if (t.lifeSkillAffinity.crafting) lifeSkills.crafting += t.lifeSkillAffinity.crafting;
    if (t.lifeSkillAffinity.alchemy) lifeSkills.alchemy += t.lifeSkillAffinity.alchemy;

    gold += t.goldBonus || 0;

    for (const ib of t.itemBonus) {
      const existing = items.find((i) => i.item.id === ib.itemId);
      if (existing) {
        existing.quantity += ib.quantity;
        existing.item.quantity += ib.quantity;
      } else {
        const it = createItem(ib.itemId, ib.quantity);
        if (it) items.push({ item: it, quantity: it.quantity });
      }
    }
  }

  return {
    stats: {
      int: stats.int,
      str: stats.str,
      vit: stats.vit,
      hp: stats.hp,
      maxHp: stats.maxHp,
      mp: stats.mp,
      maxMp: stats.maxMp,
    },
    speed: Math.max(0.5, Math.round(finalSpeed * 10) / 10),
    skills: { learned: Array.from(learnedSkills), cooldowns: {} },
    lifeSkills,
    inventory: { gold, items: items.map((i) => i.item) },
  };
}

export function createAgentState(config: AgentConfig, x: number, y: number): AgentState {
  const base = houseBaseStats(config.house);
  const talentResult = applyTalents(base, config.speed, config.talents);

  return {
    id: config.id,
    name: config.name,
    house: config.house,
    personality: config.personality,
    goal: config.goal,
    color: config.color,
    speed: talentResult.speed,
    spritesheetData: config.spritesheetData,
    x,
    y,
    targetX: null,
    targetY: null,
    path: [],
    currentAction: null,
    actionTimer: 0,
    memories: [],
    mood: "平静",
    lastPlanTime: 0,
    isChatting: false,
    chatPartnerId: null,
    chatContent: "",
    chatExpiry: 0,
    stats: talentResult.stats,
    level: { level: 1, exp: 0, expToNext: 100 },
    skills: talentResult.skills,
    equipment: { weapon: null, armor: null, accessory: null },
    inventory: talentResult.inventory,
    lifeSkills: talentResult.lifeSkills,
    isFainted: false,
    behaviorProfileId: config.behaviorProfileId || pickBehaviorProfileId(config.personality, config.goal, config.house),
    appearance: config.appearance,
    talents: config.talents,
  };
}

export function migrateAgentToRPG(agent: AgentState) {
  if ((agent as any).stats) return;
  const base = houseBaseStats(agent.house);
  const talents = agent.talents && agent.talents.length > 0 ? agent.talents : generateTalents(1);
  const talentResult = applyTalents(base, agent.speed || 1.5, talents);

  agent.stats = talentResult.stats;
  agent.level = { level: 1, exp: 0, expToNext: 100 };
  agent.skills = talentResult.skills;
  agent.equipment = { weapon: null, armor: null, accessory: null };
  agent.inventory = talentResult.inventory;
  agent.lifeSkills = talentResult.lifeSkills;
  agent.isFainted = false;
  agent.behaviorProfileId = agent.behaviorProfileId || pickBehaviorProfileId(agent.personality, agent.goal, agent.house);
  agent.appearance = agent.appearance || generateAppearance();
  agent.talents = talents;
}

export function addMemory(agent: AgentState, memory: Memory) {
  agent.memories.push(memory);
  if (agent.memories.length > 30) {
    agent.memories.shift();
  }
}

export function getRecentMemories(agent: AgentState, count = 5): string[] {
  return agent.memories
    .slice(-count)
    .map((m) => `[${new Date(m.timestamp).toLocaleTimeString()}] ${m.content}`);
}
