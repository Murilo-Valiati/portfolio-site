import { urlExterna } from "@/lib/content";

/**
 * Um site pode proibir ser exibido dentro de iframe (X-Frame-Options ou
 * CSP frame-ancestors). O navegador não avisa a página de fora quando isso
 * acontece — o iframe só fica em branco —, então a checagem é feita aqui, no
 * servidor, olhando os cabeçalhos do destino. O resultado decide se o card
 * oferece "Testar aqui" ou cai para imagem + "Abrir em nova aba".
 */
const VALIDADE_OK_MS = 6 * 60 * 60_000;
const VALIDADE_FALHA_MS = 5 * 60_000;

const cache = new Map<string, { ok: boolean; ate: number }>();

const HOST_PROPRIO = "murilovaliati.com.br";

function cabecalhosPermitem(headers: Headers): boolean {
  if (headers.get("x-frame-options")) return false;

  const csp = headers.get("content-security-policy") || "";
  const ancestrais = /frame-ancestors\s+([^;]+)/i.exec(csp)?.[1];
  if (!ancestrais) return true;
  return /(^|\s)\*(\s|$)/.test(ancestrais) || ancestrais.includes(HOST_PROPRIO);
}

export async function podeEmbutir(url: string): Promise<boolean> {
  const alvo = urlExterna(url);
  if (!/^https:\/\//i.test(alvo)) return false;

  const agora = Date.now();
  const guardado = cache.get(alvo);
  if (guardado && guardado.ate > agora) return guardado.ok;

  let ok = false;
  let validade = VALIDADE_FALHA_MS;
  try {
    const res = await fetch(alvo, {
      redirect: "follow",
      cache: "no-store",
      signal: AbortSignal.timeout(3000),
    });
    ok = res.ok && cabecalhosPermitem(res.headers);
    validade = VALIDADE_OK_MS;
    await res.body?.cancel();
  } catch {
    // Sem resposta a tempo: não arrisca um iframe em branco. Tenta de novo logo.
    ok = false;
  }

  cache.set(alvo, { ok, ate: agora + validade });
  return ok;
}
