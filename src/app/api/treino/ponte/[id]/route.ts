import { NextRequest, NextResponse } from "next/server";
import { checkNotesKey } from "@/lib/notes-key";
import { responder } from "@/lib/treino-ponte";

/** Resposta do PC a um pedido: corpo cru, status em X-Status. */
export const dynamic = "force-dynamic";

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const negado = checkNotesKey(req);
  if (negado) return negado;

  const { id } = await params;
  const status = Number(req.headers.get("x-status")) || 502;
  const entregue = responder(id, {
    status,
    tipo: req.headers.get("content-type") || "application/octet-stream",
    corpo: Buffer.from(await req.arrayBuffer()),
  });
  return NextResponse.json({ ok: entregue }, { status: entregue ? 200 : 410 });
}
