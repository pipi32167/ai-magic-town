import { AgentState, Monster } from "@/types";
import { addExp } from "./Leveling";
import { createItem } from "./Items";

export interface CombatResult {
  damage: number;
  isCrit: boolean;
  log: string;
  skillUsed?: string;
}

function weaponBonus(agent: AgentState): number {
  return agent.equipment.weapon?.effect?.str || 0;
}

function armorBonus(agent: AgentState): number {
  return agent.equipment.armor?.effect?.vit || 0;
}

export function resolveCombat(attacker: AgentState, defender: AgentState | Monster): CombatResult {
  const isAgentDefender = "house" in defender;
  const defVit = isAgentDefender ? (defender as AgentState).stats.vit : (defender as Monster).atk;
  const baseDamage = attacker.stats.str * 1.5 + weaponBonus(attacker);
  const mitigation = defVit * 0.5 + (isAgentDefender ? armorBonus(defender as AgentState) * 0.5 : 0);
  let damage = Math.max(1, Math.round(baseDamage - mitigation));
  const isCrit = Math.random() < 0.15;
  if (isCrit) damage = Math.round(damage * 1.5);

  // Check for usable skill
  const combatSkills = attacker.skills.learned.filter((sid) => {
    const cd = attacker.skills.cooldowns[sid] || 0;
    return cd <= 0;
  });

  let skillUsed: string | undefined;
  if (combatSkills.length > 0 && attacker.stats.mp >= 5) {
    skillUsed = combatSkills[Math.floor(Math.random() * combatSkills.length)];
    damage = Math.round(damage * (1.5 + Math.random()));
    attacker.stats.mp = Math.max(0, attacker.stats.mp - 5);
    attacker.skills.cooldowns[skillUsed] = 10;
  }

  if (isAgentDefender) {
    (defender as AgentState).stats.hp = Math.max(0, (defender as AgentState).stats.hp - damage);
  } else {
    (defender as Monster).hp = Math.max(0, (defender as Monster).hp - damage);
  }

  const defName = isAgentDefender ? (defender as AgentState).name : (defender as Monster).name;
  const skillText = skillUsed ? `使用技能造成` : `攻击造成`;
  const critText = isCrit ? "暴击！" : "";
  const log = `${attacker.name} ${skillText} ${damage} 点伤害${critText} → ${defName}`;

  return { damage, isCrit, log, skillUsed };
}

export function defeatMonster(agent: AgentState, monster: Monster): { exp: number; loot: string[]; log: string } {
  const exp = monster.expReward;
  const levelUps = addExp(agent, exp);
  const loot: string[] = [];
  for (const entry of monster.lootTable) {
    if (Math.random() < entry.chance) {
      const item = createItem(entry.itemId);
      if (item) {
        const existing = agent.inventory.items.find((i) => i.id === item.id && i.stackable);
        if (existing) {
          existing.quantity += item.quantity;
        } else {
          agent.inventory.items.push(item);
        }
        loot.push(item.name);
      }
    }
  }
  const log = `${agent.name} 击败了 ${monster.name}，获得 ${exp} EXP` + (loot.length ? `，掉落: ${loot.join(", ")}` : "");
  return { exp, loot, log };
}

export function faintAgent(agent: AgentState, mapWidth: number, mapHeight: number): string {
  agent.stats.hp = 1;
  agent.isFainted = true;
  agent.faintRespawnAt = Date.now() + 10000;
  agent.inventory.gold = Math.max(0, agent.inventory.gold - Math.floor(agent.inventory.gold * 0.1));
  agent.x = Math.floor(mapWidth / 2);
  agent.y = Math.floor(mapHeight / 2);
  agent.currentAction = null;
  agent.path = [];
  return `${agent.name} 倒下了，在城镇中心复活并损失了一些金币。`;
}

export function tickCooldowns(agent: AgentState, delta: number) {
  for (const key of Object.keys(agent.skills.cooldowns)) {
    agent.skills.cooldowns[key] = Math.max(0, agent.skills.cooldowns[key] - delta);
  }
}
