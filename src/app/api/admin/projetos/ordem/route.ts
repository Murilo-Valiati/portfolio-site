import { NextRequest, NextResponse } from "next/server";
import { reordenarProjetos } from "@/lib/projects";

export async function PUT(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const ids = Array.isArray(body?.ids)
    ? body.ids.filter((id: unknown): id is string => typeof id === "string")
    : null;
  if (!ids) {
    return NextResponse.json({ error: "Envie { ids: string[] }." }, { status: 400 });
  }
  return NextResponse.json({ projetos: await reordenarProjetos(ids) });
}
