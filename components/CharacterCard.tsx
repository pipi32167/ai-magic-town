"use client";

import { AgentState } from "@/types";

interface CharacterCardProps {
  agent: AgentState;
  isFollowing?: boolean;
  onToggleFollow?: () => void;
}

export default function CharacterCard({ agent, isFollowing, onToggleFollow }: CharacterCardProps) {
  const colorHex = `#${agent.color.toString(16).padStart(6, "0")}`;

  const houseEmoji: Record<string, string> = {
    格兰芬多: "🦁",
    斯莱特林: "🐍",
    拉文克劳: "🦅",
    赫奇帕奇: "🦡",
    教职工: "🎓",
    幽灵: "👻",
  };

  const hpPct = Math.round((agent.stats.hp / agent.stats.maxHp) * 100);
  const mpPct = Math.round((agent.stats.mp / agent.stats.maxMp) * 100);

  return (
    <div className="p-4 bg-slate-900/80 border-t border-slate-800 overflow-y-auto max-h-[40vh]">
      <div className="flex items-center gap-3 mb-3">
        <span
          className="w-12 h-12 rounded-full border-2 border-white/20 shadow flex items-center justify-center text-xl"
          style={{ backgroundColor: colorHex }}
        >
          {houseEmoji[agent.house] || "🧙"}
        </span>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <div className="text-amber-100 font-semibold truncate">{agent.name}</div>
            <span className="px-1.5 py-0.5 rounded bg-amber-600/20 border border-amber-500/40 text-[10px] text-amber-200">
              Lv.{agent.level?.level || 1}
            </span>
          </div>
          <div className="text-xs text-slate-400">{agent.house}</div>
        </div>
        {onToggleFollow && (
          <button
            onClick={onToggleFollow}
            className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition ${
              isFollowing
                ? "bg-amber-600/20 border-amber-500/60 text-amber-300"
                : "bg-slate-800 border-slate-700 text-slate-300 hover:border-slate-500"
            }`}
            title={isFollowing ? "取消跟随" : "镜头跟随"}
          >
            {isFollowing ? "📷 跟随中" : "📷 跟随"}
          </button>
        )}
      </div>

      {/* Appearance */}
      {agent.appearance && (
        <div className="mb-3">
          <div className="text-[10px] text-slate-500 uppercase tracking-wide mb-1">外貌</div>
          <div className="text-xs text-slate-300 leading-snug">
            {agent.appearance.hairColor}，{agent.appearance.eyeColor}，体型{agent.appearance.build}，穿着{agent.appearance.clothingStyle}，{agent.appearance.distinctiveFeature}。
          </div>
        </div>
      )}

      {/* Talents */}
      {agent.talents && agent.talents.length > 0 && (
        <div className="mb-3">
          <div className="text-[10px] text-slate-500 uppercase tracking-wide mb-1">天赋</div>
          <div className="flex flex-wrap gap-1">
            {agent.talents.map((t) => (
              <span
                key={t.id}
                className="px-2 py-0.5 rounded bg-amber-900/30 border border-amber-500/40 text-xs text-amber-200"
                title={t.description}
              >
                🏷 {t.name}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Bars */}
      <div className="space-y-2 mb-3">
        <Bar label="HP" value={agent.stats.hp} max={agent.stats.maxHp} pct={hpPct} color="bg-red-500" />
        <Bar label="MP" value={agent.stats.mp} max={agent.stats.maxMp} pct={mpPct} color="bg-blue-500" />
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-2 mb-3">
        <StatBox label="智力" value={agent.stats.int} />
        <StatBox label="武力" value={agent.stats.str} />
        <StatBox label="体力" value={agent.stats.vit} />
      </div>

      {/* Equipment */}
      <div className="mb-3">
        <div className="text-[10px] text-slate-500 uppercase tracking-wide mb-1">装备</div>
        <div className="flex gap-2 text-xs">
          <EquipSlot label="武器" item={agent.equipment?.weapon} />
          <EquipSlot label="护甲" item={agent.equipment?.armor} />
          <EquipSlot label="饰品" item={agent.equipment?.accessory} />
        </div>
      </div>

      {/* Life skills */}
      <div className="mb-3">
        <div className="text-[10px] text-slate-500 uppercase tracking-wide mb-1">生活技能</div>
        <div className="flex gap-2 text-xs text-slate-300">
          <span className="px-2 py-0.5 rounded bg-slate-800 border border-slate-700">采集 {agent.lifeSkills?.gathering || 0}</span>
          <span className="px-2 py-0.5 rounded bg-slate-800 border border-slate-700">制造 {agent.lifeSkills?.crafting || 0}</span>
          <span className="px-2 py-0.5 rounded bg-slate-800 border border-slate-700">炼金 {agent.lifeSkills?.alchemy || 0}</span>
        </div>
      </div>

      {/* Inventory */}
      <div className="mb-3">
        <div className="text-[10px] text-slate-500 uppercase tracking-wide mb-1">背包 · {agent.inventory?.gold || 0} G</div>
        <div className="flex flex-wrap gap-1">
          {(agent.inventory?.items || []).length === 0 && (
            <span className="text-xs text-slate-500">空</span>
          )}
          {(agent.inventory?.items || []).slice(0, 6).map((it, idx) => (
            <span key={idx} className="px-2 py-0.5 rounded bg-slate-800 border border-slate-700 text-xs text-slate-300">
              {it.name}{it.stackable && it.quantity > 1 ? ` x${it.quantity}` : ""}
            </span>
          ))}
        </div>
      </div>

      <div className="space-y-2.5 text-sm">
        <div>
          <div className="text-xs text-slate-500 uppercase tracking-wide mb-0.5">性格</div>
          <div className="text-slate-200 leading-snug">{agent.personality}</div>
        </div>
        <div>
          <div className="text-xs text-slate-500 uppercase tracking-wide mb-0.5">目标</div>
          <div className="text-amber-200/90 leading-snug">{agent.goal}</div>
        </div>
        <div className="flex items-center gap-2">
          <div className="text-xs text-slate-500 uppercase tracking-wide shrink-0">当前状态</div>
          <StatusChip action={agent.currentAction} isChatting={agent.isChatting} chatPartnerId={agent.chatPartnerId} />
        </div>
        <div className="flex items-center gap-2">
          <div className="text-xs text-slate-500 uppercase tracking-wide shrink-0">心情</div>
          <span className="px-2 py-0.5 rounded-full bg-slate-800 border border-slate-700 text-xs text-slate-300">
            {agent.mood || "平静"}
          </span>
        </div>
      </div>
    </div>
  );
}

function Bar({ label, value, max, pct, color }: { label: string; value: number; max: number; pct: number; color: string }) {
  return (
    <div>
      <div className="flex justify-between text-[10px] text-slate-400 mb-0.5">
        <span>{label}</span>
        <span>{Math.round(value)} / {max}</span>
      </div>
      <div className="h-2 bg-slate-800 rounded-full overflow-hidden border border-slate-700">
        <div className={`h-full ${color}`} style={{ width: `${Math.max(0, Math.min(100, pct))}%` }} />
      </div>
    </div>
  );
}

function StatBox({ label, value }: { label: string; value: number }) {
  return (
    <div className="text-center px-2 py-1 rounded bg-slate-800/60 border border-slate-800">
      <div className="text-[10px] text-slate-500">{label}</div>
      <div className="text-sm font-semibold text-slate-200">{value}</div>
    </div>
  );
}

function EquipSlot({ label, item }: { label: string; item?: { name: string } | null }) {
  return (
    <div className="flex-1 text-center px-2 py-1 rounded bg-slate-800/60 border border-slate-800">
      <div className="text-[10px] text-slate-500">{label}</div>
      <div className="text-xs text-slate-300 truncate">{item ? item.name : "—"}</div>
    </div>
  );
}

function StatusChip({
  action,
  isChatting,
  chatPartnerId,
}: {
  action: AgentState["currentAction"];
  isChatting: boolean;
  chatPartnerId: string | null;
}) {
  let label = "无所事事";
  let colorClass = "bg-slate-800 border-slate-700 text-slate-300";

  if (isChatting) {
    label = `正在与 ${chatPartnerId || "某人"} 交谈`;
    colorClass = "bg-amber-700/20 border-amber-500/40 text-amber-200";
  } else if (action) {
    switch (action.type) {
      case "move":
        label = `前往 ${action.targetZoneId || "某地"}`;
        colorClass = "bg-blue-700/20 border-blue-500/40 text-blue-200";
        break;
      case "chat":
        label = `想找 ${action.targetAgentId} 聊天`;
        colorClass = "bg-amber-700/20 border-amber-500/40 text-amber-200";
        break;
      case "wait":
        label = "正在休息或思考";
        colorClass = "bg-emerald-700/20 border-emerald-500/40 text-emerald-200";
        break;
      case "wander":
        label = "在附近闲逛";
        colorClass = "bg-purple-700/20 border-purple-500/40 text-purple-200";
        break;
      case "gather":
        label = "正在采集";
        colorClass = "bg-green-700/20 border-green-500/40 text-green-200";
        break;
      case "combat":
        label = "战斗中";
        colorClass = "bg-red-700/20 border-red-500/40 text-red-200";
        break;
      case "craft":
        label = "正在制作";
        colorClass = "bg-cyan-700/20 border-cyan-500/40 text-cyan-200";
        break;
      case "rest":
        label = "正在冥想恢复";
        colorClass = "bg-teal-700/20 border-teal-500/40 text-teal-200";
        break;
      default:
        label = "忙碌中";
    }
  }

  return (
    <span className={`px-2 py-0.5 rounded-full border text-xs ${colorClass}`}>
      {label}
    </span>
  );
}
