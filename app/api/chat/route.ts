import { NextRequest, NextResponse } from "next/server";
import { fastClient, isFastMock, FAST_MODEL } from "@/lib/llm";
import { buildPersonaSystemPrompt } from "@/lib/persona";
import { buildChatPrompt } from "@/lib/prompt";
import { AgentState } from "@/types";
import { AGENT_BEHAVIOR_TABLE } from "@/data/behaviorTables";

function generateMockChat(self: AgentState): string {
  const profile = self.behaviorProfileId
    ? AGENT_BEHAVIOR_TABLE[self.behaviorProfileId]
    : undefined;

  const templates: string[] = [];

  if (profile) {
    if (profile.traits.combat >= 0.6) {
      templates.push("要不要比划比划？我觉得你的架势还不错。");
      templates.push("真正的决斗可不是闹着玩的。");
    }
    if (profile.traits.gather >= 0.6) {
      templates.push("我刚在那边发现了一些不错的材料。");
      templates.push("收集东西总能让我心情愉快。");
    }
    if (profile.traits.social >= 0.6) {
      templates.push("嘿，最近过得怎么样？");
      templates.push("和大家聊天是我最开心的事了！");
    } else if (profile.traits.social <= 0.3) {
      templates.push("……没什么事的话，我先走了。");
      templates.push("安静点比较好。");
    }
    if (profile.traits.craft >= 0.6) {
      templates.push("这个配方如果调整一下比例，效果应该会更好。");
      templates.push("我正在尝试一种新奇的炼金组合。");
    }
    if (profile.traits.explore >= 0.6) {
      templates.push("城堡东侧似乎有些不寻常的动静。");
      templates.push("探索未知总是令人兴奋，不是吗？");
    }
  }

  // Fallback universal templates
  templates.push("我觉得这瓶魔药还需要加一点苦艾草。");
  templates.push("你听说了吗？禁林边缘最近有奇怪的声音。");
  templates.push("变形术的诀窍在于集中注意力，毫不迟疑。");
  templates.push("哈哈！看我这个恶作剧！");
  templates.push("今晚的星空很适合观星占卜。");

  const pick = templates[Math.floor(Math.random() * templates.length)];
  return pick;
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { self, others, nearbyAgents, recentMemories, playerMessage } = body as {
      self: AgentState;
      others: AgentState[];
      nearbyAgents: AgentState[];
      recentMemories: string[];
      playerMessage?: string;
    };

    if (isFastMock()) {
      const content = generateMockChat(self);
      return NextResponse.json({ content, mock: true });
    }

    const { system, user } = buildChatPrompt(self, others, nearbyAgents, recentMemories, playerMessage);

    const completion = await fastClient!.chat.completions.create({
      model: FAST_MODEL,
      messages: [
        { role: "system", content: buildPersonaSystemPrompt(self) + "\n\n" + system },
        { role: "user", content: user },
      ],
      temperature: 0.9,
      max_tokens: 120,
    });

    const content = completion.choices[0]?.message?.content?.trim() || "……（沉默）";
    return NextResponse.json({ content, mock: false });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
