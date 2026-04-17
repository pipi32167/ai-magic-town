import { NextRequest, NextResponse } from "next/server";
import { fastClient, isFastMock, FAST_MODEL } from "@/lib/llm";
import { buildPersonaSystemPrompt } from "@/lib/persona";
import { buildPlanPrompt, parsePlanJson } from "@/lib/prompt";
import { AgentState, Zone, Monster, ResourceNode } from "@/types";
import { generateAgentPlan } from "@/engine/Planner";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { self, zones, others, recentMemories, monsters, resources } = body as {
      self: AgentState;
      zones: Zone[];
      others: AgentState[];
      recentMemories: string[];
      monsters?: Monster[];
      resources?: ResourceNode[];
    };

    if (isFastMock()) {
      const plan = generateAgentPlan(self, zones, others, monsters || [], resources || []);
      return NextResponse.json({ plan, mock: true });
    }

    const { system, user } = buildPlanPrompt(self, zones, others, recentMemories, monsters, resources);

    const completion = await fastClient!.chat.completions.create({
      model: FAST_MODEL,
      messages: [
        { role: "system", content: buildPersonaSystemPrompt(self) + "\n\n" + system },
        { role: "user", content: user },
      ],
      temperature: 0.8,
      max_tokens: 180,
    });

    const raw = completion.choices[0]?.message?.content?.trim() || '{"action":"wander"}';
    const plan = parsePlanJson(raw);
    return NextResponse.json({ plan, mock: false });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
