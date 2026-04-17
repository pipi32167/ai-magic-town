"use client";

import { useEffect, useState } from "react";

interface SessionMeta {
  id: string;
  name: string;
  created_at: number;
  updated_at: number;
}

interface StartScreenProps {
  onNewSession: () => void;
  onResumeSession: (id: string) => void;
  onDeleteSession: (id: string) => void;
}

export default function StartScreen({
  onNewSession,
  onResumeSession,
  onDeleteSession,
}: StartScreenProps) {
  const [sessions, setSessions] = useState<SessionMeta[]>([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    let mounted = true;
    fetch("/api/sessions")
      .then((res) => res.json())
      .then((data) => {
        if (mounted) {
          setSessions(data.sessions || []);
          setLoading(false);
        }
      })
      .catch(() => {
        if (mounted) setLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, []);

  const handleNew = async () => {
    setCreating(true);
    await onNewSession();
    setCreating(false);
  };

  const handleDelete = async (id: string) => {
    if (!confirm("确定要删除这个存档吗？此操作不可撤销。")) return;
    await onDeleteSession(id);
    setSessions((prev) => prev.filter((s) => s.id !== id));
  };

  return (
    <div className="min-h-screen w-full flex items-center justify-center bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950 text-slate-100 px-6">
      <div className="w-full max-w-2xl">
        <div className="text-center mb-10">
          <h1 className="text-4xl md:text-5xl font-extrabold tracking-tight bg-gradient-to-r from-amber-300 via-amber-400 to-amber-300 bg-clip-text text-transparent mb-3">
            魔法小镇
          </h1>
          <p className="text-slate-400 text-sm md:text-base">
            一个哈利波特风格的 AI 多智能体模拟世界
          </p>
        </div>

        <div className="bg-slate-900/80 border border-slate-800 rounded-2xl shadow-2xl backdrop-blur p-6 md:p-8">
          <button
            onClick={handleNew}
            disabled={creating}
            className="w-full py-4 rounded-xl bg-gradient-to-r from-amber-600 to-amber-500 hover:from-amber-500 hover:to-amber-400 text-white font-semibold text-lg shadow-lg transition disabled:opacity-60 disabled:cursor-not-allowed"
          >
            {creating ? "正在创建新世界……" : "✨ 开始新旅程"}
          </button>

          <div className="mt-8">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-sm font-semibold text-amber-200 uppercase tracking-wide">
                继续之前的旅程
              </h2>
              {loading && (
                <span className="text-xs text-slate-500">加载中…</span>
              )}
            </div>

            {loading ? (
              <div className="space-y-3">
                {[1, 2].map((i) => (
                  <div
                    key={i}
                    className="h-16 rounded-xl bg-slate-800/60 animate-pulse"
                  />
                ))}
              </div>
            ) : sessions.length === 0 ? (
              <div className="text-center py-8 text-slate-500 text-sm border border-dashed border-slate-800 rounded-xl">
                暂无保存的旅程
              </div>
            ) : (
              <div className="space-y-3 max-h-80 overflow-y-auto pr-1">
                {sessions.map((s) => (
                  <div
                    key={s.id}
                    className="flex items-center justify-between px-4 py-3 rounded-xl bg-slate-950/50 border border-slate-800 hover:border-amber-500/40 transition"
                  >
                    <div className="min-w-0">
                      <div className="font-medium text-slate-200 truncate">
                        {s.name}
                      </div>
                      <div className="text-xs text-slate-500 mt-0.5">
                        上次游玩：{new Date(s.updated_at).toLocaleString("zh-CN")}
                      </div>
                    </div>
                    <div className="flex items-center gap-2 ml-4 shrink-0">
                      <button
                        onClick={() => onResumeSession(s.id)}
                        className="px-3 py-1.5 text-sm rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 transition"
                      >
                        继续
                      </button>
                      <button
                        onClick={() => handleDelete(s.id)}
                        className="px-3 py-1.5 text-sm rounded-lg bg-red-900/30 hover:bg-red-900/50 border border-red-900/40 text-red-200 transition"
                      >
                        删除
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="text-center mt-6 text-xs text-slate-600">
          游戏中每 10 秒自动保存
        </div>
      </div>
    </div>
  );
}
