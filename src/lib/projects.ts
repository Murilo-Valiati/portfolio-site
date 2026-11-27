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
  /** Demo montada com dados fictícios: nunca vira link nem iframe do sistema real. */
  dadosFicticios: boolean;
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
  /** Lotes de projetos iniciais já aplicados (não reaplica se forem apagados). */
  sementes?: string[];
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

  // Sistema real com dados sensíveis: a demo só pode ser vídeo ou imagens.
  const dadosFicticios = b.dadosFicticios === true;
  const tipoFinal: TipoDemo =
    dadosFicticios && (demoTipo === "iframe" || demoTipo === "link")
      ? "imagens"
      : demoTipo;
  const demoUrl = dadosFicticios && tipoFinal !== "video" ? "" : texto(b.demoUrl, 500);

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
      demoTipo: tipoFinal,
      demoUrl,
      codigoUrl: dadosFicticios ? "" : texto(b.codigoUrl, 500),
      capa: texto(b.capa, 500),
      galeria: lista(b.galeria, 12, 500),
      destaque: b.destaque === true,
      publicado: b.publicado === true,
      dadosFicticios,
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
      dadosFicticios: false,
      criadoEm: agora,
      atualizadoEm: agora,
    };
  });

  const arquivo = { projetos };
  await writeJsonAtomic(ARQUIVO, arquivo);
  return arquivo;
}

const SEMENTE_INICIAIS = "iniciais-2026-11";

/**
 * Projetos iniciais do portfólio, cadastrados como RASCUNHO para o dono
 * revisar os textos antes de publicar. Roda uma única vez (marcada em
 * `sementes`); apagar um deles no painel não o traz de volta.
 */
const INICIAIS: (Pick<ProjetoEntrada, "slug" | "titulo" | "resumo" | "stack"> &
  Partial<ProjetoEntrada>)[] = [
  {
    slug: "brasa",
    titulo: "Brasa",
    resumo:
      "Idle RPG de navegador em JavaScript puro, com save na nuvem pelo Firebase.",
    stack: ["JavaScript", "Firebase"],
    status: "ativo",
    demoTipo: "iframe",
    demoUrl: "https://muchen-b5e48.web.app/",
    codigoUrl: "https://github.com/Murilo-Valiati/brasa-idle-rpg",
    destaque: true,
  },
  {
    slug: "plasma-studio-3d",
    titulo: "Plasma Studio 3D",
    resumo: "Site de impressão 3D feito para um cliente em Palmas-TO.",
    stack: [],
    status: "ativo",
    demoTipo: "iframe",
    demoUrl: "https://plasma-studio-3d.vercel.app/",
    destaque: true,
  },
  {
    slug: "pipeline-de-notas",
    titulo: "Pipeline de Notas",
    resumo:
      "Um toque nas costas do iPhone grava um áudio, que é transcrito e estruturado com a Gemini API e vira tarefa automaticamente no Reclaim.ai.",
    solucao:
      "Atalho Back Tap no iPhone → áudio → transcrição e estruturação com a Gemini API → tarefas criadas automaticamente no Reclaim.ai.",
    stack: ["Atalhos do iOS", "Gemini API", "Reclaim.ai"],
    status: "ativo",
    demoTipo: "video",
    demoUrl: "",
  },
  {
    slug: "portal-avf",
    titulo: "Portal AVF",
    resumo:
      "Portal interno de escritório contábil: LCDPR, chamados de TI, gestão de TI, legalização, financeiro, usuários e acessos.",
    stack: [],
    status: "em-desenvolvimento",
    demoTipo: "imagens",
    dadosFicticios: true,
  },
];

function aplicarIniciais(arquivo: Arquivo): boolean {
  if (arquivo.sementes?.includes(SEMENTE_INICIAIS)) return false;
  const agora = new Date().toISOString();
  let ordem = arquivo.projetos.reduce((m, p) => Math.max(m, p.ordem), -1);

  for (const inicial of INICIAIS) {
    if (arquivo.projetos.some((p) => p.slug === inicial.slug)) continue;
    arquivo.projetos.push({
      problema: "",
      solucao: "",
      aprendizados: "",
      status: "em-desenvolvimento",
      demoTipo: "link",
      demoUrl: "",
      codigoUrl: "",
      capa: "",
      galeria: [],
      destaque: false,
      dadosFicticios: false,
      ...inicial,
      publicado: false,
      id: crypto.randomUUID(),
      ordem: ++ordem,
      criadoEm: agora,
      atualizadoEm: agora,
    });
  }

  // "Este portfólio": o texto migrado ainda descrevia a hospedagem antiga.
  const portfolio = arquivo.projetos.find(
    (p) => p.slug === "portfolio-pessoal-com-deploy-automatizado"
  );
  if (portfolio && /AWS/i.test(`${portfolio.resumo} ${portfolio.solucao}`)) {
    const descricao =
      "Site pessoal construído com Next.js e TypeScript, containerizado com Docker e publicado por GitHub Actions em um VPS com Caddy. Inclui painel administrativo próprio (autenticação por sessão, upload de imagem) para editar o conteúdo e os projetos sem mexer no código.";
    portfolio.resumo = descricao;
    portfolio.solucao = descricao;
    portfolio.stack = portfolio.stack.map((t) => (t === "AWS" ? "VPS" : t));
    portfolio.codigoUrl ||= "https://github.com/Murilo-Valiati/portfolio-site";
    portfolio.atualizadoEm = agora;
  }

  arquivo.sementes = [...(arquivo.sementes || []), SEMENTE_INICIAIS];
  return true;
}

async function ler(): Promise<Arquivo> {
  const bruto = (await existe())
    ? await readJson<Arquivo>(ARQUIVO, { projetos: [] })
    : await semear();
  const arquivo: Arquivo = {
    sementes: Array.isArray(bruto.sementes) ? bruto.sementes : [],
    // Registros gravados antes de um campo existir ganham o padrão dele.
    projetos: (Array.isArray(bruto.projetos) ? bruto.projetos : []).map((p) => ({
      ...p,
      dadosFicticios: p.dadosFicticios === true,
    })),
  };
  if (aplicarIniciais(arquivo)) await writeJsonAtomic(ARQUIVO, arquivo);
  return arquivo;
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
      ...arquivo,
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
    await writeJsonAtomic(ARQUIVO, { ...arquivo, projetos });
    return projetos;
  });
}
