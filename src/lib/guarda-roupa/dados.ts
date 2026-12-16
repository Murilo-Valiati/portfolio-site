import path from "path";
import crypto from "crypto";
import { promises as fs } from "fs";
import { readJson, withLock, writeJsonAtomic } from "@/lib/json-store";
import {
  CATEGORIAS,
  CLIMAS,
  ESTADOS,
  ORIGENS,
  type Campo,
  type Categoria,
  type Compra,
  type Medidas,
  type Peca,
  type Perfil,
} from "./tipos";

/**
 * Dados PRIVADOS do guarda-roupa: ficam em /data/guarda-roupa (volume do
 * container, fora do Git). Nada aqui é servido sem login; as fotos têm rota
 * própria com checagem de sessão (a /api/uploads do site é pública).
 */
const DATA_DIR = process.env.CONTENT_DATA_DIR || path.join(process.cwd(), ".data");
export const PASTA = path.join(DATA_DIR, "guarda-roupa");
export const PASTA_FOTOS = path.join(PASTA, "fotos");
const ARQ_PECAS = path.join(PASTA, "pecas.json");
const ARQ_COMPRAS = path.join(PASTA, "compras.json");
const ARQ_PERFIL = path.join(PASTA, "perfil.json");

export class ErroGuardaRoupa extends Error {
  constructor(mensagem: string, public status = 400) {
    super(mensagem);
  }
}

const agora = () => new Date().toISOString();
const novoId = () => crypto.randomUUID();

/* ------------------------------------------------------------------ */
/* Cadastro inicial (seção 12 do pedido): entra UMA vez, como rascunho. */
/* ------------------------------------------------------------------ */

function campo<T>(valor: T | null): Campo<T> {
  return { valor, origem: "eu" };
}

function pecaVazia(): Omit<Peca, "id" | "criadaEm" | "atualizadaEm"> {
  return {
    nome: campo<string>(null),
    categoria: campo<Categoria>(null),
    subcategoria: campo<string>(null),
    marca: campo<string>(null),
    modelo: campo<string>(null),
    referencia: campo<string>(null),
    corPrincipal: campo<string>(null),
    corSecundaria: campo<string>(null),
    tamanho: campo<string>(null),
    medidasReais: campo<Record<string, number>>(null),
    composicao: campo<string>(null),
    modelagem: campo<string>(null),
    formalidade: campo<number>(null),
    ocasioes: campo<string[]>(null),
    clima: campo<Peca["clima"]["valor"] & string>(null),
    cuidados: campo<string>(null),
    loja: campo<string>(null),
    link: campo<string>(null),
    conservacao: null,
    observacaoCaimento: "",
    avaliacao: null,
    fotos: [],
    compraId: null,
    precoPago: campo<number>(null),
    dataCompra: campo<string>(null),
    favorita: false,
    arquivada: false,
    rascunho: false,
  };
}

/**
 * Perfil começa VAZIO. Dados pessoais (medidas, inventário, preços) nunca
 * entram no código: o repositório é público. O cadastro inicial chega por
 * importação de arquivo (Ajustes → Importar), feita pelo próprio dono.
 */
function perfilVazio(): Perfil {
  return {
    sexo: "", idade: null, alturaCm: null, cidade: "", estrutura: "", caimento: "",
    estilos: [], cores: [], evitar: [], observacoes: "",
    medidas: [], tamanhosPorMarca: [], fotos: [], atualizadoEm: agora(),
  };
}

/* --------------------------- leitura --------------------------- */

interface ArqPecas {
  pecas: Peca[];
}

async function lerPecasArq(): Promise<ArqPecas> {
  return readJson<ArqPecas>(ARQ_PECAS, { pecas: [] });
}

export async function listarPecas(): Promise<Peca[]> {
  return (await lerPecasArq()).pecas;
}

export async function obterPeca(id: string): Promise<Peca | null> {
  return (await listarPecas()).find((p) => p.id === id) ?? null;
}

export async function listarCompras(): Promise<Compra[]> {
  return (await readJson<{ compras: Compra[] }>(ARQ_COMPRAS, { compras: [] })).compras;
}

export async function obterPerfil(): Promise<Perfil> {
  const p = await readJson<Perfil | null>(ARQ_PERFIL, null);
  if (p) return p;
  return withLock(ARQ_PERFIL, async () => {
    const atual = await readJson<Perfil | null>(ARQ_PERFIL, null);
    if (atual) return atual;
    const novo = perfilVazio();
    await writeJsonAtomic(ARQ_PERFIL, novo);
    return novo;
  });
}

