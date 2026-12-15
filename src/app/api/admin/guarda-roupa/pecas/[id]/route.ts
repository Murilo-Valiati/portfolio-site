import { NextRequest, NextResponse } from "next/server";
import { atualizarPeca, excluirPeca, obterPeca, sanitizarPeca } from "@/lib/guarda-roupa/dados";
import { corpo, erro, SEM_CACHE } from "../../_resposta";

export const dynamic = "force-dynamic";
type Ctx = { params: Promise<{ id: string }> };

export async function GET(_req: NextRequest, { params }: Ctx) {
  const peca = await obterPeca((await params).id);
  if (!peca) return NextResponse.json({ error: "Peça não encontrada." }, { status: 404, headers: SEM_CACHE });
  return NextResponse.json({ peca }, { headers: SEM_CACHE });
}

export async function PATCH(req: NextRequest, { params }: Ctx) {
  try {
    const peca = await atualizarPeca((await params).id, sanitizarPeca(await corpo(req)));
    return NextResponse.json({ peca }, { headers: SEM_CACHE });
  } catch (e) {
    return erro(e);
  }
}

/** Exclusão DEFINITIVA (a tela pede confirmação). Para esconder, use arquivar. */
export async function DELETE(_req: NextRequest, { params }: Ctx) {
  try {
    await excluirPeca((await params).id);
    return NextResponse.json({ ok: true }, { headers: SEM_CACHE });
  } catch (e) {
    return erro(e);
  }
}
