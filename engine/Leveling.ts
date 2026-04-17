import { AgentState } from "@/types";

export function addExp(agent: AgentState, amount: number): string[] {
  const events: string[] = [];
  agent.level.exp += amount;
  while (agent.level.exp >= agent.level.expToNext) {
    agent.level.exp -= agent.level.expToNext;
    agent.level.level += 1;
    agent.level.expToNext = Math.floor(agent.level.expToNext * 1.3) + 50;

    // Level up bonuses
    agent.stats.maxHp += 5;
    agent.stats.hp = agent.stats.maxHp;
    agent.stats.maxMp += 5;
    agent.stats.mp = agent.stats.maxMp;

    switch (agent.house) {
      case "格兰芬多":
        agent.stats.str += 1;
        break;
      case "斯莱特林":
        agent.stats.int += 1;
        break;
      case "拉文克劳":
        agent.stats.int += 1;
        break;
      case "赫奇帕奇":
        agent.stats.vit += 1;
        break;
      default:
        agent.stats.vit += 1;
    }

    events.push(`${agent.name} 升到了 ${agent.level.level} 级！`);
  }
  return events;
}
