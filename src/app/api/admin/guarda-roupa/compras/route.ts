import { NextRequest, NextResponse } from "next/server";
import { listarCompras, salvarCompra } from "@/lib/guarda-roupa/dados";
import { corpo, erro, SEM_CACHE } from "../_resposta";

export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json({ compras: await listarCompras() }, { headers: SEM_CACHE });
}

/** Cria (sem id) ou atualiza (com id) uma compra. Nunca rateia o total entre as peças. */
export async function POST(req: NextRequest) {
  try {
    const e = await corpo(req);
    const id = typeof e.id === "string" ? e.id : undefined;
    return NextResponse.json({ compra: await salvarCompra(e, id) }, { headers: SEM_CACHE });
  } catch (err) {
    return erro(err);
  }
}