/* --------------------------- validação --------------------------- */

const texto = (v: unknown, max = 300): string | null => {
  if (typeof v !== "string") return null;
  const t = v.trim().slice(0, max);
  return t ? t : null;
};
const numero = (v: unknown, min = 0, max = 1e7): number | null => {
  const n = typeof v === "string" ? Number(v.replace(",", ".")) : v;
  return typeof n === "number" && Number.isFinite(n) && n >= min && n <= max ? n : null;
};

function origemValida(o: unknown): (typeof ORIGENS)[number] {
  return ORIGENS.includes(o as never) ? (o as (typeof ORIGENS)[number]) : "eu";
}

function campoDe<T>(entrada: unknown, conv: (v: unknown) => T | null): Campo<T> {
  if (entrada && typeof entrada === "object" && "valor" in (entrada as object)) {
    const e = entrada as { valor: unknown; origem?: unknown; fonte?: unknown };
    const valor = conv(e.valor);
    const c: Campo<T> = { valor, origem: valor === null ? "eu" : origemValida(e.origem) };
    const fonte = texto(e.fonte, 500);
    if (fonte && valor !== null) c.fonte = fonte;
    return c;
  }
  return { valor: conv(entrada), origem: "eu" };
}

const urlValida = (v: unknown): string | null => {
  const t = texto(v, 1000);
  if (!t) return null;
  try {
    const u = new URL(t);
    return u.protocol === "https:" || u.protocol === "http:" ? u.toString() : null;
  } catch {
    return null;
  }
};

const nomeFoto = /^[a-f0-9-]{36}\.(webp|jpg|png)$/;

function sanitizarFotos(v: unknown): Peca["fotos"] {
  if (!Array.isArray(v)) return [];
  return v
    .filter(
      (f): f is { id?: unknown; arquivo: string; tipo?: unknown } =>
        !!f && typeof f === "object" && nomeFoto.test(String((f as { arquivo?: unknown }).arquivo))
    )
    .slice(0, 12)
    .map((f) => ({
      id: typeof f.id === "string" && f.id ? f.id.slice(0, 40) : novoId(),
      arquivo: f.arquivo,
      tipo: f.tipo === "etiqueta" ? "etiqueta" : "peca",
    }));
}

/** Converte o corpo enviado pela tela em campos de peça (o resto é do servidor). */
export function sanitizarPeca(e: Record<string, unknown>): Partial<Peca> {
  const r: Partial<Peca> = {};
  const tx = (k: keyof Peca, max?: number) => {
    if (k in e) (r as Record<string, unknown>)[k] = campoDe(e[k], (v) => texto(v, max));
  };
  (["nome", "subcategoria", "marca", "modelo", "referencia", "corPrincipal", "corSecundaria",
    "tamanho", "composicao", "modelagem", "cuidados", "loja"] as const).forEach((k) => tx(k));
  if ("categoria" in e)
    r.categoria = campoDe(e.categoria, (v) =>
      CATEGORIAS.includes(v as Categoria) ? (v as Categoria) : null
    );
  if ("clima" in e)
    r.clima = campoDe(e.clima, (v) => (CLIMAS.includes(v as never) ? (v as Peca["clima"]["valor"]) : null));
  if ("formalidade" in e)
    r.formalidade = campoDe(e.formalidade, (v) => {
      const n = numero(v, 1, 5);
      return n === null ? null : Math.round(n);
    });
  if ("ocasioes" in e)
    r.ocasioes = campoDe(e.ocasioes, (v) =>
      Array.isArray(v) ? v.map((x) => texto(x, 40)).filter((x): x is string => !!x).slice(0, 12) : null
    );
  if ("medidasReais" in e)
    r.medidasReais = campoDe(e.medidasReais, (v) => {
      if (!v || typeof v !== "object") return null;
      const out: Record<string, number> = {};
      for (const [k, n] of Object.entries(v as Record<string, unknown>).slice(0, 12)) {
        const chave = texto(k, 30);
        const val = numero(n, 0, 500);
        if (chave && val !== null) out[chave] = val;
      }
      return Object.keys(out).length ? out : null;
    });
  if ("link" in e) r.link = campoDe(e.link, urlValida);
  if ("precoPago" in e) r.precoPago = campoDe(e.precoPago, (v) => numero(v, 0, 1e6));
  if ("dataCompra" in e)
    r.dataCompra = campoDe(e.dataCompra, (v) => {
      const t = texto(v, 10);
      return t && /^\d{4}-\d{2}-\d{2}$/.test(t) ? t : null;
    });
  if ("conservacao" in e)
    r.conservacao = ESTADOS.includes(e.conservacao as never) ? (e.conservacao as Peca["conservacao"]) : null;
  if ("observacaoCaimento" in e) r.observacaoCaimento = texto(e.observacaoCaimento, 1000) ?? "";
  if ("avaliacao" in e) {
    const n = numero(e.avaliacao, 1, 5);
    r.avaliacao = n === null ? null : Math.round(n);
  }
  if ("fotos" in e) r.fotos = sanitizarFotos(e.fotos);
  if ("compraId" in e) r.compraId = texto(e.compraId, 40);
  for (const k of ["favorita", "arquivada", "rascunho"] as const) {
    if (k in e) r[k] = e[k] === true;
  }
  return r;
}

