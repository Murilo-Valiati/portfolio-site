/**
 * Interface única dos motores de IA do Guarda-roupa (docs/guarda-roupa/DECISAO-MOTOR.md).
 *
 * Travas, todas no servidor:
 * - A IA só liga com GUARDA_ROUPA_IA_PAGO=1, que significa "a chave é de um
 *   projeto com faturamento ativo" (no gratuito o Google usa o conteúdo para
 *   treino). Sem isso, nada sai do servidor.
 * - Teto de gasto do mês (GUARDA_ROUPA_IA_TETO_USD, padrão 2): estourou, recusa.
 *   Não há troca automática para outro provedor.
 * - Nenhum prompt, foto ou resposta vai para log. Só contagem de tokens e custo.
 */
import path from "node:path";
import { readJson, withLock, writeJsonAtomic } from "@/lib/json-store";
import { gemini } from "./gemini";

export interface ImagemEntrada {
  mime: string;
  base64: string;
  tipo: "peca" | "etiqueta";
}

export type OrigemSugestao = "etiqueta" | "foto";

export interface CampoSugerido {
  valor: string | null;
  origem: OrigemSugestao | null;
}

export interface SugestaoPeca {
  nome: CampoSugerido;
  categoria: CampoSugerido;
  subcategoria: CampoSugerido;
  marca: CampoSugerido;
  modelo: CampoSugerido;
  referencia: CampoSugerido;
  tamanho: CampoSugerido;
  modelagem: CampoSugerido;
  corPrincipal: CampoSugerido;
  corSecundaria: CampoSugerido;
  composicao: CampoSugerido;
  cuidados: CampoSugerido;
  observacoes: string;
}

export interface Uso {
  tokensEntrada: number;
  tokensSaida: number;
  custoUsd: number;
}

export interface MotorIA {
  nome: string;
  modelo: string;
  configurado(): boolean;
  classificarPeca(imagens: ImagemEntrada[]): Promise<{ sugestao: SugestaoPeca; uso: Uso }>;
}

/** Hoje só o Gemini. Outro motor entra aqui, sem mexer nas rotas. */
export function motorDe(_tarefa: "classificar"): MotorIA {
  return gemini;
}

/* ---------------------------- consumo do mês ---------------------------- */

const DATA_DIR = process.env.CONTENT_DATA_DIR || path.join(process.cwd(), ".data");
const ARQ_USO = path.join(DATA_DIR, "guarda-roupa", "ia-uso.json");

interface ArqUso {
  meses: Record<string, { chamadas: number; custoUsd: number; tokensEntrada: number; tokensSaida: number }>;
}

const mesAtual = () => new Date().toISOString().slice(0, 7);

export function tetoUsd(): number {
  const n = Number(process.env.GUARDA_ROUPA_IA_TETO_USD);
  return Number.isFinite(n) && n >= 0 ? n : 2;
}

export async function usoDoMes() {
  const arq = await readJson<ArqUso>(ARQ_USO, { meses: {} });
  return arq.meses[mesAtual()] ?? { chamadas: 0, custoUsd: 0, tokensEntrada: 0, tokensSaida: 0 };
}

async function registrarUso(u: Uso) {
  await withLock(ARQ_USO, async () => {
    const arq = await readJson<ArqUso>(ARQ_USO, { meses: {} });
    const m = arq.meses[mesAtual()] ?? { chamadas: 0, custoUsd: 0, tokensEntrada: 0, tokensSaida: 0 };
    m.chamadas += 1;
    m.custoUsd = Math.round((m.custoUsd + u.custoUsd) * 1e6) / 1e6;
    m.tokensEntrada += u.tokensEntrada;
    m.tokensSaida += u.tokensSaida;
    arq.meses[mesAtual()] = m;
    await writeJsonAtomic(ARQ_USO, arq);
  });
}

/* -------------------------------- estado -------------------------------- */

export interface EstadoIA {
  ligada: boolean;
  motivo: string | null;
  motor: string;
  modelo: string;
  uso: Awaited<ReturnType<typeof usoDoMes>>;
  tetoUsd: number;
}

export async function estadoIA(): Promise<EstadoIA> {
  const m = motorDe("classificar");
  const uso = await usoDoMes();
  const teto = tetoUsd();
  let motivo: string | null = null;
  if (process.env.GUARDA_ROUPA_IA_PAGO !== "1")
    motivo = "Desligada: falta confirmar no servidor que a chave é de um projeto pago (no gratuito o Google usa as fotos para treino).";
  else if (!m.configurado()) motivo = "Desligada: chave do motor não configurada no servidor.";
  else if (uso.custoUsd >= teto) motivo = `Teto do mês atingido (US$ ${teto.toFixed(2)}).`;
  return { ligada: motivo === null, motivo, motor: m.nome, modelo: m.modelo, uso, tetoUsd: teto };
}

export class IADesligada extends Error {}

/** Passa pelas travas, chama o motor e contabiliza. */
export async function classificarPeca(imagens: ImagemEntrada[]) {
  const estado = await estadoIA();
  if (!estado.ligada) throw new IADesligada(estado.motivo ?? "IA desligada.");
  const { sugestao, uso } = await motorDe("classificar").classificarPeca(imagens);
  await registrarUso(uso);
  return { sugestao, uso, motor: estado.motor, modelo: estado.modelo };
}
