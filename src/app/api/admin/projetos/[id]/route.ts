import { NextRequest, NextResponse } from "next/server";
import {
  atualizarProjeto,
  ErroProjeto,
  removerProjeto,
  sanitizarProjeto,
} from "@/lib/projects";

function responderErro(err: unknown) {
  if (err instanceof ErroProjeto) {
    return NextResponse.json({ error: err.message }, { status: err.status });
  }
  throw err;
}

export async function PUT(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const resultado = sanitizarProjeto(await req.json().catch(() => null));
  if (!resultado.ok) {
    return NextResponse.json({ error: resultado.erro }, { status: 400 });
  }
  try {
    return NextResponse.json({ projeto: await atualizarProjeto(id, resultado.dados) });
  } catch (err) {
    return responderErro(err);
  }
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  try {
    await removerProjeto(id);
    return NextResponse.json({ ok: true });
  } catch (err) {
    return responderErro(err);
  }
}