/* --------------------------- escrita --------------------------- */

export async function criarPeca(dados: Partial<Peca>): Promise<Peca> {
  if (!dados.nome?.valor) throw new ErroGuardaRoupa("Dê um nome à peça.");
  return withLock(ARQ_PECAS, async () => {
    const arq = await lerPecasArq();
    const t = agora();
    const peca: Peca = { ...pecaVazia(), ...dados, id: novoId(), criadaEm: t, atualizadaEm: t };
    arq.pecas.push(peca);
    await writeJsonAtomic(ARQ_PECAS, arq);
    return peca;
  });
}

export async function atualizarPeca(id: string, dados: Partial<Peca>): Promise<Peca> {
  return withLock(ARQ_PECAS, async () => {
    const arq = await lerPecasArq();
    const i = arq.pecas.findIndex((p) => p.id === id);
    if (i < 0) throw new ErroGuardaRoupa("Peça não encontrada.", 404);
    if (dados.nome && !dados.nome.valor) throw new ErroGuardaRoupa("A peça precisa de um nome.");
    const antiga = arq.pecas[i];
    const nova: Peca = { ...antiga, ...dados, id, criadaEm: antiga.criadaEm, atualizadaEm: agora() };
    arq.pecas[i] = nova;
    await writeJsonAtomic(ARQ_PECAS, arq);
    // Fotos que saíram da peça são apagadas do disco.
    const ficam = new Set(nova.fotos.map((f) => f.arquivo));
    await Promise.all(antiga.fotos.filter((f) => !ficam.has(f.arquivo)).map((f) => apagarFoto(f.arquivo)));
    return nova;
  });
}

/** Exclusão definitiva: remove a peça, as fotos dela e a referência na compra. */
export async function excluirPeca(id: string): Promise<void> {
  const peca = await obterPeca(id);
  if (!peca) throw new ErroGuardaRoupa("Peça não encontrada.", 404);
  await withLock(ARQ_PECAS, async () => {
    const arq = await lerPecasArq();
    arq.pecas = arq.pecas.filter((p) => p.id !== id);
    await writeJsonAtomic(ARQ_PECAS, arq);
  });
  await withLock(ARQ_COMPRAS, async () => {
    const arq = await readJson<{ compras: Compra[] }>(ARQ_COMPRAS, { compras: [] });
    arq.compras = arq.compras.map((c) => ({ ...c, itens: c.itens.filter((x) => x !== id) }));
    await writeJsonAtomic(ARQ_COMPRAS, arq);
  });
  await Promise.all(peca.fotos.map((f) => apagarFoto(f.arquivo)));
}

export async function salvarCompra(entrada: Record<string, unknown>, id?: string): Promise<Compra> {
  return withLock(ARQ_COMPRAS, async () => {
    const arq = await readJson<{ compras: Compra[] }>(ARQ_COMPRAS, { compras: [] });
    const existente = id ? arq.compras.find((c) => c.id === id) : undefined;
    if (id && !existente) throw new ErroGuardaRoupa("Compra não encontrada.", 404);
    const data = texto(entrada.data, 10);
    const compra: Compra = {
      id: existente?.id ?? novoId(),
      data: data && /^\d{4}-\d{2}-\d{2}$/.test(data) ? data : null,
      loja: texto(entrada.loja, 120),
      total: numero(entrada.total, 0, 1e6),
      observacao: texto(entrada.observacao, 1000) ?? "",
      itens: Array.isArray(entrada.itens)
        ? entrada.itens.map((x) => texto(x, 40)).filter((x): x is string => !!x).slice(0, 50)
        : existente?.itens ?? [],
      criadaEm: existente?.criadaEm ?? agora(),
    };
    arq.compras = existente ? arq.compras.map((c) => (c.id === compra.id ? compra : c)) : [...arq.compras, compra];
    await writeJsonAtomic(ARQ_COMPRAS, arq);
    return compra;
  });
}

