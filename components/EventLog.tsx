"use client";

import { useRef, useEffect } from "react";

interface EventLogProps {
  events: string[];
}

function getEventDotColor(event: string): string {
  if (event.includes("说") || event.includes("聊") || event.includes("对")) {
    return "bg-amber-400";
  }
  if (event.includes("前往") || event.includes("移动")) {
    return "bg-blue-400";
  }
  if (event.includes("闲逛") || event.includes("冥想")) {
    return "bg-emerald-400";
  }
  if (event.includes("击败") || event.includes("战斗") || event.includes("击杀") || event.includes("伤害") || event.includes("昏迷")) {
    return "bg-red-400";
  }
  if (event.includes("采集") || event.includes("采到") || event.includes("收集")) {
    return "bg-green-400";
  }
  if (event.includes("制作") || event.includes("升级") || event.includes("升到")) {
    return "bg-cyan-400";
  }
  return "bg-slate-400";
}

export default function EventLog({ events }: EventLogProps) {
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [events]);

  return (
    <div className="flex-1 flex flex-col min-h-0 border-b border-slate-800">
      <div className="px-4 py-2 bg-slate-900/80 text-amber-200 text-sm font-semibold border-b border-slate-800 flex items-center gap-2">
        <span>📜</span>
        <span>世界事件</span>
      </div>
      <div
        ref={scrollRef}
        className="flex-1 overflow-y-auto px-4 py-3 space-y-3 bg-slate-950/30"
      >
        {events.length === 0 && (
          <div className="flex flex-col items-center justify-center h-full text-slate-500">
            <div className="text-2xl mb-1">🌙</div>
            <div className="text-xs italic">小镇一片宁静，等待故事发生……</div>
          </div>
        )}
        {events.map((ev, idx) => (
          <div key={idx} className="flex items-start gap-3">
            <div className="mt-1.5 w-2 h-2 rounded-full shrink-0 shadow-sm" style={{ backgroundColor: 'transparent' }}>
              <div className={`w-2 h-2 rounded-full ${getEventDotColor(ev)}`} />
            </div>
            <div className="text-xs text-slate-300 leading-relaxed">
              {ev}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
