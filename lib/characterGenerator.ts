import { AgentConfig } from "@/types";
import { pickBehaviorProfileId } from "@/data/behaviorTables";
import { generateAppearance } from "./appearanceGenerator";
import { generateTalents } from "./talentGenerator";

function randInt(min: number, max: number) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function choice<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

const NAME_POOL = [
  "艾琳娜", "马尔科姆", "麦格", "莉莉丝", "塞德里克", "皮皮鬼",
  "哈利", "赫敏", "罗恩", "纳威", "卢娜", "金妮",
  "弗雷德", "乔治", "德拉科", "潘西", "达芙妮", "布雷斯",
  "西奥多", "格雷戈里", "高尔", "秋", "奥利弗", "安吉丽娜",
  "凯蒂", "李", "罗杰", "帕德玛", "帕瓦蒂", "拉文德",
  "西莫", "迪安", "科林", "厄尼", "汉娜", "苏珊",
  "贾斯廷", "安东尼", "迈克尔", "泰瑞", "曼蒂", "丽莎",
  "莫拉格", "阿斯托利亚", "汤姆", "贝拉", "卢修斯", "西弗勒斯",
  "米勒娃", "鲁伯", "阿格斯", "菲利乌斯", "波莫娜", "庞弗雷",
  "特里劳妮", "霍拉斯", "奎里纳斯", "吉德罗", "奥利凡德", "罗斯默塔",
  "多比", "克利切", "费伦泽", "维克托", "芙蓉", "克鲁姆",
  "唐克斯", "卢平", "小天狼星", "雷古勒斯",
];

const HOUSES: AgentConfig["house"][] = [
  "格兰芬多", "斯莱特林", "拉文克劳", "赫奇帕奇", "教职工", "幽灵",
];

const OPENNESS = ["好奇心强", "保守传统", "富有想象力", "务实"];
const CONSCIENTIOUSNESS = ["严谨自律", "随性散漫", "一丝不苟", "容易分心"];
const EXTRAVERSION = ["外向热情", "内向安静", "活泼健谈", "孤僻寡言"];
const AGREEABLENESS = ["友善温和", "冷漠刻薄", "乐于助人", "竞争心强"];
const NEUROTICISM = ["敏感多疑", "沉稳冷静", "容易焦虑", "乐天豁达"];

const SPEECH_STYLES = [
  "说话直接", "说话温和", "说话略带讽刺", "说话幽默", "说话缓慢而谨慎", "说话很快且充满热情",
];

const QUIRKS = [
  "紧张时会不自觉地绞手指",
  "习惯在思考时转圈",
  "总是把重要的东西重复三遍",
  "对陌生人会下意识保持距离",
  "开心的时候眼睛会眯成一条缝",
  "生气时反而笑得更灿烂",
  "走路没声音",
  "喜欢在口袋里翻来翻去",
];

const GOALS = [
  "找到一本失传已久的炼金术古籍。",
  "调制出完美的复方汤剂。",
  "确保城堡的秩序并保护学生。",
  "组织一场秘密的午夜决斗比赛。",
  "培育出一种能在黑暗中发光的魔法植物。",
  "在今天的某个关键时刻突然出现，吓至少三个人一跳。",
  "解开古代如尼文中的隐藏信息。",
  "在魁地奇比赛中带领队伍取得胜利。",
  "证明自己比所有人都更优秀。",
  "交到一个真正的朋友。",
  "掌握一种危险的诅咒并加以克制。",
  "保护霍格沃茨的秘密通道不被发现。",
  "写出一篇震惊魔法界的论文。",
  "收集齐所有巧克力蛙卡片。",
  "找到一件丢失已久的魔法遗物。",
];

function generatePersonality(): string {
  const o = choice(OPENNESS);
  const c = choice(CONSCIENTIOUSNESS);
  const e = choice(EXTRAVERSION);
  const a = choice(AGREEABLENESS);
  const n = choice(NEUROTICISM);
  const speech = choice(SPEECH_STYLES);
  const quirk = choice(QUIRKS);

  return `${o}且${c}，${e}、${a}，但偶尔${n}。${speech}。${quirk}。`;
}

function folkSpritesheet(startCol: number, startRow: number): AgentConfig["spritesheetData"] {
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

export function generateCharacters(count = 6): AgentConfig[] {
  const shuffledNames = [...NAME_POOL].sort(() => Math.random() - 0.5);
  const selectedNames = shuffledNames.slice(0, count);

  const spriteSlots = [
    [0, 0],
    [3, 0],
    [6, 0],
    [9, 0],
    [0, 4],
    [3, 4],
    [6, 4],
    [9, 4],
  ].sort(() => Math.random() - 0.5);

  return selectedNames.map((name, idx) => {
    const [sc, sr] = spriteSlots[idx % spriteSlots.length];
    const personality = generatePersonality();
    const goal = choice(GOALS);
    const house = choice(HOUSES);
    const appearance = generateAppearance();
    const mainTalentCount = 1;
    const hasSubTalent = Math.random() < 0.3;
    const talents = generateTalents(mainTalentCount + (hasSubTalent ? 1 : 0));

    return {
      id: `agent-${idx}-${randInt(1000, 9999)}`,
      name,
      house,
      personality,
      goal,
      color: randInt(0x444444, 0xffffff),
      speed: Math.round((1.2 + Math.random() * 1.2) * 10) / 10,
      spritesheetData: folkSpritesheet(sc, sr),
      behaviorProfileId: pickBehaviorProfileId(personality, goal, house),
      appearance,
      talents,
    };
  });
}
