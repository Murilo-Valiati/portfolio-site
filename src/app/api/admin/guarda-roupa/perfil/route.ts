import { NextRequest, NextResponse } from "next/server";
import { obterPerfil, salvarPerfil } from "@/lib/guarda-roupa/dados";
import { corpo, erro, SEM_CACHE } from "../_resposta";

export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json({ perfil: await obterPerfil() }, { headers: SEM_CACHE });
}

export async function PUT(req: NextRequest) {
  try {
    return NextResponse.json({ perfil: await salvarPerfil(await corpo(req)) }, { headers: SEM_CACHE });
  } catch (e) {
    return erro(e);
  }
}
