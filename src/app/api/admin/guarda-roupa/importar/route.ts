import { NextRequest, NextResponse } from "next/server";
import { importar } from "@/lib/guarda-roupa/dados";
import { corpo, erro, SEM_CACHE } from "../_resposta";

/** Importa um dados.json (formato da exportação). Só acrescenta; não apaga nada. */
export async function POST(req: NextRequest) {
  try {
    const r = await importar(await corpo(req));
    return NextResponse.json(r, { headers: SEM_CACHE });
  } catch (e) {
    return erro(e);
  }
}