const CHAVES_MEDIDAS = [
  "pesoKg",
  "peitoCm",
  "cinturaUmbigoCm",
  "quadrilCm",
  "peCinturaCalcaCm",
  "cinturaOmbroCm",
  "comprimentoPeCm",
  "ombroCm",
  "pescocoCm",
  "bracoComprimentoCm",
  "bracoCircCm",
  "mangaCm",
  "coxaCm",
  "entrepernaCm",
  "cinturaCalcaCm",
] as const;

/**
 * Salva o perfil. Medidas nunca são sobrescritas: se mudaram, entra uma nova
 * linha no histórico com a data de hoje.
 */
export async function salvarPerfil(e: Record<string, unknown>): Promise<Perfil> {
  const atual = await obterPerfil();
  return withLock(ARQ_PERFIL, async () => {
    const lista = (v: unknown, max = 20) =>
      Array.isArray(v) ? v.map((x) => texto(x, 80)).filter((x): x is string => !!x).slice(0, max) : [];
    const p: Perfil = { ...atual };
    if ("sexo" in e) p.sexo = texto(e.sexo, 40) ?? "";
    if ("idade" in e) p.idade = numero(e.idade, 1, 120);
    if ("alturaCm" in e) p.alturaCm = numero(e.alturaCm, 50, 250);
    if ("cidade" in e) p.cidade = texto(e.cidade, 80) ?? "";
    if ("estrutura" in e) p.estrutura = texto(e.estrutura, 500) ?? "";
    if ("caimento" in e) p.caimento = texto(e.caimento, 500) ?? "";
    if ("observacoes" in e) p.observacoes = texto(e.observacoes, 2000) ?? "";
    if ("estilos" in e) p.estilos = lista(e.estilos);
    if ("cores" in e) p.cores = lista(e.cores);
    if ("evitar" in e) p.evitar = lista(e.evitar);
    if ("tamanhosPorMarca" in e && Array.isArray(e.tamanhosPorMarca)) {
      p.tamanhosPorMarca = e.tamanhosPorMarca.slice(0, 100).flatMap((t) => {
        if (!t || typeof t !== "object") return [];
        const o = t as Record<string, unknown>;
        const marca = texto(o.marca, 60);
        const tamanho = texto(o.tamanho, 20);
        if (!marca || !tamanho) return [];
        return [{
          id: texto(o.id, 40) ?? novoId(),
          marca,
          tamanho,
          peca: texto(o.peca, 60) ?? "",
          modelagem: texto(o.modelagem, 60) ?? "",
          observacao: texto(o.observacao, 300) ?? "",
        }];
      });
    }
    if ("fotos" in e && Array.isArray(e.fotos)) {
      const antigas = new Map(atual.fotos.map((f) => [f.arquivo, f]));
      p.fotos = e.fotos.slice(0, 30).flatMap((f) => {
        if (!f || typeof f !== "object") return [];
        const o = f as Record<string, unknown>;
        const arquivo = String(o.arquivo ?? "");
        if (!nomeFoto.test(arquivo)) return [];
        return [{
          id: texto(o.id, 40) ?? novoId(),
          arquivo,
          autorizadaParaIA: o.autorizadaParaIA === true,
          descricao: texto(o.descricao, 200) ?? "",
          data: antigas.get(arquivo)?.data ?? agora(),
        }];
      });
      const ficam = new Set(p.fotos.map((f) => f.arquivo));
      await Promise.all(atual.fotos.filter((f) => !ficam.has(f.arquivo)).map((f) => apagarFoto(f.arquivo)));
    }
    if ("medidas" in e && e.medidas && typeof e.medidas === "object") {
      const m = e.medidas as Record<string, unknown>;
      const ultima = atual.medidas[atual.medidas.length - 1];
      const nova: Medidas = {
        data: agora(),
        pesoKg: null, peitoCm: null, cinturaUmbigoCm: null, quadrilCm: null,
        peCinturaCalcaCm: null, cinturaOmbroCm: null, comprimentoPeCm: null,
        calcado: texto(m.calcado, 30) ?? "",
      };
      for (const k of CHAVES_MEDIDAS) nova[k] = numero(m[k], 0, 400);
      const mudou =
        !ultima ||
        nova.calcado !== ultima.calcado ||
        CHAVES_MEDIDAS.some((k) => (nova[k] ?? null) !== (ultima[k] ?? null));
      if (mudou) p.medidas = [...atual.medidas, nova];
    }
    p.atualizadoEm = agora();
    await writeJsonAtomic(ARQ_PERFIL, p);
    return p;
  });
}

