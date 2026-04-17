import { AgentState, ResourceNode } from "@/types";
import { createItem, RECIPES } from "./Items";

export function tryGather(agent: AgentState, node: ResourceNode): { success: boolean; itemName: string | null; log: string } {
  const chance = 0.4 + agent.lifeSkills.gathering * 0.12;
  const success = Math.random() < chance;
  if (!success) {
    return { success: false, itemName: null, log: `${agent.name} 采集 ${node.type} 失败了` };
  }

  const itemMap: Record<ResourceNode["type"], string> = {
    herb: "herb",
    ore: "ore",
    wood: "wood",
    crystal: "crystal",
  };

  const itemId = itemMap[node.type];
  const item = createItem(itemId);
  if (item) {
    const existing = agent.inventory.items.find((i) => i.id === item.id && i.stackable);
    if (existing) {
      existing.quantity += item.quantity;
    } else {
      agent.inventory.items.push(item);
    }
  }

  // Small chance to level up life skill
  if (Math.random() < 0.15) {
    agent.lifeSkills.gathering += 1;
  }

  return {
    success: true,
    itemName: item?.name || null,
    log: `${agent.name} 采集了 ${node.type}，获得 ${item?.name}`,
  };
}

export function tryCraft(agent: AgentState, recipeId: string): { success: boolean; itemName: string | null; log: string } {
  const recipe = RECIPES.find((r) => r.id === recipeId);
  if (!recipe) {
    return { success: false, itemName: null, log: `${agent.name} 没有找到配方` };
  }

  for (const mat of recipe.materials) {
    const has = agent.inventory.items.find((i) => i.id === mat.itemId);
    if (!has || has.quantity < mat.count) {
      return { success: false, itemName: null, log: `${agent.name} 材料不足，无法制作 ${recipe.name}` };
    }
  }

  const chance = 0.3 + agent.lifeSkills.crafting * 0.15;
  const success = Math.random() < chance;
  if (!success) {
    return { success: false, itemName: null, log: `${agent.name} 制作 ${recipe.name} 失败了` };
  }

  for (const mat of recipe.materials) {
    const has = agent.inventory.items.find((i) => i.id === mat.itemId)!;
    has.quantity -= mat.count;
    if (has.quantity <= 0) {
      agent.inventory.items = agent.inventory.items.filter((i) => i.id !== mat.itemId);
    }
  }

  const item = createItem(recipe.output.itemId, recipe.output.count);
  if (item) {
    const existing = agent.inventory.items.find((i) => i.id === item.id && i.stackable);
    if (existing) {
      existing.quantity += item.quantity;
    } else {
      agent.inventory.items.push(item);
    }
  }

  if (Math.random() < 0.2) {
    agent.lifeSkills.crafting += 1;
  }

  return {
    success: true,
    itemName: item?.name || null,
    log: `${agent.name} 成功制作了 ${recipe.name}`,
  };
}
