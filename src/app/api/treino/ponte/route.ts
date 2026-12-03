import { NextRequest, NextResponse } from "next/server";
import { checkNotesKey } from "@/lib/notes-key";
import { proximoPedido } from "@/lib/treino-ponte";

/**
 * Consulta do programa `ponte-treino` no PC (long-poll): espera até 25 s por um
 * pedido do celular. 204 = nada a fazer, consulte de novo.
 */
export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const negado = checkNotesKey(req);
  if (negado) return negado;

  const pedido = await proximoPedido(25_000, req.signal);
  if (!pedido) return new NextResponse(null, { status: 204 });
  return NextResponse.json(pedido, { headers: { "Cache-Control": "no-store" } });
}
