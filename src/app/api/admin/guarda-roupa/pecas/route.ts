import { NextRequest, NextResponse } from "next/server";
import { criarPeca, listarCompras, listarPecas, sanitizarPeca } from "@/lib/guarda-roupa/dados";
import { corpo, erro, SEM_CACHE } from "../_resposta";

export const dynamic = "force-dynamic";

export async function GET() {
  const [pecas, compras] = await Promise.all([listarPecas(), listarCompras()]);
  return NextResponse.json({ pecas, compras }, { headers: SEM_CACHE });
}

export async function POST(req: NextRequest) {
  try {
    const peca = await criarPeca(sanitizarPeca(await corpo(req)));
    return NextResponse.json({ peca }, { status: 201, headers: SEM_CACHE });
  } catch (e) {
    return erro(e);
  }
}
