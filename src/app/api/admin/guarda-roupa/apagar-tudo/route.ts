import { NextRequest, NextResponse } from "next/server";
import { apagarTudo } from "@/lib/guarda-roupa/dados";
import { corpo, SEM_CACHE } from "../_resposta";

/** Apaga todos os dados e fotos do módulo. Exige digitar APAGAR na tela. */
export async function POST(req: NextRequest) {
  const e = await corpo(req);
  if (e.confirmacao !== "APAGAR") {
    return NextResponse.json({ error: "Digite APAGAR para confirmar." }, { status: 400, headers: SEM_CACHE });
  }
  await apagarTudo();
  return NextResponse.json({ ok: true }, { headers: SEM_CACHE });
}
