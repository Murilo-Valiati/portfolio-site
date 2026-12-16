/**
 * Guarda-roupa (fase 1a). Tipos compartilhados entre servidor e telas.
 * Ver docs/guarda-roupa/PROPOSTA.md.
 */

/** De onde veio um valor. "ia" = sugestão ainda não confirmada (fase 1b). */
export const ORIGENS = ["eu", "etiqueta", "ia", "loja"] as const;
export type Origem = (typeof ORIGENS)[number];

export interface Campo<T> {
  valor: T | null;
  origem: Origem;
  /** URL ou id de foto que comprova o valor (etiqueta, página da loja). */
  fonte?: string;
}

export const CATEGORIAS = [
  "camisetas",
  "camisas",
  "polos",
  "calcas",
  "bermudas",
  "blazers",
  "casacos",
  "calcados",
  "cintos",
  "relogios",
  "acessorios",
] as const;
export type Categoria = (typeof CATEGORIAS)[number];

export const ROTULO_CATEGORIA: Record<Categoria, string> = {
  camisetas: "Camisetas",
  camisas: "Camisas",
  polos: "Polos",
  calcas: "Calças",
  bermudas: "Bermudas",
  blazers: "Blazers",
  casacos: "Casacos",
  calcados: "Calçados",
  cintos: "Cintos",
  relogios: "Relógios",
  acessorios: "Outros acessórios",
};

export const CLIMAS = ["calor", "meia-estacao", "frio", "qualquer"] as const;
export type Clima = (typeof CLIMAS)[number];
export const ROTULO_CLIMA: Record<Clima, string> = {
  calor: "Calor",
  "meia-estacao": "Meia-estação",
  frio: "Frio",
  qualquer: "Qualquer clima",
};

export const OCASIOES = [
  "trabalho",
  "igreja",
  "casamento",
  "reuniao",
  "evento-social",
  "passeio",
  "viagem",
  "dia-a-dia",
] as const;
export const ROTULO_OCASIAO: Record<(typeof OCASIOES)[number], string> = {
  trabalho: "Trabalho",
  igreja: "Igreja",
  casamento: "Casamento",
  reuniao: "Reunião",
  "evento-social": "Evento social",
  passeio: "Passeio",
  viagem: "Viagem",
  "dia-a-dia": "Dia a dia",
};

export const ESTADOS = ["nova", "otimo", "bom", "desgastada"] as const;
export const ROTULO_ESTADO: Record<(typeof ESTADOS)[number], string> = {
  nova: "Nova",
  otimo: "Ótimo",
  bom: "Bom",
  desgastada: "Desgastada",
};

export interface FotoPeca {
  id: string;
  arquivo: string;
  tipo: "peca" | "etiqueta";
}

export interface Peca {
  id: string;
  nome: Campo<string>;
  categoria: Campo<Categoria>;
  subcategoria: Campo<string>;
  marca: Campo<string>;
  modelo: Campo<string>;
  referencia: Campo<string>;
  corPrincipal: Campo<string>;
  corSecundaria: Campo<string>;
  tamanho: Campo<string>;
  /** Medidas reais da peça, em cm (ex.: {"cintura": 82, "comprimento": 101}). */
  medidasReais: Campo<Record<string, number>>;
  composicao: Campo<string>;
  modelagem: Campo<string>;
  /** 1 = muito casual … 5 = social. */
  formalidade: Campo<number>;
  ocasioes: Campo<string[]>;
  clima: Campo<Clima>;
  cuidados: Campo<string>;
  loja: Campo<string>;
  link: Campo<string>;
  conservacao: (typeof ESTADOS)[number] | null;
  observacaoCaimento: string;
  avaliacao: number | null;
  fotos: FotoPeca[];
  /** Compra a que pertence. O preço individual só existe se você souber. */
  compraId: string | null;
  precoPago: Campo<number>;
  dataCompra: Campo<string>;
  favorita: boolean;
  arquivada: boolean;
  /** Cadastro inicial ainda não confirmado por você. */
  rascunho: boolean;
  criadaEm: string;
  atualizadaEm: string;
}

export interface Compra {
  id: string;
  data: string | null;
  loja: string | null;
  /** Total pago pela compra inteira (ex.: dois calçados + cinto). */
  total: number | null;
  observacao: string;
  itens: string[];
  criadaEm: string;
}

export interface Medidas {
  data: string;
  pesoKg: number | null;
  peitoCm: number | null;
  cinturaUmbigoCm: number | null;
  quadrilCm: number | null;
  peCinturaCalcaCm: number | null;
  cinturaOmbroCm: number | null;
  comprimentoPeCm: number | null;
  ombroCm?: number | null;
  pescocoCm?: number | null;
  bracoComprimentoCm?: number | null;
  bracoCircCm?: number | null;
  mangaCm?: number | null;
  coxaCm?: number | null;
  entrepernaCm?: number | null;
  cinturaCalcaCm?: number | null;
  calcado: string;
}

export interface TamanhoPorMarca {
  id: string;
  marca: string;
  peca: string;
  modelagem: string;
  tamanho: string;
  observacao: string;
}

export interface FotoPessoal {
  id: string;
  arquivo: string;
  /** Só fotos marcadas podem ir para um serviço de IA (fase 2). */
  autorizadaParaIA: boolean;
  descricao: string;
  data: string;
}

export interface Perfil {
  sexo: string;
  idade: number | null;
  alturaCm: number | null;
  cidade: string;
  estrutura: string;
  caimento: string;
  estilos: string[];
  cores: string[];
  evitar: string[];
  observacoes: string;
  medidas: Medidas[];
  tamanhosPorMarca: TamanhoPorMarca[];
  fotos: FotoPessoal[];
  atualizadoEm: string;
}
