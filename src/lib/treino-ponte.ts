/**
 * Ponte do treino vocal: o celular usa o painel de treino que roda no PC do
 * Murilo, sem abrir nenhuma porta no PC.
 *
 * Como funciona:
 * - O celular faz um pedido em /admin/treino/... (com login). O site o põe
 *   numa fila em MEMÓRIA e espera a resposta.
 * - Um programa no PC (`ponte-treino`) consulta /api/treino/ponte com a
 *   NOTES_KEY, pega o pedido, repassa ao painel local (127.0.0.1) e devolve a
 *   resposta, que volta ao celular.
 *
 * Privacidade (autorizado pelo Murilo em 02/12/2026): a gravação dele passa
 * pelo servidor, mas nunca é gravada em disco. Fica só na memória do processo
 * e é descartada assim que o PC a recebe. Áudio do professor não passa por
 * aqui (ver `permitido`).
 *
 * O estado mora em globalThis: no Next cada rota pode ser um módulo separado,
 * mas o processo é um só (container único).
 */

export interface PedidoParaPC {
  id: string;
  metodo: string;
  caminho: string;
  tipo: string | null;
  /** Corpo em base64 (áudio WAV ou JSON). */
  corpo: string | null;
}

export interface RespostaDoPC {
  status: number;
  tipo: string;
  corpo: Buffer;
}

interface Pendente {
  pedido: PedidoParaPC;
  resolver: (r: RespostaDoPC) => void;
  rejeitar: (e: Error) => void;
  prazo: ReturnType<typeof setTimeout>;
}

interface Estado {
  fila: Pendente[];
  /** Pedidos já entregues ao PC, esperando a resposta. */
  emAndamento: Map<string, Pendente>;
  /** Consultas do PC esperando aparecer um pedido (long-poll). */
  esperando: ((p: Pendente | null) => void)[];
  ultimoContato: number;
}

const g = globalThis as typeof globalThis & { __treinoPonte?: Estado };
const estado: Estado = (g.__treinoPonte ??= {
  fila: [],
  emAndamento: new Map(),
  esperando: [],
  ultimoContato: 0,
});

/** Sem notícia do PC há mais que isso: consideramos o PC desligado. */
const PC_SUMIU_MS = 45_000;
/** Tempo máximo para o PC responder um pedido (a análise leva alguns segundos). */
const PRAZO_MS = 120_000;

export class PcDesligado extends Error {}

export function pcConectado(): boolean {
  return estado.esperando.length > 0 || Date.now() - estado.ultimoContato < PC_SUMIU_MS;
}

/**
 * Só estes caminhos do painel podem ser usados pelo site. Ficam de fora:
 * áudio original do professor (/api/arquivos/...), importação de áudio do
 * professor (/api/musicas/{id}/audio) e reprodução de gravações. Exclusão só
 * de uma tentativa por vez (DELETE liberado pelo Murilo em 10/12/2026).
 */
const PERMITIDOS: Record<string, RegExp[]> = {
  GET: [
    /^\/$/,
    /^\/estilo\.css$/,
    /^\/js\/[\w-]+\.js$/,
    /^\/api\/estado$/,
    /^\/api\/evolucao$/,
    /^\/api\/musicas$/,
    // Leitura do plano sem criar sessão e guias sintéticas (sem voz de ninguém).
    /^\/api\/sessoes$/,
    /^\/api\/sessoes\/\d+$/,
    /^\/api\/sessoes\/\d+\/audio$/,
    // "Conferir notas" (10/12/2026, liberado pelo Murilo): notas transcritas em
    // texto, sem áudio.
    /^\/api\/musicas\/\d+\/frases$/,
  ],
  POST: [
    /^\/api\/regiao$/,
    /^\/api\/regiao\/ajuste$/,
    /^\/api\/sessoes$/,
    /^\/api\/sessoes\/\d+\/encerrar$/,
    /^\/api\/tentativas$/,
    /^\/api\/pos-ensaio$/,
    /^\/api\/musicas$/,
    // Teste de microfone (03/12/2026): só a voz do próprio Murilo, sem guia,
    // não entra no histórico. Mesma autorização das tentativas.
    /^\/api\/diagnostico$/,
    // Corrigir uma nota da transcrição (guarda o original). Liberado 10/12/2026.
    /^\/api\/frases\/\d+\/nota$/,
  ],
  // Apagar UMA tentativa dele (gravação + resultado), com confirmação na tela.
  // Liberado pelo Murilo em 10/12/2026.
  DELETE: [/^\/api\/tentativas\/\d+$/],
};

export function permitido(metodo: string, caminho: string): boolean {
  return (PERMITIDOS[metodo] || []).some((r) => r.test(caminho));
}

/** Celular → PC. Resolve com a resposta do painel ou rejeita (PC desligado/prazo). */
export function encaminhar(
  metodo: string,
  caminhoComConsulta: string,
  tipo: string | null,
  corpo: Buffer | null
): Promise<RespostaDoPC> {
  if (!pcConectado()) return Promise.reject(new PcDesligado());

  return new Promise((resolver, rejeitar) => {
    const pendente: Pendente = {
      pedido: {
        id: crypto.randomUUID(),
        metodo,
        caminho: caminhoComConsulta,
        tipo,
        corpo: corpo && corpo.length ? corpo.toString("base64") : null,
      },
      resolver,
      rejeitar,
      prazo: setTimeout(() => {
        estado.fila = estado.fila.filter((p) => p !== pendente);
        estado.emAndamento.delete(pendente.pedido.id);
        pendente.pedido.corpo = null;
        rejeitar(new Error("O computador não respondeu a tempo."));
      }, PRAZO_MS),
    };

    const quemEspera = estado.esperando.shift();
    if (quemEspera) quemEspera(pendente);
    else estado.fila.push(pendente);
  });
}

function entregar(p: Pendente): PedidoParaPC {
  estado.emAndamento.set(p.pedido.id, p);
  const copia = { ...p.pedido };
  // O áudio sai da memória do servidor no momento em que o PC o recebe.
  p.pedido.corpo = null;
  return copia;
}

/** PC → site: espera até `esperaMs` por um pedido. */
export function proximoPedido(esperaMs: number, sinal: AbortSignal): Promise<PedidoParaPC | null> {
  estado.ultimoContato = Date.now();
  const p = estado.fila.shift();
  if (p) return Promise.resolve(entregar(p));

  return new Promise((resolver) => {
    let feito = false;
    const aoChegar = (pend: Pendente | null) => {
      if (feito) return;
      feito = true;
      clearTimeout(tempo);
      estado.ultimoContato = Date.now();
      resolver(pend ? entregar(pend) : null);
    };
    const desistir = () => {
      estado.esperando = estado.esperando.filter((f) => f !== aoChegar);
      aoChegar(null);
    };
    const tempo = setTimeout(desistir, esperaMs);
    sinal.addEventListener("abort", desistir, { once: true });
    estado.esperando.push(aoChegar);
  });
}

/** PC → site: resposta de um pedido. Devolve false se o pedido já expirou. */
export function responder(id: string, resposta: RespostaDoPC): boolean {
  const p = estado.emAndamento.get(id);
  if (!p) return false;
  estado.emAndamento.delete(id);
  clearTimeout(p.prazo);
  estado.ultimoContato = Date.now();
  p.resolver(resposta);
  return true;
}
