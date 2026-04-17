"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { mapData as fallbackMapData } from "@/data/map";
import { createAgentState, getRecentMemories } from "@/engine/Agent";
import { initWorld, tick, triggerAgentChat, setAgentPlan } from "@/engine/GameLoop";
import { generateMapData } from "@/lib/mapGenerator";
import { generateCharacters } from "@/lib/characterGenerator";
import GameCanvas from "@/components/GameCanvas";
import ChatPanel from "@/components/ChatPanel";
import EventLog from "@/components/EventLog";
import CharacterCard from "@/components/CharacterCard";
import StartScreen from "@/components/StartScreen";
import { AgentState, MapData, PlanAction, WorldState, Monster, ResourceNode } from "@/types";
import { migrateAgentToRPG } from "@/engine/Agent";
import { createItem } from "@/engine/Items";

const REFLECT_INTERVAL = 300; // ticks (~5 min if 1s each)

type PlayerChat = { speaker: "player" | "agent"; content: string };

function createNewWorld(): {
  world: WorldState;
  playerChats: Record<string, PlayerChat[]>;
  mapData: MapData;
} {
  const map = generateMapData();
  const configs = generateCharacters(20);
  const validSpawns: { x: number; y: number }[] = [];
  for (let y = 1; y < map.height - 1; y++) {
    for (let x = 1; x < map.width - 1; x++) {
      if (map.layers.objmap[y][x] === 0) {
        validSpawns.push({ x, y });
      }
    }
  }
  const shuffled = validSpawns.sort(() => Math.random() - 0.5);
  const agents = configs.map((cfg, idx) => {
    const spawn = shuffled[idx % shuffled.length];
    return createAgentState(cfg, spawn.x, spawn.y);
  });

  const monsters = generateMonsters(map);
  const resources = generateResources(map);
  return { world: initWorld(agents, monsters, resources), playerChats: {}, mapData: map };
}

function generateMonsters(map: MapData): Monster[] {
  const monsterZones = map.zones.filter((z) => z.name.includes("荒原") || z.name.includes("荒野") || z.name.includes("废墟") || z.id.includes("wild") || z.id.includes("ruin") || z.id.includes("monster"));
  const zones = monsterZones.length ? monsterZones : map.zones.slice(-2);
  const monsters: Monster[] = [];
  const names = ["史莱姆", "哥布林", "野狼", "骷髅兵", "蝙蝠"];
  const profiles = ["beast_aggressive", "beast_territorial", "beast_passive", "beast_social"];
  for (let i = 0; i < 12; i++) {
    const zone = zones[Math.floor(Math.random() * zones.length)];
    let x = 0, y = 0, attempts = 0;
    do {
      x = Math.floor(zone.x + Math.random() * zone.w);
      y = Math.floor(zone.y + Math.random() * zone.h);
      attempts++;
    } while ((map.layers.objmap[y]?.[x] === 1) && attempts < 20);
    const name = names[Math.floor(Math.random() * names.length)];
    const profile = profiles[Math.floor(Math.random() * profiles.length)];
    const maxHp = 30 + Math.floor(Math.random() * 30);
    monsters.push({
      id: `monster-${i}`,
      name,
      x,
      y,
      hp: maxHp,
      maxHp,
      atk: 5 + Math.floor(Math.random() * 6),
      expReward: 15 + Math.floor(Math.random() * 15),
      lootTable: [
        { itemId: "potion-small", chance: 0.3 },
        { itemId: "ore", chance: 0.2 },
      ],
      behaviorProfileId: profile,
      spawnX: x,
      spawnY: y,
      patrolRadius: profile === "beast_territorial" ? 6 : profile === "beast_passive" ? 8 : 12,
    });
  }
  return monsters;
}

