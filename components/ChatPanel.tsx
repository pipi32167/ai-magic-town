"use client";

import { useState, useRef, useEffect } from "react";
import { AgentState } from "@/types";

interface ChatPanelProps {
  agent: AgentState;
  messages: { speaker: "player" | "agent"; content: string }[];
  onSend: (message: string) => void;
  onClose: () => void;
}

export default function ChatPanel({ agent, messages, onSend, onClose }: ChatPanelProps) {
  const [input, setInput] = useState("");
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  const handleSend = () => {
    if (!input.trim()) return;
    onSend(input.trim());
    setInput("");
  };

  const colorHex = `#${agent.color.toString(16).padStart(6, "0")}`;

  return (
    <div className="absolute bottom-4 left-4 w-96 bg-slate-900/95 border border-amber-500/30 rounded-2xl shadow-2xl backdrop-blur flex flex-col overflow-hidden">
      <div className="flex items-center justify-between px-4 py-3 bg-gradient-to-r from-slate-800 to-slate-900 border-b border-amber-500/20">
        <div className="flex items-center gap-2.5">
          <span
            className="inline-block w-3 h-3 rounded-full border border-white/30"
            style={{ backgroundColor: colorHex }}
          />
          <span className="font-semibold text-amber-100">{agent.name}</span>
          <span className="text-xs text-slate-400">({agent.house})</span>
        </div>
        <button
          onClick={onClose}
          className="text-slate-400 hover:text-amber-200 transition"
          aria-label="close"
        >
          ✕
        </button>
      </div>
      <div ref={scrollRef} className="h-64 overflow-y-auto px-4 py-3 space-y-3">
        {messages.length === 0 && (
          <div className="text-sm text-slate-400 italic text-center py-6">
            你对 {agent.name} 说点什么吧……
          </div>
        )}
        {messages.map((m, idx) => (
          <div
            key={idx}
            className={`flex ${m.speaker === "player" ? "justify-end" : "justify-start"}`}
          >
            <span
              className={`inline-block px-3.5 py-2 rounded-2xl max-w-[85%] text-sm shadow-sm ${
                m.speaker === "player"
                  ? "bg-gradient-to-br from-amber-600 to-amber-700 text-white rounded-br-md border border-amber-500/30"
                  : "bg-slate-800 text-slate-100 rounded-bl-md border border-slate-700"
              }`}
            >
              {m.content}
            </span>
          </div>
        ))}
      </div>
      <div className="px-3 py-3 bg-slate-950/50 border-t border-amber-500/10 flex gap-2">
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && handleSend()}
          placeholder="输入消息…"
          className="flex-1 px-3 py-2 bg-slate-900 text-slate-100 text-sm rounded-xl border border-slate-700 focus:outline-none focus:border-amber-500/60 placeholder:text-slate-500"
        />
        <button
          onClick={handleSend}
          className="px-4 py-2 bg-amber-600 hover:bg-amber-500 text-white text-sm font-medium rounded-xl transition shadow"
        >
          发送
        </button>
      </div>
    </div>
  );
}
