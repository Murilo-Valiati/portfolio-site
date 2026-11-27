import path from "path";
import crypto from "crypto";
import { promises as fs } from "fs";
import { readJson, withLock, writeJsonAtomic } from "@/lib/json-store";
import { getContent, temLink } from "@/lib/content";

export const STATUS_PROJETO = ["ativo", "em-desenvolvimento", "concluido"] as const;
export type StatusProjeto = (typeof STATUS_PROJETO)[number];

export const TIPOS_DEMO = ["iframe", "video", "imagens", "link"] as const;
export type TipoDemo = (typeof TIPOS_DEMO)[number];

export const ROTULO_STATUS: Record<StatusProjeto, string> = {
  ativo: "Ativo",
  "em-desenvolvimento": "Em desenvolvimento",
  concluido: "Concluído",
};

export interface Projeto {
  id: string;
  slug: string;
  titulo: string;
  resumo: string;
  problema: string;
  solucao: string;
  stack: string[];
  aprendizados: string;
  status: StatusProjeto;
  demoTipo: TipoDemo;
  demoUrl: string;
  codigoUrl: string;
  capa: string;
  galeria: string[];
  ordem: number;
  destaque: boolean;
  publicado: boolean;
  criadoEm: string;
  atualizadoEm: string;
}

/** Campos que o painel envia; o resto (id, ordem, datas) é do servidor. */
export type ProjetoEntrada = Omit<
  Projeto,
  "id" | "ordem" | "criadoEm" | "atualizadoEm"
>;

interface Arquivo {
  projetos: Projeto[];
}

const DATA_DIR = process.env.CONTENT_DATA_DIR || path.join(process.cwd(), ".data");
const ARQUIVO = path.join(DATA_DIR, "projects.json");
const CHAVE = "projects";

