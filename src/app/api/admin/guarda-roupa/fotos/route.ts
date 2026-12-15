import { NextRequest, NextResponse } from "next/server";
import { gravarFoto } from "@/lib/guarda-roupa/dados";
import { erro, SEM_CACHE } from "../_resposta";

/**
 * Recebe UMA foto já reduzida e sem metadados (o navegador refaz a imagem
 * antes de enviar). Grava na pasta privada; a peça ou o perfil passam a
 * referenciá-la quando forem salvos.
 */
export async function POST(req: NextRequest) {
  const form = await req.formData().catch(() => null);
  const arquivo = form?.get("foto");
  if (!(arquivo instanceof File)) {
    return NextResponse.json({ error: "Nenhuma foto enviada." }, { status: 400, headers: SEM_CACHE });
  }
  try {
    const nome = await gravarFoto(Buffer.from(await arquivo.arrayBuffer()), arquivo.type);
    return NextResponse.json({ arquivo: nome }, { status: 201, headers: SEM_CACHE });
  } catch (e) {
    return erro(e);
  }
}
