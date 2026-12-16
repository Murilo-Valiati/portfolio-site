import { readFile } from "node:fs/promises";
import { NextRequest, NextResponse } from "next/server";
import { caminhoFoto } from "@/lib/guarda-roupa/dados";
import { classificarPeca, IADesligada, type ImagemEntrada } from "@/lib/guarda-roupa/ia/motor";
import { corpo, SEM_CACHE } from "../../_resposta";

const MIME: Record<string, string> = { webp: "image/webp", jpg: "image/jpeg", png: "image/png" };

/**
 * Sugere os campos de uma peça a partir das fotos JÁ enviadas (pasta privada).
 * Devolve só sugestões: nada é gravado na peça aqui. Quem confirma é o Murilo.
 */
export async function POST(req: NextRequest) {
  const b = await corpo(req);
  const lista = Array.isArray(b.fotos) ? b.fotos.slice(0, 4) : [];
  const imagens: ImagemEntrada[] = [];
  for (const f of lista) {
    const o = (f ?? {}) as { arquivo?: unknown; tipo?: unknown };
    const caminho = typeof o.arquivo === "string" ? caminhoFoto(o.arquivo) : null;
    if (!caminho) continue;
    const ext = caminho.split(".").pop() ?? "";
    try {
      imagens.push({
        mime: MIME[ext] ?? "image/jpeg",
        base64: (await readFile(caminho)).toString("base64"),
        tipo: o.tipo === "etiqueta" ? "etiqueta" : "peca",
      });
    } catch {
      /* foto removida: ignora */
    }
  }
  if (!imagens.length) {
    return NextResponse.json({ error: "Envie ao menos uma foto da peça ou da etiqueta." }, { status: 400, headers: SEM_CACHE });
  }
  try {
    const r = await classificarPeca(imagens);
    return NextResponse.json(r, { headers: SEM_CACHE });
  } catch (e) {
    if (e instanceof IADesligada) {
      return NextResponse.json({ error: e.message }, { status: 409, headers: SEM_CACHE });
    }
    // Sem detalhes do pedido no log: só a mensagem curta do motor.
    console.error("[guarda-roupa/ia]", e instanceof Error ? e.message : "erro");
    return NextResponse.json({ error: "A IA não respondeu agora. Tente de novo em instantes." }, { status: 502, headers: SEM_CACHE });
  }
}
