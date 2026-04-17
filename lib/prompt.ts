import { AgentState, PlanAction, Zone, Monster, ResourceNode } from "@/types";

export function buildSystemWorldview(): string {
  return `
你生活在一个名为「霍格沃茨」的魔法城堡与周边世界中。这个世界真实存在魔法、咒语、魔药、飞天扫帚和神奇动物。
请始终用中文回答。你的回答必须符合哈利波特的魔法世界观，可以提及魔法部、魁地奇、学院杯、咒语课等设定。
保持角色的性格一致性，不要跳出角色设定。
`.trim();
}

export function buildChatPrompt(
  self: AgentState,
  others: AgentState[],
  nearbyAgents: AgentState[],
  recentMemories: string[],
  playerMessage?: string
): { system: string; user: string } {
  const othersNames = others.map((a) => a.name).join("、") || "无";
  const nearbyNames = nearbyAgents.map((a) => `${a.name}(${a.house})`).join("、") || "无";

  const user = `
城堡中的其他角色：${othersNames}
此刻在你身边的有：${nearbyNames}

你最近的经历：
${recentMemories.length ? recentMemories.map((m) => `- ${m}`).join("\n") : "- 暂无"}

${
  playerMessage
    ? `一位游客（玩家）正在对你说话：「${playerMessage}」
请用一句话回应这位游客，保持你的性格和魔法世界观。`
    : `你和身边的人正在交谈。请生成一句你接下来要说的话（15-40字），保持你的性格。如果身边没有人，可以自言自语或低声嘀咕。`
}
`.trim();

  return { system: buildSystemWorldview(), user };
}

export function buildPlanPrompt(
  self: AgentState,
  zones: Zone[],
  others: AgentState[],
  recentMemories: string[],
  monsters?: Monster[],
  resources?: ResourceNode[]
): { system: string; user: string } {
  const zonesText = zones
    .map((z) => `- ${z.name} (区域ID: ${z.id})`)
    .join("\n");

  const nearbyMonsters = (monsters || [])
    .filter((m) => Math.hypot(m.x - self.x, m.y - self.y) < 8 && m.hp > 0)
    .map((m) => `- ${m.name} (HP ${m.hp}/${m.maxHp})`)
    .join("\n") || "无";

  const nearbyResources = (resources || [])
    .filter((r) => Math.hypot(r.x - self.x, r.y - self.y) < 8 && r.quantity > 0)
    .map((r) => `- ${r.type} x${r.quantity}`)
    .join("\n") || "无";

  const user = `
你最近的经历：
${recentMemories.length ? recentMemories.map((m) => `- ${m}`).join("\n") : "- 暂无"}

城堡中的可去区域：
${zonesText}

其他角色的位置信息：
${others.map((a) => `- ${a.name} 在 ${getZoneNameForAgent(a, zones)}`).join("\n")}

附近的怪物：
${nearbyMonsters}

附近的资源：
${nearbyResources}

请为你自己制定接下来的行动计划。你必须且只能返回一个 JSON 对象，不要包含任何额外解释：
{
  "action": "move" | "chat" | "wait" | "wander" | "gather" | "combat" | "craft" | "rest",
  "targetZoneId": "区域ID",
  "targetAgentId": "角色ID",
  "targetMonsterId": "怪物ID",
  "targetResourceId": "资源ID",
  "recipeId": "配方ID",
  "topic": "聊天主题（可选）",
  "duration": 等待秒数（如果是 wait）,
  "reason": "一句话解释你为什么这么做"
}

规则：
- move: 选择一个你想去的区域ID（targetZoneId），移动到该区域内的某个随机位置。
- chat: 选择一个你想聊天的角色ID（targetAgentId），移动到该角色附近并尝试交谈。
- wait: 在当前位置停留duration秒，做你当前在做的事情。
- wander: 在附近随机走动，没有明确目的地。
- gather: 选择一个附近的资源ID（targetResourceId）进行采集。
- combat: 选择一个附近的怪物ID（targetMonsterId）进行战斗。
- craft: 使用配方ID（recipeId）进行制造，需要你在城镇中且有材料。
- rest: 在当前位置休息恢复HP和MP。
`.trim();
  return { system: buildSystemWorldview(), user };
}

function getZoneNameForAgent(agent: AgentState, zones: Zone[]): string {
  for (const z of zones) {
    if (
      agent.x >= z.x &&
      agent.x < z.x + z.w &&
      agent.y >= z.y &&
      agent.y < z.y + z.h
    ) {
      return z.name;
    }
  }
  return "走廊";
}

export function buildReflectPrompt(
  self: AgentState,
  memories: string[]
): { system: string; user: string } {
  const user = `
你的近期经历与见闻：
${memories.length ? memories.map((m) => `- ${m}`).join("\n") : "- 暂无"}

请基于以上经历，生成一句简短的角色反思或感悟（30-60字）。反思应体现你的性格、目标或学院特质，不要总结清单，而是一段内心独白。
`.trim();
  return { system: buildSystemWorldview(), user };
}

export function parsePlanJson(text: string): PlanAction {
  try {
    const cleaned = text.replace(/```json/g, "").replace(/```/g, "").trim();
    const json = JSON.parse(cleaned);
    const base = { type: json.action } as PlanAction;
    switch (json.action) {
      case "move":
        return { type: "move", targetZoneId: json.targetZoneId || "central_plaza" };
      case "chat":
        return { type: "chat", targetAgentId: json.targetAgentId || "", topic: json.topic };
      case "wait":
        return { type: "wait", duration: Number(json.duration) || 5 };
      case "gather":
        return { type: "gather", targetResourceId: json.targetResourceId || "" };
      case "combat":
        return { type: "combat", targetMonsterId: json.targetMonsterId || "" };
      case "craft":
        return { type: "craft", recipeId: json.recipeId || "" };
      case "rest":
        return { type: "rest" };
      case "wander":
      default:
        return { type: "wander" };
    }
  } catch {
    return { type: "wander" };
  }
}
