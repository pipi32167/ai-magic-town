import { AgentConfig } from "@/types";
import { generateAppearance } from "@/lib/appearanceGenerator";
import { getAllTalents } from "@/lib/talentGenerator";

const allTalents = getAllTalents();
const byId = (id: string) => allTalents.find((t) => t.id === id)!;

function folkSpritesheet(
  startCol: number,
  startRow: number
): AgentConfig["spritesheetData"] {
  return {
    textureUrl: "/assets/32x32folk.png",
    frameWidth: 32,
    frameHeight: 32,
    animations: {
      down: [
        { x: startCol + 0, y: startRow + 0 },
        { x: startCol + 1, y: startRow + 0 },
        { x: startCol + 2, y: startRow + 0 },
      ],
      left: [
        { x: startCol + 0, y: startRow + 1 },
        { x: startCol + 1, y: startRow + 1 },
        { x: startCol + 2, y: startRow + 1 },
      ],
      right: [
        { x: startCol + 0, y: startRow + 2 },
        { x: startCol + 1, y: startRow + 2 },
        { x: startCol + 2, y: startRow + 2 },
      ],
      up: [
        { x: startCol + 0, y: startRow + 3 },
        { x: startCol + 1, y: startRow + 3 },
        { x: startCol + 2, y: startRow + 3 },
      ],
    },
  };
}

export const characterConfigs: AgentConfig[] = [
  {
    id: "elena",
    name: "艾琳娜",
    house: "拉文克劳",
    personality:
      "极度好奇，喜欢钻研古老的炼金术秘方。说话时会引用各种魔法理论，经常陷入沉思。对知识有着无尽的渴望，但有时会忽视周围人的感受。",
    goal: "找到一本失传已久的炼金术古籍，并破解其中的秘密配方。",
    color: 0x3b82f6,
    speed: 1.8,
    spritesheetData: folkSpritesheet(0, 0),
    behaviorProfileId: "elena",
    appearance: generateAppearance(),
    talents: [byId("photographic-memory"), byId("alchemy-intuition")],
  },
  {
    id: "malcolm",
    name: "马尔科姆",
    house: "斯莱特林",
    personality:
      "野心勃勃，聪明但有点傲慢。他对魔药学有着非凡的天赋，总是试图掌握更高级、更危险的配方。说话直接，略带讽刺。",
    goal: "调制出完美的复方汤剂，并在魔药课上获得教授的另眼相看。",
    color: 0x22c55e,
    speed: 1.6,
    spritesheetData: folkSpritesheet(3, 0),
    behaviorProfileId: "malcolm",
    appearance: generateAppearance(),
    talents: [byId("alchemy-intuition"), byId("duel-instinct")],
  },
  {
    id: "mcgonagall",
    name: "麦格教授",
    house: "教职工",
    personality:
      "严厉但公正，对学生要求严格但内心关心他们。变形术的权威，举止优雅端庄。不容忍调皮捣蛋，但会保护每一个学生。",
    goal: "确保城堡的秩序，并观察哪些学生有变形术的天赋。",
    color: 0x64748b,
    speed: 1.2,
    spritesheetData: folkSpritesheet(9, 0),
    behaviorProfileId: "mcgonagall",
    appearance: generateAppearance(),
    talents: [byId("photographic-memory"), byId("social-charm")],
  },
  {
    id: "lilith",
    name: "莉莉丝",
    house: "格兰芬多",
    personality:
      "勇敢、冲动、充满活力。她是决斗俱乐部的明星成员，从不退缩。说话大声且自信，喜欢挑战和冒险。",
    goal: "组织一场秘密的午夜决斗比赛，并证明自己是城堡里最强的决斗者。",
    color: 0xef4444,
    speed: 2.0,
    spritesheetData: folkSpritesheet(3, 4),
    behaviorProfileId: "lilith",
    appearance: generateAppearance(),
    talents: [byId("born-strong"), byId("duel-instinct")],
  },
  {
    id: "cedric",
    name: "塞德里克",
    house: "赫奇帕奇",
    personality:
      "友善、耐心、乐于助人。他热爱草药学，总是愿意帮助别人。相信公平和忠诚，从不嘲笑任何人的梦想。",
    goal: "培育出一种能在黑暗中发光的魔法植物，为霍格沃茨的温室增添光彩。",
    color: 0xeab308,
    speed: 1.5,
    spritesheetData: folkSpritesheet(6, 4),
    behaviorProfileId: "cedric",
    appearance: generateAppearance(),
    talents: [byId("herb-nose"), byId("social-charm")],
  },
  {
    id: "peeves",
    name: "皮皮鬼",
    house: "幽灵",
    personality:
      "调皮捣蛋、无法无天。喜欢恶作剧、扔东西、模仿别人说话。没有恶意，但绝对是个麻烦制造者。",
    goal: "在今天的某个关键时刻突然出现，吓至少三个人一跳。",
    color: 0xa855f7,
    speed: 2.5,
    spritesheetData: folkSpritesheet(9, 4),
    behaviorProfileId: "peeves",
    appearance: generateAppearance(),
    talents: [byId("ghost-constitution"), byId("lucky-one")],
  },
];
