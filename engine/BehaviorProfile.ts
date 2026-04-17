import { PlanAction } from "@/types";

export type AIState =
  | "idle"
  | "wander"
  | "combat"
  | "gather"
  | "rest"
  | "social"
  | "craft"
  | "flee";

export interface TraitWeights {
  combat: number;   // 0~1
  gather: number;   // 0~1
  social: number;   // 0~1
  craft: number;    // 0~1
  explore: number;  // 0~1
  rest: number;     // 0~1
  flee: number;     // 0~1
}

export interface TargetPreferences {
  resourceType?: Record<string, number>;
  monsterWeak?: boolean;
  preferLowHpAgent?: boolean;
}

export interface BehaviorThresholds {
  hpPercentToRest: number; // 0~1
  hpPercentToFlee: number; // 0~1
  mpPercentToRest: number; // 0~1
  socialRadius: number;    // tiles
  combatRadius: number;    // tiles
  gatherRadius: number;    // tiles
}

export interface BehaviorProfile {
  id: string;
  displayName: string;
  traits: TraitWeights;
  stateInertia: Partial<Record<AIState, number>>;
  targetPreferences?: TargetPreferences;
  thresholds: BehaviorThresholds;
  // 显式限制某些状态只能转移到指定状态（可选）
  allowedTransitions?: Partial<Record<AIState, AIState[]>>;
  // 特殊标签，用于简单关键词匹配
  tags?: string[];
}

export interface StateMachineContext {
  hpPercent: number;
  mpPercent: number;
  nearbyMonsters: { id: string; hpPercent: number; distance: number }[];
  nearbyResources: { id: string; type: string; distance: number }[];
  nearbyAgents: { id: string; distance: number }[];
  canCraft: boolean;
  currentState: AIState;
  goalKeywords?: string[];
}

export interface ScoredCandidate {
  state: AIState;
  action: PlanAction;
  score: number;
}
