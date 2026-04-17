export type Vec2 = { x: number; y: number };

export interface Zone {
  id: string;
  name: string;
  x: number;
  y: number;
  w: number;
  h: number;
  color: number;
}

export interface MapData {
  width: number;
  height: number;
  tileSize: number;
  layers: {
    bgtiles: number[][];
    objmap: number[][]; // 1 = blocked, 0 = walkable
    deco: number[][];   // decorative tile IDs
  };
  zones: Zone[];
}

export interface Memory {
  id: string;
  timestamp: number;
  type: "observation" | "conversation" | "reflection";
  content: string;
  importance: number; // 1-10
}

export interface SpritesheetData {
  textureUrl: string;
  frameWidth: number;
  frameHeight: number;
  // Frame indices for each direction [down, left, right, up]
  // Each frame is {x: col, y: row} in the spritesheet grid
  animations: {
    down: { x: number; y: number }[];
    left: { x: number; y: number }[];
    right: { x: number; y: number }[];
    up: { x: number; y: number }[];
  };
}

export interface Appearance {
  hairColor: string;
  eyeColor: string;
  build: string;
  clothingStyle: string;
  distinctiveFeature: string;
}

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

export interface AgentConfig {
  id: string;
  name: string;
  house: "格兰芬多" | "斯莱特林" | "拉文克劳" | "赫奇帕奇" | "教职工" | "幽灵";
  personality: string;
  goal: string;
  color: number; // fallback color
  speed: number; // tiles per second
  spritesheetData: SpritesheetData;
  behaviorProfileId?: string;
  appearance: Appearance;
  talents: Talent[];
}

// ==================== RPG Systems ====================

export interface AgentStats {
  int: number; // 智力
  str: number; // 武力
  vit: number; // 体力
  hp: number;
  maxHp: number;
  mp: number;
  maxMp: number;
}

export interface AgentLevel {
  level: number;
  exp: number;
  expToNext: number;
}

export interface Skill {
  id: string;
  name: string;
  description: string;
  costMp: number;
  cooldown: number; // seconds
  type: "combat" | "life" | "magic";
  power: number;
  range: number;
}

export interface AgentSkills {
  learned: string[];
  cooldowns: Record<string, number>;
}

export type ItemType = "consumable" | "material" | "weapon" | "armor" | "accessory";

export interface Item {
  id: string;
  name: string;
  type: ItemType;
  rarity: 1 | 2 | 3 | 4 | 5;
  effect?: { hp?: number; mp?: number; int?: number; str?: number; vit?: number };
  stackable: boolean;
  quantity: number;
}

export interface AgentEquipment {
  weapon: Item | null;
  armor: Item | null;
  accessory: Item | null;
}

export interface AgentInventory {
  gold: number;
  items: Item[];
}

export interface AgentLifeSkills {
  gathering: number;
  crafting: number;
  alchemy: number;
}

export interface Monster {
  id: string;
  name: string;
  x: number;
  y: number;
  hp: number;
  maxHp: number;
  atk: number;
  expReward: number;
  lootTable: { itemId: string; chance: number }[];
  behaviorProfileId: string;
  aiState?: string;
  spawnX: number;
  spawnY: number;
  patrolRadius?: number;
}

export interface ResourceNode {
  id: string;
  type: "herb" | "ore" | "wood" | "crystal";
  x: number;
  y: number;
  quantity: number;
  respawnAt: number;
}

// =====================================================

export type PlanAction =
  | { type: "move"; targetZoneId: string; targetX?: number; targetY?: number }
  | { type: "chat"; targetAgentId: string; topic?: string }
  | { type: "wait"; duration: number }
  | { type: "wander" }
  | { type: "gather"; targetResourceId: string }
  | { type: "combat"; targetMonsterId: string }
  | { type: "craft"; recipeId: string }
  | { type: "rest" };

export interface AgentState {
  id: string;
  name: string;
  house: AgentConfig["house"];
  personality: string;
  goal: string;
  color: number;
  speed: number;
  spritesheetData: SpritesheetData;
  x: number;
  y: number;
  targetX: number | null;
  targetY: number | null;
  path: Vec2[];
  currentAction: PlanAction | null;
  actionTimer: number;
  memories: Memory[];
  mood: string;
  lastPlanTime: number;
  isChatting: boolean;
  chatPartnerId: string | null;
  chatContent: string;
  chatExpiry: number;
  // RPG fields
  stats: AgentStats;
  level: AgentLevel;
  skills: AgentSkills;
  equipment: AgentEquipment;
  inventory: AgentInventory;
  lifeSkills: AgentLifeSkills;
  isFainted?: boolean;
  faintRespawnAt?: number;
  behaviorProfileId?: string;
  appearance: Appearance;
  talents: Talent[];
}

export interface ChatMessage {
  speakerId: string;
  speakerName: string;
  content: string;
  timestamp: number;
}

export interface WorldState {
  agents: AgentState[];
  eventLog: string[];
  paused: boolean;
  speed: number;
  tickCount: number;
  lastTickTime: number;
  monsters: Monster[];
  resources: ResourceNode[];
  combatLogs: string[];
}
