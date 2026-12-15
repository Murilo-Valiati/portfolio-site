import { NextRequest, NextResponse } from "next/server";
import { promises as fs } from "fs";
import path from "path";
import { caminhoFoto } from "@/lib/guarda-roupa/dados";
import { SESSION_COOKIE_NAME, verifySessionToken } from "@/lib/session";

const TIPO: Record<string, string> = { ".webp": "image/webp", ".jpg": "image/jpeg", ".png": "image/png" };

/** Foto privada: o proxy já exige login; conferimos de novo aqui por segurança. */
export async function GET(req: NextRequest, { params }: { params: Promise<{ arquivo: string }> }) {
  const token = req.cookies.get(SESSION_COOKIE_NAME)?.value;
  if (!token || !(await verifySessionToken(token))) {
    return NextResponse.json({ error: "Não autenticado." }, { status: 401 });
  }
  const { arquivo } = await params;
  const caminho = caminhoFoto(arquivo);
  if (!caminho) return new NextResponse("Não encontrado.", { status: 404 });
  try {
    const dados = await fs.readFile(caminho);
    return new NextResponse(new Uint8Array(dados), {
      headers: {
        "Content-Type": TIPO[path.extname(arquivo)] ?? "application/octet-stream",
        "Cache-Control": "private, max-age=86400",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch {
    return new NextResponse("Não encontrado.", { status: 404 });
  }
}
