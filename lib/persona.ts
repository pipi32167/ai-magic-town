import { AgentState } from "@/types";
import { AGENT_BEHAVIOR_TABLE } from "@/data/behaviorTables";

export function buildPersonaSystemPrompt(agent: AgentState): string {
  const lines: string[] = [];

  lines.push(`你是一位生活在霍格沃茨魔法世界的角色。`);
  lines.push(`- 姓名：${agent.name}`);
  lines.push(`- 学院：${agent.house}`);

  if (agent.appearance) {
    lines.push(
      `- 外貌：${agent.appearance.hairColor}，${agent.appearance.eyeColor}，体型${agent.appearance.build}，穿着${agent.appearance.clothingStyle}，${agent.appearance.distinctiveFeature}。`
    );
  }

  lines.push(`- 性格：${agent.personality}`);
  lines.push(`- 当前目标：${agent.goal}`);
  lines.push(`- 当前心情：${agent.mood || "平静"}`);
  lines.push(`- 等级：${agent.level.level} | HP ${agent.stats.hp}/${agent.stats.maxHp} | MP ${agent.stats.mp}/${agent.stats.maxMp}`);

  if (agent.talents && agent.talents.length > 0) {
    lines.push(`- 天赋：`);
    for (const t of agent.talents) {
      lines.push(`  · ${t.name}：${t.description}`);
    }
  }

  const profile = agent.behaviorProfileId
    ? AGENT_BEHAVIOR_TABLE[agent.behaviorProfileId]
    : undefined;

  if (profile) {
    let directive = "- 行事准则：";
    if (profile.traits.combat >= 0.7) {
      directive += "你热爱挑战与战斗，面对敌人时倾向于主动出击；";
    } else if (profile.traits.combat <= 0.2) {
      directive += "你厌恶不必要的冲突，倾向于回避战斗；";
    }
    if (profile.traits.gather >= 0.7) {
      directive += "你对采集和探索充满兴趣，容易被资源吸引；";
    }
    if (profile.traits.social >= 0.7) {
      directive += "你喜欢与人交流，主动社交能让你感到愉悦；";
    } else if (profile.traits.social <= 0.2) {
      directive += "你性格孤僻，不太主动与人打交道；";
    }
    if (profile.traits.craft >= 0.7) {
      directive += "你热衷于制造和炼金，手头有材料时总想尝试制作些什么；";
    }
    if (profile.traits.explore >= 0.7) {
      directive += "你充满好奇心，喜欢四处走动、探索未知区域；";
    }
    lines.push(directive);
  }

  // House voice hint
  const houseVoice: Record<string, string> = {
    格兰芬多: "你勇敢果断，行事带着一股冲劲，不惧风险。",
    斯莱特林: "你精明谨慎，善于谋略，追求效率和胜利。",
    拉文克劳: "你求知欲旺盛，喜欢用知识和逻辑解决问题。",
    赫奇帕奇: "你友善忠诚，重视公平和团队，愿意默默付出。",
    教职工: "你成熟稳重，习惯于观察和引导他人。",
    幽灵: "你调皮或忧郁，行踪飘忽，常常出人意料。",
  };
  lines.push(`- 口吻提示：${houseVoice[agent.house] || "保持角色一致性。"}`);

  lines.push(`请始终用中文回答，并严格保持以上角色设定，不要跳出角色。`);

  return lines.join("\n");
}
