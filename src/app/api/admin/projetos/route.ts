import { NextRequest, NextResponse } from "next/server";
import {
  criarProjeto,
  ErroProjeto,
  listarProjetos,
  sanitizarProjeto,
} from "@/lib/projects";

// Autenticação: tudo sob /api/admin passa pelo src/proxy.ts.

export async function GET() {
  return NextResponse.json({ projetos: await listarProjetos() });
}

export async function POST(req: NextRequest) {
  const resultado = sanitizarProjeto(await req.json().catch(() => null));
  if (!resultado.ok) {
    return NextResponse.json({ error: resultado.erro }, { status: 400 });
  }
  try {
    const projeto = await criarProjeto(resultado.dados);
    return NextResponse.json({ projeto }, { status: 201 });
  } catch (err) {
    if (err instanceof ErroProjeto) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    throw err;
  }
}
