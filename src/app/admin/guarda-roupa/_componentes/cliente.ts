"use client";

import type { Campo, Compra, Peca, Perfil } from "@/lib/guarda-roupa/tipos";

const API = "/api/admin/guarda-roupa";

export const urlFoto = (arquivo: string) => `${API}/fotos/${arquivo}`;

async function pedir<T>(caminho: string, opcoes?: RequestInit): Promise<T> {
  const r = await fetch(API + caminho, { cache: "no-store", ...opcoes });
  if (r.status === 401) {
    window.location.assign("/admin/login");
    throw new Error("Sessão expirada.");
  }
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.error || `Erro ${r.status}.`);
  return j as T;
}

const json = (metodo: string, dados: unknown): RequestInit => ({
  method: metodo,
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify(dados),
});

export const api = {
  listar: () => pedir<{ pecas: Peca[]; compras: Compra[] }>("/pecas"),
  obter: (id: string) => pedir<{ peca: Peca }>(`/pecas/${id}`),
  criar: (dados: Partial<Peca>) => pedir<{ peca: Peca }>("/pecas", json("POST", dados)),
  atualizar: (id: string, dados: Partial<Peca>) => pedir<{ peca: Peca }>(`/pecas/${id}`, json("PATCH", dados)),
  excluir: (id: string) => pedir<{ ok: true }>(`/pecas/${id}`, { method: "DELETE" }),
  perfil: () => pedir<{ perfil: Perfil }>("/perfil"),
  salvarPerfil: (dados: Partial<Omit<Perfil, "medidas">> & { medidas?: unknown }) =>
    pedir<{ perfil: Perfil }>("/perfil", json("PUT", dados)),
  salvarCompra: (dados: Partial<Compra>) => pedir<{ compra: Compra }>("/compras", json("POST", dados)),
  importar: (dados: unknown) =>
    pedir<{ pecas: number; compras: number; perfil: boolean }>("/importar", json("POST", dados)),
  iaEstado: () =>
    pedir<{ ligada: boolean; motivo: string | null; motor: string; modelo: string; tetoUsd: number;
      uso: { chamadas: number; custoUsd: number } }>("/ia/estado"),
  iaClassificar: (fotos: { arquivo: string; tipo: string }[]) =>
    pedir<{ sugestao: Record<string, { valor: string | null; origem: "etiqueta" | "foto" | null } | string>;
      uso: { custoUsd: number } }>("/ia/classificar", json("POST", { fotos })),
  apagarTudo: (confirmacao: string) => pedir<{ ok: true }>("/apagar-tudo", json("POST", { confirmacao })),
  async enviarFoto(arquivo: File): Promise<string> {
    const pronta = await prepararFoto(arquivo);
    const form = new FormData();
    form.append("foto", pronta);
    return (await pedir<{ arquivo: string }>("/fotos", { method: "POST", body: form })).arquivo;
  },
};

/**
 * Refaz a foto no próprio aparelho antes de enviar: lado maior até 1600 px,
 * WEBP (ou JPEG onde o navegador não gera WEBP). Redesenhar a imagem descarta
 * os metadados EXIF, inclusive a localização GPS das fotos do iPhone.
 */
export async function prepararFoto(arquivo: File, ladoMax = 1600): Promise<File> {
  const imagem = await createImageBitmap(arquivo);
  const escala = Math.min(1, ladoMax / Math.max(imagem.width, imagem.height));
  const w = Math.round(imagem.width * escala);
  const h = Math.round(imagem.height * escala);
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Este navegador não conseguiu processar a foto.");
  ctx.drawImage(imagem, 0, 0, w, h);
  imagem.close();
  const gerar = (tipo: string) =>
    new Promise<Blob | null>((ok) => canvas.toBlob(ok, tipo, 0.85));
  let blob = await gerar("image/webp");
  if (!blob || blob.type !== "image/webp") blob = await gerar("image/jpeg");
  if (!blob) throw new Error("Não foi possível preparar a foto.");
  const ext = blob.type === "image/webp" ? "webp" : "jpg";
  return new File([blob], `foto.${ext}`, { type: blob.type });
}

/** Lê o valor de um campo com origem. */
export const v = <T,>(c: Campo<T> | undefined): T | null => (c ? c.valor : null);

/** Monta um campo "confirmado por você". */
export const meu = <T,>(valor: T | null | undefined): Campo<T> => ({
  valor: valor === undefined || valor === "" ? null : (valor as T),
  origem: "eu",
});

export const reais = (n: number | null | undefined) =>
  n === null || n === undefined
    ? "—"
    : n.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
