import { NextRequest, NextResponse } from "next/server";
import { encaminhar, PcDesligado, permitido } from "@/lib/treino-ponte";

/**
 * /admin/treino: o painel de treino vocal do PC, aberto pelo celular.
 * O login é exigido pelo proxy.ts (tudo em /admin). Cada pedido vai ao PC pela
 * ponte (ver lib/treino-ponte.ts); nada é guardado aqui.
 */
export const dynamic = "force-dynamic";

const BASE = "/admin/treino";
const SEM_CACHE = { "Cache-Control": "no-store, max-age=0" };

/**
 * Roda no celular antes do app do painel. O painel chama "/api/...": aqui
 * isso vira "/admin/treino/api/...". O áudio original do professor não sai do
 * PC, então no lugar dele toca um silêncio curto (o passo segue para a guia
 * sintetizada), e importar áudio do professor pelo site é recusado.
 */
const ADAPTADOR = `
<script>
(() => {
  const original = window.fetch.bind(window);
  const json = (corpo, status) => new Response(JSON.stringify(corpo), {
    status, headers: { 'Content-Type': 'application/json' } });
  function silencio() {
    const taxa = 8000, n = 800, v = new DataView(new ArrayBuffer(44 + n * 2));
    const t = (p, s) => { for (let i = 0; i < s.length; i++) v.setUint8(p + i, s.charCodeAt(i)); };
    t(0, 'RIFF'); v.setUint32(4, 36 + n * 2, true); t(8, 'WAVE'); t(12, 'fmt ');
    v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
    v.setUint32(24, taxa, true); v.setUint32(28, taxa * 2, true);
    v.setUint16(32, 2, true); v.setUint16(34, 16, true); t(36, 'data'); v.setUint32(40, n * 2, true);
    return v.buffer;
  }
  window.fetch = (endereco, opcoes) => {
    if (typeof endereco === 'string' && endereco.startsWith('/api/')) {
      if (endereco.startsWith('/api/arquivos/')) {
        return Promise.resolve(new Response(silencio(), { headers: { 'Content-Type': 'audio/wav' } }));
      }
      if (/^\\/api\\/musicas\\/\\d+\\/audio/.test(endereco)) {
        return Promise.resolve(json({ detail: 'Pelo site não dá para importar áudio do professor. Use o portal no computador.' }, 403));
      }
      endereco = '${BASE}' + endereco;
    }
    return original(endereco, opcoes);
  };
})();
</script>`;

const RODAPE =
  '<a href="/admin" style="color:inherit">← Painel</a> · O treino roda no seu computador; a gravação só passa pelo site, sem ficar guardada. O áudio original do professor não toca por aqui.';

function adaptarPagina(html: string): string {
  return html
    .replace("<head>", `<head>\n<base href="${BASE}/">${ADAPTADOR}`)
    .replace("Tudo fica neste computador.", RODAPE);
}

function paginaAviso(titulo: string, texto: string, status: number): NextResponse {
  const html = `<!DOCTYPE html><html lang="pt-BR"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1"><title>Treino vocal</title>
<style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:#141414;color:#ececec;font:16px/1.6 system-ui,sans-serif;padding:24px;box-sizing:border-box}
main{max-width:420px}h1{font-size:22px;margin:0 0 8px}p{opacity:.8;margin:0 0 20px}
a,button{display:inline-block;border:1px solid #97d099;color:#97d099;background:none;border-radius:10px;padding:10px 16px;font:inherit;text-decoration:none;margin-right:8px;cursor:pointer}</style></head>
<body><main><h1>${titulo}</h1><p>${texto}</p>
<button onclick="location.reload()">Tentar de novo</button><a href="/admin">Voltar ao painel</a></main></body></html>`;
  return new NextResponse(html, {
    status,
    headers: { "Content-Type": "text/html; charset=utf-8", ...SEM_CACHE },
  });
}

async function atender(req: NextRequest, caminho: string[] | undefined): Promise<NextResponse> {
  const partes = caminho ?? [];
  const alvo = partes.length === 0 || (partes.length === 1 && partes[0] === "index.html")
    ? "/"
    : "/" + partes.map(encodeURIComponent).join("/");
  const ehApi = alvo.startsWith("/api/");
  const ehPagina = alvo === "/";

  if (!permitido(req.method, alvo)) {
    return ehApi
      ? NextResponse.json({ detail: "Isso não está disponível pelo site." }, { status: 403 })
      : new NextResponse("Não encontrado.", { status: 404 });
  }

  const corpo = req.method === "POST" ? Buffer.from(await req.arrayBuffer()) : null;
  try {
    const r = await encaminhar(
      req.method,
      alvo + req.nextUrl.search,
      req.headers.get("content-type"),
      corpo
    );
    if (ehPagina && r.status === 200) {
      return new NextResponse(adaptarPagina(r.corpo.toString("utf-8")), {
        headers: { "Content-Type": "text/html; charset=utf-8", ...SEM_CACHE },
      });
    }
    if (ehPagina) {
      return paginaAviso(
        "O treino vocal não está aberto",
        "O computador está ligado, mas o painel de treino não respondeu. Abra o iniciar.bat do treino vocal no PC.",
        503
      );
    }
    return new NextResponse(new Uint8Array(r.corpo), {
      status: r.status,
      headers: { "Content-Type": r.tipo, ...SEM_CACHE },
    });
  } catch (erro) {
    const desligado = erro instanceof PcDesligado;
    const texto = desligado
      ? "O computador está desligado ou a ponte do treino não está rodando. Ligue o PC e abra o iniciar-ponte.bat."
      : "O computador não respondeu a tempo. Tente de novo.";
    if (ehPagina) {
      return paginaAviso(desligado ? "Computador desligado" : "Sem resposta", texto, 503);
    }
    return NextResponse.json({ detail: texto }, { status: 503 });
  }
}

type Contexto = { params: Promise<{ caminho?: string[] }> };

export async function GET(req: NextRequest, { params }: Contexto) {
  return atender(req, (await params).caminho);
}

export async function POST(req: NextRequest, { params }: Contexto) {
  return atender(req, (await params).caminho);
}

export async function DELETE(req: NextRequest, { params }: Contexto) {
  return atender(req, (await params).caminho);
}