/* ----------------------------- fotos ----------------------------- */

export const TIPOS_FOTO: Record<string, string> = {
  "image/webp": "webp",
  "image/jpeg": "jpg",
  "image/png": "png",
};
export const LIMITE_FOTO = 5 * 1024 * 1024;

export function caminhoFoto(arquivo: string): string | null {
  return nomeFoto.test(arquivo) ? path.join(PASTA_FOTOS, arquivo) : null;
}

export async function gravarFoto(bytes: Buffer, tipo: string): Promise<string> {
  const ext = TIPOS_FOTO[tipo];
  if (!ext) throw new ErroGuardaRoupa("Envie uma imagem WEBP, JPG ou PNG.");
  if (bytes.length > LIMITE_FOTO) throw new ErroGuardaRoupa("A foto passou de 5 MB.");
  await fs.mkdir(PASTA_FOTOS, { recursive: true });
  const arquivo = `${novoId()}.${ext}`;
  await fs.writeFile(path.join(PASTA_FOTOS, arquivo), bytes);
  return arquivo;
}

export async function apagarFoto(arquivo: string): Promise<void> {
  const c = caminhoFoto(arquivo);
  if (c) await fs.rm(c, { force: true });
}

/** Apaga TUDO do módulo (peças, compras, perfil e fotos). */
export async function apagarTudo(): Promise<void> {
  await withLock(ARQ_PECAS, () =>
    withLock(ARQ_COMPRAS, () =>
      withLock(ARQ_PERFIL, async () => {
        await fs.rm(PASTA, { recursive: true, force: true });
        await writeJsonAtomic(ARQ_PERFIL, perfilVazio());
      })
    )
  );
}

/**
 * Importa um arquivo no formato da exportação ({perfil, pecas, compras}).
 * Peças ganham ids novos e entram como estão no arquivo (o campo "rascunho"
 * do arquivo é respeitado); fotos não vêm por aqui. Medidas entram no
 * histórico; nada existente é apagado.
 */
export async function importar(e: Record<string, unknown>): Promise<{ pecas: number; compras: number; perfil: boolean }> {
  const mapa = new Map<string, string>();
  let nPecas = 0;
  for (const bruta of Array.isArray(e.pecas) ? e.pecas.slice(0, 2000) : []) {
    if (!bruta || typeof bruta !== "object") continue;
    const o = bruta as Record<string, unknown>;
    const dados = sanitizarPeca(o);
    delete dados.fotos;
    delete dados.compraId;
    if (!dados.nome?.valor) continue;
    const nova = await criarPeca(dados);
    if (typeof o.id === "string") mapa.set(o.id, nova.id);
    nPecas++;
  }
  let nCompras = 0;
  for (const bruta of Array.isArray(e.compras) ? e.compras.slice(0, 500) : []) {
    if (!bruta || typeof bruta !== "object") continue;
    const o = bruta as Record<string, unknown>;
    const itens = (Array.isArray(o.itens) ? o.itens : []).map((x) => mapa.get(String(x))).filter((x): x is string => !!x);
    const compra = await salvarCompra({ ...o, itens });
    for (const id of itens) await atualizarPeca(id, { compraId: compra.id });
    nCompras++;
  }
  let perfil = false;
  if (e.perfil && typeof e.perfil === "object") {
    const p = { ...(e.perfil as Record<string, unknown>) };
    delete p.fotos;
    if (Array.isArray(p.medidas)) p.medidas = p.medidas[p.medidas.length - 1];
    await salvarPerfil(p);
    perfil = true;
  }
  return { pecas: nPecas, compras: nCompras, perfil };
}
