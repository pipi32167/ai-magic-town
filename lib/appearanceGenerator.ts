export interface Appearance {
  hairColor: string;
  eyeColor: string;
  build: string;
  clothingStyle: string;
  distinctiveFeature: string;
}

const HAIR_COLORS = [
  "乌黑长发", "金色短发", "红棕卷发", "银白长发", "深褐短发", "淡金马尾",
  "栗色碎发", "亚麻色长发", "墨色及肩发", "火红短发",
];

const EYE_COLORS = [
  "碧绿眼眸", "湛蓝双眼", "琥珀色眼睛", "深褐瞳孔", "灰蓝眼眸", "紫罗兰色瞳孔",
  "漆黑双眼", "淡金眼眸", "湖绿色眼睛",
];

const BUILDS = [
  "纤瘦", "匀称", "魁梧", "娇小", "高挑", "结实", "清瘦", "微胖",
];

const CLOTHING_STYLES = [
  "整洁端庄", "随意休闲", "华丽复古", "朴素实用", "暗黑酷炫", "书卷气十足",
  "运动干练", "破旧不羁", "精致考究", "实验袍不离身",
];

const DISTINCTIVE_FEATURES = [
  "戴着圆框眼镜", "左颊有一道浅浅的伤疤", "手腕缠着旧护身符",
  "总是拎着破旧的书袋", "脖子上挂着神秘吊坠", "手指常年沾着墨水",
  "腰间别着一根魔杖套", "耳边别着一朵干花", "靴子总是沾满泥土",
  "眼神透着与年龄不符的锐利",
];

function choice<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

export function generateAppearance(): Appearance {
  return {
    hairColor: choice(HAIR_COLORS),
    eyeColor: choice(EYE_COLORS),
    build: choice(BUILDS),
    clothingStyle: choice(CLOTHING_STYLES),
    distinctiveFeature: choice(DISTINCTIVE_FEATURES),
  };
}

export function formatAppearance(a: Appearance): string {
  return `${a.hairColor}，${a.eyeColor}，体型${a.build}，穿着${a.clothingStyle}，${a.distinctiveFeature}`;
}