function generateResources(map: MapData): ResourceNode[] {
  const gatherZones = map.zones.filter((z) => z.name.includes("林") || z.name.includes("矿") || z.name.includes("农场") || z.id.includes("grove") || z.id.includes("mine") || z.id.includes("farm"));
  const zones = gatherZones.length ? gatherZones : map.zones.slice(0, 3);
  const resources: ResourceNode[] = [];
  const types: ResourceNode["type"][] = ["herb", "ore", "wood", "crystal"];
  for (let i = 0; i < 35; i++) {
    const zone = zones[Math.floor(Math.random() * zones.length)];
    let x = 0, y = 0, attempts = 0;
    do {
      x = Math.floor(zone.x + Math.random() * zone.w);
      y = Math.floor(zone.y + Math.random() * zone.h);
      attempts++;
    } while ((map.layers.objmap[y]?.[x] === 1) && attempts < 20);
    resources.push({
      id: `resource-${i}`,
      type: types[Math.floor(Math.random() * types.length)],
      x,
      y,
      quantity: 3 + Math.floor(Math.random() * 3),
      respawnAt: 0,
    });
  }
  return resources;
}

export default function Home() {
  const [world, setWorld] = useState<WorldState>(() => initWorld([]));
  const [selectedAgentId, setSelectedAgentId] = useState<string | null>(null);
  const [followAgentId, setFollowAgentId] = useState<string | null>(null);
  const [playerChats, setPlayerChats] = useState<Record<string, PlayerChat[]>>({});
  const [loadingAgentId, setLoadingAgentId] = useState<string | null>(null);
  const [currentMap, setCurrentMap] = useState<MapData | null>(null);

  const [sessionId, setSessionId] = useState<string | null>(null);
  const [sessionName, setSessionName] = useState<string>("");
  const [showStartScreen, setShowStartScreen] = useState(true);

  const worldRef = useRef(world);
  worldRef.current = world;
  const playerChatsRef = useRef(playerChats);
  playerChatsRef.current = playerChats;
  const currentMapRef = useRef(currentMap);
  currentMapRef.current = currentMap;

  // Game tick loop
  useEffect(() => {
    const interval = setInterval(() => {
      setWorld((prev) => {
        const now = Date.now();
        const map = currentMapRef.current ?? fallbackMapData;
        const newEvents = tick(prev, map, now);
        const next = { ...prev, eventLog: [...prev.eventLog, ...newEvents] };
        if (next.eventLog.length > 100) {
          next.eventLog = next.eventLog.slice(-100);
        }
        return next;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  // AI planning loop
  const planLoopRunningRef = useRef(false);
  useEffect(() => {
    const tickFn = async () => {
      if (planLoopRunningRef.current) return;
      planLoopRunningRef.current = true;
      try {
        const current = worldRef.current;
        if (!current.paused && current.agents.length > 0) {
          const nowSec = Math.floor(Date.now() / 1000);
          const agentsNeedPlan = current.agents.filter(
            (a) => !a.currentAction || nowSec - a.lastPlanTime > 30
          );
          const map = currentMapRef.current ?? fallbackMapData;
          for (const agent of agentsNeedPlan.slice(0, 2)) {
            await fetchPlan(agent, current, map);
          }
        }
      } finally {
        planLoopRunningRef.current = false;
      }
      setTimeout(tickFn, 5000);
    };
    const timeout = setTimeout(tickFn, 5000);
    return () => clearTimeout(timeout);
  }, []);

  // Chat initiation loop
  const chatLoopRunningRef = useRef(false);
  useEffect(() => {
    const tickFn = async () => {
      if (chatLoopRunningRef.current) return;
      chatLoopRunningRef.current = true;
      try {
        const current = worldRef.current;
        if (!current.paused && current.agents.length > 0) {
          const processingPairs = new Set<string>();
          const map = currentMapRef.current ?? fallbackMapData;
          for (const agent of current.agents) {
            if (
              agent.currentAction?.type === "chat" &&
              agent.chatPartnerId &&
              !agent.isChatting
            ) {
              const partner = current.agents.find((a) => a.id === agent.chatPartnerId);
              if (!partner || partner.isChatting) continue;
              const pairKey = [agent.id, partner.id].sort().join("-");
              if (processingPairs.has(pairKey)) continue;
              const dist = Math.hypot(agent.x - partner.x, agent.y - partner.y);
              if (dist <= 2.5) {
                processingPairs.add(pairKey);
                await fetchAgentChat(agent, partner, current, map);
              }
            }
          }
        }
      } finally {
        chatLoopRunningRef.current = false;
      }
      setTimeout(tickFn, 3000);
    };
    const timeout = setTimeout(tickFn, 3000);
    return () => clearTimeout(timeout);
  }, []);

  // Reflection loop
  useEffect(() => {
    const interval = setInterval(async () => {
      const current = worldRef.current;
      if (current.paused || current.agents.length === 0) return;
      if (current.tickCount % REFLECT_INTERVAL !== 0) return;

      for (const agent of current.agents) {
        const memories = agent.memories.slice(-10);
        if (memories.length < 3) continue;
        try {
          const res = await fetch("/api/reflect", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              self: agent,
              memories,
            }),
          });
          const data = await res.json();
          if (data.reflection) {
            setWorld((prev) => {
              const next = { ...prev };
              const a = next.agents.find((x) => x.id === agent.id);
              if (a) {
                a.memories.push({
                  id: `${a.id}-reflect-${Date.now()}`,
                  timestamp: Date.now(),
                  type: "reflection",
                  content: data.reflection,
                  importance: 7,
                });
              }
              return next;
            });
          }
        } catch {
          // ignore
        }
      }
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  // Auto-save loop
  useEffect(() => {
    if (!sessionId || showStartScreen) return;
    const interval = setInterval(() => {
      saveSession();
    }, 10000);
    return () => clearInterval(interval);
  }, [sessionId, showStartScreen]);

  async function saveSession() {
    if (!sessionId) return;
    const payload = {
      world: worldRef.current,
      playerChats: playerChatsRef.current,
      mapData: currentMapRef.current ?? fallbackMapData,
    };
    try {
      await fetch(`/api/sessions/${sessionId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ data: payload }),
      });
    } catch {
      // ignore auto-save failures
    }
  }

  async function handleNewSession() {
    const { world: newWorld, playerChats: newChats, mapData: newMap } = createNewWorld();
    setWorld(newWorld);
    setPlayerChats(newChats);
    setCurrentMap(newMap);
    worldRef.current = newWorld;
    playerChatsRef.current = newChats;
    currentMapRef.current = newMap;

    const name = `旅程 ${new Date().toLocaleString("zh-CN")}`;
    const res = await fetch("/api/sessions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, data: { world: newWorld, playerChats: newChats, mapData: newMap } }),
    });
    const data = await res.json();
    setSessionId(data.id);
    setSessionName(data.name || name);
    setShowStartScreen(false);
  }

  async function handleResumeSession(id: string) {
    const res = await fetch(`/api/sessions/${id}`);
    const data = await res.json();
    if (data.data) {
      const loadedWorld: WorldState = data.data.world || initWorld([]);
      // Migrate old agents without RPG data
      for (const agent of loadedWorld.agents) {
        migrateAgentToRPG(agent);
      }
      if (!loadedWorld.monsters) loadedWorld.monsters = [];
      if (!loadedWorld.resources) loadedWorld.resources = [];
      if (!loadedWorld.combatLogs) loadedWorld.combatLogs = [];
      setWorld(loadedWorld);
      setPlayerChats(data.data.playerChats || {});
      setCurrentMap(data.data.mapData || fallbackMapData);
      worldRef.current = loadedWorld;
      playerChatsRef.current = data.data.playerChats || {};
      currentMapRef.current = data.data.mapData || fallbackMapData;
    }
    setSessionId(id);
    setSessionName(data.name);
    setShowStartScreen(false);
  }

  async function handleDeleteSession(id: string) {
    await fetch(`/api/sessions/${id}`, { method: "DELETE" });
  }

  async function fetchPlan(agent: AgentState, current: WorldState, map: MapData) {
    try {
      const others = current.agents.filter((a) => a.id !== agent.id);
      const nearbyMonsters = current.monsters.filter((m) => Math.hypot(m.x - agent.x, m.y - agent.y) < 10 && m.hp > 0);
      const nearbyResources = current.resources.filter((r) => Math.hypot(r.x - agent.x, r.y - agent.y) < 10 && r.quantity > 0);
      const res = await fetch("/api/plan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          self: agent,
          zones: map.zones,
          others,
          recentMemories: getRecentMemories(agent, 5),
          monsters: nearbyMonsters,
          resources: nearbyResources,
        }),
      });
      const data = await res.json();
      if (data.plan) {
        setWorld((prev) => {
          const next = { ...prev };
          const a = next.agents.find((x) => x.id === agent.id);
          if (a) setAgentPlan(a, data.plan as PlanAction, Math.floor(Date.now() / 1000));
          return next;
        });
      }
    } catch {
      // ignore
    }
  }

  const pendingAgentChats = useRef<Set<string>>(new Set());

  async function fetchAgentChat(a: AgentState, b: AgentState, current: WorldState, map: MapData) {
    const key = [a.id, b.id].sort().join("-");
    if (pendingAgentChats.current.has(key)) return;
    pendingAgentChats.current.add(key);
    try {
      const others = current.agents.filter((x) => x.id !== a.id);
      const nearby = [b];
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          self: a,
          others,
          nearbyAgents: nearby,
          recentMemories: getRecentMemories(a, 5),
        }),
      });
      const data = await res.json();
      if (data.content) {
        setWorld((prev) => {
          const aa = prev.agents.find((x) => x.id === a.id)!;
          const bb = prev.agents.find((x) => x.id === b.id)!;
          const event = triggerAgentChat(aa, bb, data.content, Math.floor(Date.now() / 1000));
          return { ...prev, eventLog: [...prev.eventLog, event].slice(-100) };
        });
      }
    } catch {
      // ignore
    } finally {
      pendingAgentChats.current.delete(key);
    }
  }

  async function handlePlayerSend(message: string) {
    if (!selectedAgentId) return;
    const agent = world.agents.find((a) => a.id === selectedAgentId);
    if (!agent) return;

    setPlayerChats((prev) => ({
      ...prev,
      [selectedAgentId]: [...(prev[selectedAgentId] || []), { speaker: "player", content: message }],
    }));
    setLoadingAgentId(selectedAgentId);

    try {
      const others = world.agents.filter((a) => a.id !== agent.id);
      const nearby = world.agents.filter(
        (a) => a.id !== agent.id && Math.hypot(a.x - agent.x, a.y - agent.y) < 5
      );
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          self: agent,
          others,
          nearbyAgents: nearby,
          recentMemories: getRecentMemories(agent, 5),
          playerMessage: message,
        }),
      });
      const data = await res.json();
      const reply = data.content || "……（沉默）";
      setPlayerChats((prev) => ({
        ...prev,
        [selectedAgentId]: [...(prev[selectedAgentId] || []), { speaker: "agent", content: reply }],
      }));

      // Add to agent memory
      setWorld((prev) => {
        const next = { ...prev };
        const a = next.agents.find((x) => x.id === agent.id);
        if (a) {
          a.memories.push({
            id: `${a.id}-player-${Date.now()}`,
            timestamp: Date.now(),
            type: "conversation",
            content: `游客问你：${message}，你回答：${reply}`,
            importance: 6,
          });
        }
        return next;
      });
    } finally {
      setLoadingAgentId(null);
      await saveSession();
    }
  }

  const selectedAgent = useMemo(
    () => world.agents.find((a) => a.id === selectedAgentId) || null,
    [world.agents, selectedAgentId]
  );

  if (showStartScreen) {
    return (
      <StartScreen
        onNewSession={handleNewSession}
        onResumeSession={handleResumeSession}
        onDeleteSession={handleDeleteSession}
      />
    );
  }

  if (!currentMap) {
    return (
      <div className="h-screen w-screen flex items-center justify-center bg-slate-950 text-slate-100">
        <div className="text-amber-200">正在加载世界……</div>
      </div>
    );
  }

  return (
    <main className="h-screen w-screen flex overflow-hidden bg-slate-950 text-slate-100">
      <div className="flex-1 relative">
        <GameCanvas
          mapData={currentMap}
          world={world}
          selectedAgentId={selectedAgentId}
          onSelectAgent={(id) => {
            setSelectedAgentId(id);
            setFollowAgentId(id);
          }}
          followAgentId={followAgentId}
        />
        {selectedAgent && (
          <ChatPanel
            agent={selectedAgent}
            messages={playerChats[selectedAgent.id] || []}
            onSend={handlePlayerSend}
            onClose={() => setSelectedAgentId(null)}
          />
        )}
      </div>

      <aside className="w-80 flex flex-col bg-slate-900/90 border-l border-slate-800 backdrop-blur">
        <div className="px-4 py-3 border-b border-slate-800 flex items-center justify-between bg-gradient-to-r from-slate-900 to-slate-800">
          <div className="flex items-center gap-3">
            <h1 className="font-bold text-lg tracking-wide bg-gradient-to-r from-amber-300 to-amber-500 bg-clip-text text-transparent">
              魔法小镇
            </h1>
            {sessionName && (
              <span className="text-xs text-slate-500 truncate max-w-[8rem]">{sessionName}</span>
            )}
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setShowStartScreen(true)}
              className="px-2 py-1 text-xs rounded-md bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-300 transition"
              title="返回主菜单"
            >
              菜单
            </button>
            <button
              onClick={() => setWorld((prev) => ({ ...prev, paused: !prev.paused }))}
              className="w-8 h-8 flex items-center justify-center rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs transition"
              title={world.paused ? "继续" : "暂停"}
            >
              {world.paused ? "▶" : "⏸"}
            </button>
            <select
              value={world.speed}
              onChange={(e) => setWorld((prev) => ({ ...prev, speed: Number(e.target.value) }))}
              className="h-8 px-2 text-xs rounded-lg bg-slate-800 border border-slate-700 focus:outline-none focus:border-amber-500/60"
            >
              <option value={1}>1x</option>
              <option value={2}>2x</option>
              <option value={4}>4x</option>
              <option value={10}>10x</option>
            </select>
          </div>
        </div>

        <EventLog events={world.eventLog} />

        <div className="px-4 py-2 bg-slate-900/80 text-amber-200 text-sm font-semibold border-b border-slate-800 flex items-center gap-2">
          <span>🧙</span>
          <span>居民</span>
        </div>
        <div className="flex-1 overflow-y-auto px-2 py-2 space-y-1">
          {world.agents.map((agent) => {
            const colorHex = `#${agent.color.toString(16).padStart(6, "0")}`;
            const isSelected = selectedAgentId === agent.id;
            return (
              <button
                key={agent.id}
                onClick={() => setSelectedAgentId(agent.id)}
                className={`w-full text-left px-3 py-2 rounded-lg border text-sm flex items-center gap-3 transition ${
                  isSelected
                    ? "bg-amber-900/30 border-amber-500/50"
                    : "bg-slate-900/60 border-slate-800 hover:border-slate-600"
                }`}
              >
                <span
                  className="w-6 h-6 rounded-full border border-white/20 shadow-sm shrink-0"
                  style={{ backgroundColor: colorHex }}
                />
                <div className="flex-1 flex items-center justify-between">
                  <span className="font-medium text-slate-200">{agent.name}</span>
                  <span className="text-xs text-slate-500">{agent.house}</span>
                </div>
              </button>
            );
          })}
        </div>

        {selectedAgent ? (
          <CharacterCard
            agent={selectedAgent}
            isFollowing={followAgentId === selectedAgent.id}
            onToggleFollow={() =>
              setFollowAgentId((prev) => (prev === selectedAgent.id ? null : selectedAgent.id))
            }
          />
        ) : (
          <div className="p-4 text-sm text-slate-500 border-t border-slate-800">
            点击地图上的角色或右侧列表查看详情并聊天。
          </div>
        )}

        {loadingAgentId && (
          <div className="px-4 py-2 text-xs text-amber-300 bg-slate-950/60 border-t border-slate-800">
            正在召唤 {world.agents.find((a) => a.id === loadingAgentId)?.name} 的回应……
          </div>
        )}
      </aside>
    </main>
  );
}
