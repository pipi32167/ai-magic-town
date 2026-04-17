import { NextRequest, NextResponse } from "next/server";
import { slowClient, isSlowMock, SLOW_MODEL } from "@/lib/llm";
import { buildPersonaSystemPrompt } from "@/lib/persona";
import { buildReflectPrompt } from "@/lib/prompt";
import { AgentState } from "@/types";
import { AGENT_BEHAVIOR_TABLE } from "@/data/behaviorTables";

function generateMockReflection(self: AgentState, memories: string[]): string {
  const profile = self.behaviorProfileId
    ? AGENT_BEHAVIOR_TABLE[self.behaviorProfileId]
    : undefined;

  const templates: string[] = [];

  if (memories.length > 0) {
    const last = memories[memories.length - 1];
    templates.push(`回想起${last.slice(0, 20)}，我觉得这一切正在悄然改变我。`);
    templates.push(`${last.slice(0, 16)}……这让我不禁陷入沉思。`);
  }

  if (profile) {
    if (profile.traits.combat >= 0.7) {
      templates.push("只有不断战斗，我才能真正变得更强。");
      templates.push("敌人不会等我准备好，所以我必须时刻警惕。");
    }
    if (profile.traits.gather >= 0.7) {
      templates.push("我发现采集资源的过程本身就很治愈。");
      templates.push("这个世界充满了值得收集的宝藏。");
    }
    if (profile.traits.social >= 0.7) {
      templates.push("人与人之间的联系，才是最珍贵的魔法。");
      templates.push("和大家在一起，哪怕只是闲聊也让我感到温暖。");
    } else if (profile.traits.social <= 0.2) {
      templates.push("独处让我更清楚自己真正想要什么。");
      templates.push("人群的喧嚣反而让我心神不宁。");
    }
    if (profile.traits.craft >= 0.7) {
      templates.push("每当手上有材料，我就忍不住想创造出些什么。");
      templates.push("炼金与制造的乐趣，在于把平凡变为神奇。");
    }
    if (profile.traits.explore >= 0.7) {
      templates.push("远方的未知总是吸引着我不断前行。");
      templates.push("熟悉的角落已经无法满足我的好奇心了。");
    }
  }

  // Fallback universal templates
  templates.push("时间过得真快，我应该更专注于自己的目标。");
  templates.push("今天的经历让我意识到，成长总是在不经意间发生。");
  templates.push("也许我该换个思路，重新审视眼前的挑战。");
  templates.push("有些事情，只有亲身经历才能真正理解。");

  const pick = templates[Math.floor(Math.random() * templates.length)];
  return pick;
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { memories, self } = body as {
      memories: { content: string }[];
      self: AgentState;
    };

    const memoryStrings = memories.map((m) => m.content);

    if (isSlowMock()) {
      const reflection = generateMockReflection(self, memoryStrings);
      return NextResponse.json({ reflection, mock: true });
    }

    const { system, user } = buildReflectPrompt(self, memoryStrings);

    const completion = await slowClient!.chat.completions.create({
      model: SLOW_MODEL,
      messages: [
        { role: "system", content: buildPersonaSystemPrompt(self) + "\n\n" + system },
        { role: "user", content: user },
      ],
      temperature: 0.8,
      max_tokens: 120,
    });

    const reflection = completion.choices[0]?.message?.content?.trim() || "……";
    return NextResponse.json({ reflection, mock: false });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
