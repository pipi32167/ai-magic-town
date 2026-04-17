import { Item } from "@/types";

export const ITEM_DATABASE: Record<string, Omit<Item, "quantity">> = {
  "potion-small": {
    id: "potion-small",
    name: "小型生命药水",
    type: "consumable",
    rarity: 1,
    effect: { hp: 20 },
    stackable: true,
  },
  "potion-mp": {
    id: "potion-mp",
    name: "小型魔力药水",
    type: "consumable",
    rarity: 1,
    effect: { mp: 15 },
    stackable: true,
  },
  herb: {
    id: "herb",
    name: "草药",
    type: "material",
    rarity: 1,
    stackable: true,
  },
  ore: {
    id: "ore",
    name: "铁矿石",
    type: "material",
    rarity: 1,
    stackable: true,
  },
  wood: {
    id: "wood",
    name: "木材",
    type: "material",
    rarity: 1,
    stackable: true,
  },
  crystal: {
    id: "crystal",
    name: "魔法水晶",
    type: "material",
    rarity: 2,
    stackable: true,
  },
  "weapon-iron-sword": {
    id: "weapon-iron-sword",
    name: "铁剑",
    type: "weapon",
    rarity: 2,
    effect: { str: 3 },
    stackable: false,
  },
  "armor-leather": {
    id: "armor-leather",
    name: "皮甲",
    type: "armor",
    rarity: 2,
    effect: { vit: 2 },
    stackable: false,
  },
  "acc-ring-int": {
    id: "acc-ring-int",
    name: "智慧戒指",
    type: "accessory",
    rarity: 3,
    effect: { int: 3 },
    stackable: false,
  },
};

export function createItem(itemId: string, quantity = 1): Item | null {
  const base = ITEM_DATABASE[itemId];
  if (!base) return null;
  return {
    ...base,
    quantity: base.stackable ? quantity : 1,
  };
}

export const RECIPES = [
  {
    id: "potion-small",
    name: "小型生命药水",
    materials: [{ itemId: "herb", count: 2 }],
    output: { itemId: "potion-small", count: 1 },
  },
  {
    id: "weapon-iron-sword",
    name: "铁剑",
    materials: [{ itemId: "ore", count: 3 }, { itemId: "wood", count: 1 }],
    output: { itemId: "weapon-iron-sword", count: 1 },
  },
];
