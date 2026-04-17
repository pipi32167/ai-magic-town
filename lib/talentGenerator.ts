export interface Talent {
  id: string;
  name: string;
  description: string;
  statBonus: Partial<{ int: number; str: number; vit: number; hp: number; mp: number; speed: number }>;
  skillBonus: string[];
  lifeSkillAffinity: Partial<{ gathering: number; crafting: number; alchemy: number }>;
  goldBonus: number;
  itemBonus: { itemId: string; quantity: number }[];
}

const TALENT_POOL: Talent[] = [
  {
    id: "photographic-memory",
    name: "过目不忘",
    description: "拥有惊人的记忆力，学习咒语和理论事半功倍。",
    statBonus: { int: 2 },
    skillBonus: [],
    lifeSkillAffinity: {},
    goldBonus: 0,
    itemBonus: [],
  },
  {
    id: "born-strong",
    name: "天生神力",
    description: "体格强健，挥动重剑也毫不费力。",
    statBonus: { str: 3 },
    skillBonus: [],
    lifeSkillAffinity: {},
    goldBonus: 0,
    itemBonus: [],
  },
  {
    id: "iron-body",
    name: "铁打身躯",
    description: "经得起打击，恢复能力也比常人强。",
    statBonus: { vit: 2, hp: 10 },
    skillBonus: [],
    lifeSkillAffinity: {},
    goldBonus: 0,
    itemBonus: [],
  },
  {
    id: "herb-nose",
    name: "草药嗅觉",
    description: "能在百步之外闻到珍稀草药的味道。",
    statBonus: {},
    skillBonus: ["skill-gather"],
    lifeSkillAffinity: { gathering: 2 },
    goldBonus: 0,
    itemBonus: [],
  },
  {
    id: "alchemy-intuition",
    name: "炼金直觉",
    description: "对配方有着野兽般的直觉，很少炸锅。",
    statBonus: { int: 1 },
    skillBonus: [],
    lifeSkillAffinity: { alchemy: 2 },
    goldBonus: 0,
    itemBonus: [{ itemId: "herb", quantity: 3 }],
  },
  {
    id: "forge-talent",
    name: "锻造天赋",
    description: "从小就会修理坩埚和打造小饰品。",
    statBonus: { str: 1 },
    skillBonus: [],
    lifeSkillAffinity: { crafting: 2 },
    goldBonus: 0,
    itemBonus: [{ itemId: "ore", quantity: 2 }],
  },
  {
    id: "duel-instinct",
    name: "决斗本能",
    description: "在冲突中反应极快，善于抓住对手破绽。",
    statBonus: { str: 1 },
    skillBonus: ["skill-strike"],
    lifeSkillAffinity: {},
    goldBonus: 0,
    itemBonus: [],
  },
  {
    id: "ghost-constitution",
    name: "幽灵体质",
    description: "身形轻盈，仿佛随时会飘起来。",
    statBonus: { speed: 0.3, mp: 10 },
    skillBonus: [],
    lifeSkillAffinity: {},
    goldBonus: 0,
    itemBonus: [],
  },
  {
    id: "social-charm",
    name: "社交魅力",
    description: "让人忍不住想要靠近，交谈时如鱼得水。",
    statBonus: {},
    skillBonus: [],
    lifeSkillAffinity: {},
    goldBonus: 10,
    itemBonus: [],
  },
  {
    id: "lucky-one",
    name: "幸运儿",
    description: "总能在关键时刻找到别人遗漏的好东西。",
    statBonus: {},
    skillBonus: [],
    lifeSkillAffinity: {},
    goldBonus: 30,
    itemBonus: [{ itemId: "potion-small", quantity: 1 }],
  },
];

function choice<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

export function generateTalents(count = 1): Talent[] {
  const shuffled = [...TALENT_POOL].sort(() => Math.random() - 0.5);
  return shuffled.slice(0, count);
}

export function getAllTalents(): Talent[] {
  return TALENT_POOL;
}
