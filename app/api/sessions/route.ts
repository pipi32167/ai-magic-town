import { NextRequest, NextResponse } from "next/server";
import { listSessions, createSession } from "@/lib/db";
import { v4 as uuidv4 } from "uuid";

export async function GET() {
  try {
    const sessions = listSessions();
    return NextResponse.json({ sessions });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { name, data } = body as { name?: string; data?: unknown };
    const id = uuidv4();
    const sessionName = name || `Session ${new Date().toLocaleString("zh-CN")}`;
    const payload = typeof data === "string" ? data : JSON.stringify(data ?? {});
    createSession(id, sessionName, payload);
    return NextResponse.json({ id, name: sessionName });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