export function slugificar(valor: string): string {
  return valor
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

function texto(valor: unknown, max: number): string {
  return typeof valor === "string" ? valor.trim().slice(0, max) : "";
}

function lista(valor: unknown, maxItens: number, maxTexto: number): string[] {
  if (!Array.isArray(valor)) return [];
  return valor
    .map((v) => texto(v, maxTexto))
    .filter(Boolean)
    .slice(0, maxItens);
}

/**
 * Valida e normaliza o que veio do painel. Devolve um erro legível em vez de
 * gravar lixo: o arquivo é a única fonte de verdade da seção de projetos.
 */
export function sanitizarProjeto(
  bruto: unknown
): { ok: true; dados: ProjetoEntrada } | { ok: false; erro: string } {
  if (!bruto || typeof bruto !== "object") {
    return { ok: false, erro: "Projeto inválido." };
  }
  const b = bruto as Record<string, unknown>;

  const titulo = texto(b.titulo, 120);
  if (!titulo) return { ok: false, erro: "Informe o título." };

  const slug = slugificar(texto(b.slug, 80) || titulo);
  if (!slug) return { ok: false, erro: "Informe um slug válido." };

  const status = STATUS_PROJETO.includes(b.status as StatusProjeto)
    ? (b.status as StatusProjeto)
    : "em-desenvolvimento";
  const demoTipo = TIPOS_DEMO.includes(b.demoTipo as TipoDemo)
    ? (b.demoTipo as TipoDemo)
    : "link";

  return {
    ok: true,
    dados: {
      slug,
      titulo,
      resumo: texto(b.resumo, 280),
      problema: texto(b.problema, 4000),
      solucao: texto(b.solucao, 4000),
      stack: lista(b.stack, 20, 40),
      aprendizados: texto(b.aprendizados, 4000),
      status,
      demoTipo,
      demoUrl: texto(b.demoUrl, 500),
      codigoUrl: texto(b.codigoUrl, 500),
      capa: texto(b.capa, 500),
      galeria: lista(b.galeria, 12, 500),
      destaque: b.destaque === true,
      publicado: b.publicado === true,
    },
  };
}

async function existe(): Promise<boolean> {
  try {
    await fs.access(ARQUIVO);
    return true;
  } catch {
    return false;
  }
}

/**
 * Primeira leitura: traz os projetos que viviam dentro do content.json (título,
 * descrição, tags, link e repo) para o modelo novo, já publicados, para a home
 * não ficar vazia na virada.
 */
async function semear(): Promise<Arquivo> {
  const { projects } = await getContent();
  const agora = new Date().toISOString();
  const usados = new Set<string>();

  const projetos: Projeto[] = projects.map((antigo, i) => {
    let slug = slugificar(antigo.title) || `projeto-${i + 1}`;
    while (usados.has(slug)) slug = `${slug}-${i + 1}`;
    usados.add(slug);
    return {
      id: crypto.randomUUID(),
      slug,
      titulo: antigo.title,
      resumo: antigo.description.slice(0, 280),
      problema: "",
      solucao: antigo.description,
      stack: antigo.tags,
      aprendizados: "",
      status: "ativo",
      demoTipo: "link",
      demoUrl: temLink(antigo.link) ? antigo.link : "",
      codigoUrl: temLink(antigo.repo) ? antigo.repo : "",
      capa: "",
      galeria: [],
      ordem: i,
      destaque: false,
      publicado: true,
      criadoEm: agora,
      atualizadoEm: agora,
    };
  });

  const arquivo = { projetos };
  await writeJsonAtomic(ARQUIVO, arquivo);
  return arquivo;
}

async function ler(): Promise<Arquivo> {
  if (!(await existe())) return semear();
  const arquivo = await readJson<Arquivo>(ARQUIVO, { projetos: [] });
  return { projetos: Array.isArray(arquivo.projetos) ? arquivo.projetos : [] };
}

function ordenados(projetos: Projeto[]): Projeto[] {
  return [...projetos].sort((a, b) => a.ordem - b.ordem);
}

export function listarProjetos(): Promise<Projeto[]> {
  return withLock(CHAVE, async () => ordenados((await ler()).projetos));
}

export async function listarPublicados(): Promise<Projeto[]> {
  return (await listarProjetos()).filter((p) => p.publicado);
}

export async function obterPorSlug(slug: string): Promise<Projeto | null> {
  return (await listarProjetos()).find((p) => p.slug === slug) ?? null;
}

export class ErroProjeto extends Error {
  constructor(
    mensagem: string,
    public status: number
  ) {
    super(mensagem);
  }
}

export function criarProjeto(dados: ProjetoEntrada): Promise<Projeto> {
  return withLock(CHAVE, async () => {
    const arquivo = await ler();
    if (arquivo.projetos.some((p) => p.slug === dados.slug)) {
      throw new ErroProjeto("Já existe um projeto com esse slug.", 409);
    }
    const agora = new Date().toISOString();
    const projeto: Projeto = {
      ...dados,
      id: crypto.randomUUID(),
      ordem: arquivo.projetos.reduce((m, p) => Math.max(m, p.ordem), -1) + 1,
      criadoEm: agora,
      atualizadoEm: agora,
    };
    arquivo.projetos.push(projeto);
    await writeJsonAtomic(ARQUIVO, arquivo);
    return projeto;
  });
}

export function atualizarProjeto(id: string, dados: ProjetoEntrada): Promise<Projeto> {
  return withLock(CHAVE, async () => {
    const arquivo = await ler();
    const indice = arquivo.projetos.findIndex((p) => p.id === id);
    if (indice === -1) throw new ErroProjeto("Projeto não encontrado.", 404);
    if (arquivo.projetos.some((p) => p.slug === dados.slug && p.id !== id)) {
      throw new ErroProjeto("Já existe um projeto com esse slug.", 409);
    }
    const projeto: Projeto = {
      ...arquivo.projetos[indice],
      ...dados,
      atualizadoEm: new Date().toISOString(),
    };
    arquivo.projetos[indice] = projeto;
    await writeJsonAtomic(ARQUIVO, arquivo);
    return projeto;
  });
}

export function removerProjeto(id: string): Promise<void> {
  return withLock(CHAVE, async () => {
    const arquivo = await ler();
    const restantes = arquivo.projetos.filter((p) => p.id !== id);
    if (restantes.length === arquivo.projetos.length) {
      throw new ErroProjeto("Projeto não encontrado.", 404);
    }
    await writeJsonAtomic(ARQUIVO, {
      projetos: ordenados(restantes).map((p, i) => ({ ...p, ordem: i })),
    });
  });
}

/** Recebe os ids na ordem desejada; ids ausentes vão para o fim, na ordem atual. */
export function reordenarProjetos(ids: string[]): Promise<Projeto[]> {
  return withLock(CHAVE, async () => {
    const arquivo = await ler();
    const posicao = new Map(ids.map((id, i) => [id, i]));
    const projetos = ordenados(arquivo.projetos)
      .map((p, i) => ({ p, chave: posicao.get(p.id) ?? ids.length + i }))
      .sort((a, b) => a.chave - b.chave)
      .map(({ p }, i) => ({ ...p, ordem: i }));
    await writeJsonAtomic(ARQUIVO, { projetos });
    return projetos;
  });
}
