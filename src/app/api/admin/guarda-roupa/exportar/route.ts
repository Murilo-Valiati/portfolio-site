import { NextResponse } from "next/server";
import { promises as fs } from "fs";
import { listarCompras, listarPecas, obterPerfil, caminhoFoto } from "@/lib/guarda-roupa/dados";
import { montarZip } from "@/lib/guarda-roupa/zip";

export const dynamic = "force-dynamic";

/** Baixa tudo: dados.json + todas as fotos (peças e pessoais). */
export async function GET() {
  const [pecas, compras, perfil] = await Promise.all([listarPecas(), listarCompras(), obterPerfil()]);
  const nomes = new Set([...pecas.flatMap((p) => p.fotos.map((f) => f.arquivo)), ...perfil.fotos.map((f) => f.arquivo)]);
  const arquivos = [
    {
      nome: "dados.json",
      dados: Buffer.from(JSON.stringify({ exportadoEm: new Date().toISOString(), perfil, pecas, compras }, null, 2)),
    },
  ];
  for (const nome of nomes) {
    const c = caminhoFoto(nome);
    if (!c) continue;
    try {
      arquivos.push({ nome: `fotos/${nome}`, dados: await fs.readFile(c) });
    } catch {
      // foto referenciada que não existe mais: segue sem ela
    }
  }
  const zip = montarZip(arquivos);
  const dia = new Date().toISOString().slice(0, 10);
  return new NextResponse(new Uint8Array(zip), {
    headers: {
      "Content-Type": "application/zip",
      "Content-Disposition": `attachment; filename="guarda-roupa-${dia}.zip"`,
      "Cache-Control": "private, no-store",
    },
  });
}
