"use client";

import { useEffect, useRef, useState } from "react";
import {
  CATEGORIAS,
  CLIMAS,
  ESTADOS,
  OCASIOES,
  ROTULO_CATEGORIA,
  ROTULO_CLIMA,
  ROTULO_ESTADO,
  ROTULO_OCASIAO,
  type Campo,
  type Compra,
  type FotoPeca,
  type Peca,
} from "@/lib/guarda-roupa/tipos";
import { api, reais, urlFoto } from "./cliente";

/** Campos editáveis que guardam origem (eu / etiqueta / ia / loja). */
type ChaveCampo = {
  [K in keyof Peca]: Peca[K] extends Campo<unknown> ? K : never;
}[keyof Peca];

export type Rascunho = Partial<Peca>;

const vazio = <T,>(): Campo<T> => ({ valor: null, origem: "eu" });

const ROTULO_ORIGEM: Record<string, string> = {
  etiqueta: "da etiqueta",
  ia: "sugestão da IA · confirme",
  loja: "da loja",
};

function MarcaOrigem({ c }: { c?: Campo<unknown> }) {
  if (!c || c.valor === null || c.origem === "eu") return null;
  return (
    <span
      className={`ml-2 text-[10.5px] uppercase tracking-[0.1em] ${
        c.origem === "ia" ? "text-amber-600 dark:text-amber-400" : "opacity-50"
      }`}
    >
      {ROTULO_ORIGEM[c.origem]}
    </span>
  );
}

const rotulo = "block text-[11.5px] uppercase tracking-[0.12em] opacity-55";
const entrada =
  "mt-1.5 w-full border-b border-[var(--color-border)] bg-transparent py-2 text-[16px] outline-none focus:border-[var(--color-foreground)]";

function Secao({ titulo, children }: { titulo: string; children: React.ReactNode }) {
  return (
    <section className="mt-12">
      <h2 className="font-[family-name:var(--font-display)] text-[21px] font-medium">{titulo}</h2>
      <div className="mt-5 grid gap-x-8 gap-y-6 sm:grid-cols-2">{children}</div>
    </section>
  );
}

export function FormPeca({
  inicial,
  compra,
  pecasDaCompra,
  aoSalvar,
  textoBotao,
}: {
  inicial: Rascunho;
  compra?: Compra | null;
  pecasDaCompra?: number;
  aoSalvar: (dados: Rascunho) => Promise<void>;
  textoBotao: string;
}) {
  const [d, setD] = useState<Rascunho>(inicial);
  const [enviandoFoto, setEnviandoFoto] = useState(false);
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState("");
  const inputFoto = useRef<HTMLInputElement>(null);
  const tipoFoto = useRef<FotoPeca["tipo"]>("peca");
  const [ia, setIa] = useState<{ ligada: boolean; motivo: string | null } | null>(null);
  const [lendo, setLendo] = useState(false);
  const [notaIa, setNotaIa] = useState("");

  useEffect(() => {
    api.iaEstado().then(setIa, () => setIa(null));
  }, []);

  /**
   * Pede sugestões à IA e aplica só onde o campo está vazio ou ainda não foi
   * confirmado por você. Cada valor fica marcado (etiqueta / IA) até você mexer.
   */
  async function preencherComIa() {
    setLendo(true);
    setErro("");
    setNotaIa("");
    try {
      const { sugestao } = await api.iaClassificar((d.fotos ?? []).map((f) => ({ arquivo: f.arquivo, tipo: f.tipo })));
      const fotoEtiqueta = (d.fotos ?? []).find((f) => f.tipo === "etiqueta")?.arquivo;
      let n = 0;
      setD((x) => {
        const novo: Rascunho = { ...x, rascunho: true };
        for (const [k, s] of Object.entries(sugestao)) {
          if (typeof s === "string" || !s.valor || !s.origem) continue;
          const atual = x[k as ChaveCampo] as Campo<unknown> | undefined;
          if (atual && atual.valor !== null && atual.origem === "eu") continue;
          (novo as Record<string, unknown>)[k] =
            s.origem === "etiqueta"
              ? { valor: s.valor, origem: "etiqueta", ...(fotoEtiqueta ? { fonte: fotoEtiqueta } : {}) }
              : { valor: s.valor, origem: "ia" };
          n++;
        }
        return novo;
      });
      const obs = typeof sugestao.observacoes === "string" ? sugestao.observacoes : "";
      setNotaIa(`${n ? "Campos sugeridos marcados abaixo; confira antes de salvar." : "A IA não identificou nada novo."}${obs ? " " + obs : ""}`);
    } catch (err) {
      setErro(err instanceof Error ? err.message : "A IA não respondeu.");
    } finally {
      setLendo(false);
    }
  }

  const c = <K extends ChaveCampo>(k: K) => (d[k] as Campo<unknown> | undefined) ?? vazio();
  /** Mudar um valor à mão o torna "confirmado por você". */
  const set = <K extends ChaveCampo>(k: K, valor: unknown) =>
    setD((x) => ({ ...x, [k]: { valor: valor === "" ? null : valor, origem: "eu" } }));
  const txt = (k: ChaveCampo) => (c(k).valor as string | null) ?? "";

  // Função que devolve JSX (não um componente): um componente declarado aqui
  // dentro seria recriado a cada tecla e o campo perderia o foco.
  function campoTexto(k: ChaveCampo, label: string, dica?: string) {
    return (
      <label key={k}>
        <span className={rotulo}>
          {label}
          <MarcaOrigem c={c(k)} />
        </span>
        <input className={entrada} value={txt(k)} placeholder={dica} onChange={(e) => set(k, e.target.value)} />
      </label>
    );
  }

  async function escolherFoto(e: React.ChangeEvent<HTMLInputElement>) {
    const arquivos = Array.from(e.target.files ?? []);
    e.target.value = "";
    if (!arquivos.length) return;
    setEnviandoFoto(true);
    setErro("");
    try {
      for (const a of arquivos) {
        const arquivo = await api.enviarFoto(a);
        setD((x) => ({
          ...x,
          fotos: [...(x.fotos ?? []), { id: crypto.randomUUID(), arquivo, tipo: tipoFoto.current }],
        }));
      }
    } catch (err) {
      setErro(err instanceof Error ? err.message : "Falha ao enviar a foto.");
    } finally {
      setEnviandoFoto(false);
    }
  }

  async function salvar(e: React.FormEvent) {
    e.preventDefault();
    setSalvando(true);
    setErro("");
    try {
      await aoSalvar(d);
    } catch (err) {
      setErro(err instanceof Error ? err.message : "Não foi possível salvar.");
      setSalvando(false);
    }
  }

  const medidasTexto = Object.entries((c("medidasReais").valor as Record<string, number> | null) ?? {})
    .map(([k, n]) => `${k} ${String(n).replace(".", ",")}`)
    .join("; ");
  const [medidasCampo, setMedidasCampo] = useState(medidasTexto);
  function aplicarMedidas(t: string) {
    setMedidasCampo(t);
    const obj: Record<string, number> = {};
    for (const parte of t.split(/[;\n]/)) {
      const m = parte.trim().match(/^(.+?)\s+(\d+(?:[.,]\d+)?)\s*(cm)?$/i);
      if (m) obj[m[1].trim()] = Number(m[2].replace(",", "."));
    }
    set("medidasReais", Object.keys(obj).length ? obj : null);
  }

  const ocasioes = (c("ocasioes").valor as string[] | null) ?? [];
  const formalidade = c("formalidade").valor as number | null;
  const fotos = d.fotos ?? [];

  return (
    <form onSubmit={salvar}>
      {/* Fotos */}
      <section>
        <div className="no-scrollbar -mx-5 flex gap-3 overflow-x-auto px-5 sm:mx-0 sm:px-0">
          {fotos.map((f) => (
            <figure key={f.id} className="relative w-40 shrink-0 sm:w-48">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={urlFoto(f.arquivo)} alt="" className="aspect-[4/5] w-full object-cover" />
              <figcaption className="mt-1.5 flex items-center justify-between text-[11.5px] opacity-60">
                {f.tipo === "etiqueta" ? "Etiqueta" : "Peça"}
                <button
                  type="button"
                  onClick={() => setD((x) => ({ ...x, fotos: (x.fotos ?? []).filter((y) => y.id !== f.id) }))}
                  className="underline-offset-2 hover:underline"
                >
                  remover
                </button>
              </figcaption>
            </figure>
          ))}
          {(["peca", "etiqueta"] as const).map((t) => (
            <button
              key={t}
              type="button"
              disabled={enviandoFoto}
              onClick={() => {
                tipoFoto.current = t;
                inputFoto.current?.click();
              }}
              className="flex aspect-[4/5] w-40 shrink-0 flex-col items-center justify-center gap-1 bg-[var(--color-surface)] text-[13px] opacity-80 transition hover:opacity-100 disabled:opacity-40 sm:w-48"
            >
              <span className="text-[26px] font-light">+</span>
              {enviandoFoto ? "Enviando…" : t === "peca" ? "Foto da peça" : "Foto da etiqueta"}
            </button>
          ))}
        </div>
        <input ref={inputFoto} type="file" accept="image/*" multiple hidden onChange={escolherFoto} />
        <p className="mt-3 text-[12px] opacity-45">
          A foto é reduzida e perde a localização no próprio celular antes de subir. Fica numa pasta privada.
        </p>
        {fotos.length > 0 && ia?.ligada && (
          <button
            type="button"
            onClick={preencherComIa}
            disabled={lendo || enviandoFoto}
            className="mt-4 rounded-full bg-[var(--color-surface)] px-5 py-2.5 text-[14px] transition hover:opacity-80 disabled:opacity-50"
          >
            {lendo ? "Lendo as fotos…" : "Preencher com IA"}
          </button>
        )}
        {fotos.length > 0 && ia && !ia.ligada && (
          <p className="mt-3 text-[12px] opacity-45">IA: {ia.motivo}</p>
        )}
        {notaIa && <p className="mt-3 text-[13px] text-amber-700 dark:text-amber-400">{notaIa}</p>}
      </section>

      <Secao titulo="A peça">
        {campoTexto("nome", "Nome", "Ex.: Camisa oxford branca")}
        <label>
          <span className={rotulo}>
            Categoria
            <MarcaOrigem c={c("categoria")} />
          </span>
          <select className={entrada} value={txt("categoria")} onChange={(e) => set("categoria", e.target.value)}>
            <option value="">—</option>
            {CATEGORIAS.map((k) => (
              <option key={k} value={k}>
                {ROTULO_CATEGORIA[k]}
              </option>
            ))}
          </select>
        </label>
        {campoTexto("subcategoria", "Subcategoria", "Ex.: chino, oxford, derby")}
        {campoTexto("marca", "Marca")}
        {campoTexto("modelo", "Modelo")}
        {campoTexto("referencia", "Referência")}
        {campoTexto("tamanho", "Tamanho", "Como está na etiqueta")}
        {campoTexto("modelagem", "Modelagem", "Ex.: slim, regular, reta")}
      </Secao>

      <Secao titulo="Cor e tecido">
        {campoTexto("corPrincipal", "Cor principal")}
        {campoTexto("corSecundaria", "Cor secundária")}
        {campoTexto("composicao", "Composição", "Só o que a etiqueta diz")}
        <label>
          <span className={rotulo}>
            Medidas reais (cm)
            <MarcaOrigem c={c("medidasReais")} />
          </span>
          <input
            className={entrada}
            value={medidasCampo}
            placeholder="cintura 82; comprimento 101"
            onChange={(e) => aplicarMedidas(e.target.value)}
          />
        </label>
        {campoTexto("cuidados", "Cuidados de lavagem")}
      </Secao>

      <Secao titulo="Uso">
        <div>
          <span className={rotulo}>
            Formalidade
            <MarcaOrigem c={c("formalidade")} />
          </span>
          <div className="mt-2.5 flex gap-1.5">
            {[1, 2, 3, 4, 5].map((n) => (
              <button
                key={n}
                type="button"
                onClick={() => set("formalidade", formalidade === n ? null : n)}
                className={`h-9 w-9 rounded-full text-[14px] transition ${
                  formalidade === n ? "bg-[var(--color-foreground)] text-[var(--color-background)]" : "bg-[var(--color-surface)]"
                }`}
              >
                {n}
              </button>
            ))}
          </div>
          <p className="mt-1.5 text-[11.5px] opacity-45">1 muito casual · 5 social</p>
        </div>
        <label>
          <span className={rotulo}>
            Clima
            <MarcaOrigem c={c("clima")} />
          </span>
          <select className={entrada} value={txt("clima")} onChange={(e) => set("clima", e.target.value)}>
            <option value="">—</option>
            {CLIMAS.map((k) => (
              <option key={k} value={k}>
                {ROTULO_CLIMA[k]}
              </option>
            ))}
          </select>
        </label>
        <div className="sm:col-span-2">
          <span className={rotulo}>
            Ocasiões
            <MarcaOrigem c={c("ocasioes")} />
          </span>
          <div className="mt-2.5 flex flex-wrap gap-1.5">
            {OCASIOES.map((o) => {
              const marcada = ocasioes.includes(o);
              return (
                <button
                  key={o}
                  type="button"
                  onClick={() =>
                    set("ocasioes", marcada ? ocasioes.filter((x) => x !== o) : [...ocasioes, o])
                  }
                  className={`rounded-full px-3.5 py-1.5 text-[13px] transition ${
                    marcada ? "bg-[var(--color-accent-soft)]" : "opacity-55 hover:opacity-100"
                  }`}
                >
                  {ROTULO_OCASIAO[o]}
                </button>
              );
            })}
          </div>
        </div>
      </Secao>

      <Secao titulo="Compra">
        {compra && (
          <p className="text-[13.5px] leading-relaxed opacity-75 sm:col-span-2">
            Faz parte de uma compra de {reais(compra.total)}
            {compra.loja ? ` na ${compra.loja}` : ""} com {pecasDaCompra ?? compra.itens.length} peças.
            {!(c("precoPago").valor) && " O preço individual não é conhecido; ele não é estimado."}
          </p>
        )}
        <label>
          <span className={rotulo}>Preço pago (R$)</span>
          <input
            className={entrada}
            inputMode="decimal"
            value={c("precoPago").valor === null ? "" : String(c("precoPago").valor).replace(".", ",")}
            onChange={(e) => {
              const t = e.target.value.replace(",", ".");
              set("precoPago", t === "" ? null : Number.isFinite(Number(t)) ? Number(t) : c("precoPago").valor);
            }}
          />
        </label>
        <label>
          <span className={rotulo}>Data da compra</span>
          <input type="date" className={entrada} value={txt("dataCompra")} onChange={(e) => set("dataCompra", e.target.value)} />
        </label>
        {campoTexto("loja", "Loja")}
        {campoTexto("link", "Link do produto", "https://")}
      </Secao>

      <Secao titulo="Estado e caimento">
        <label>
          <span className={rotulo}>Conservação</span>
          <select
            className={entrada}
            value={d.conservacao ?? ""}
            onChange={(e) => setD((x) => ({ ...x, conservacao: (e.target.value || null) as Peca["conservacao"] }))}
          >
            <option value="">—</option>
            {ESTADOS.map((k) => (
              <option key={k} value={k}>
                {ROTULO_ESTADO[k]}
              </option>
            ))}
          </select>
        </label>
        <div>
          <span className={rotulo}>Sua avaliação</span>
          <div className="mt-2 flex gap-1 text-[22px]">
            {[1, 2, 3, 4, 5].map((n) => (
              <button
                key={n}
                type="button"
                aria-label={`${n} de 5`}
                onClick={() => setD((x) => ({ ...x, avaliacao: x.avaliacao === n ? null : n }))}
                className={(d.avaliacao ?? 0) >= n ? "" : "opacity-25"}
              >
                ★
              </button>
            ))}
          </div>
        </div>
        <label className="sm:col-span-2">
          <span className={rotulo}>Observações sobre o caimento</span>
          <textarea
            rows={3}
            className={`${entrada} resize-none`}
            value={d.observacaoCaimento ?? ""}
            onChange={(e) => setD((x) => ({ ...x, observacaoCaimento: e.target.value }))}
          />
        </label>
      </Secao>

      {erro && <p className="mt-8 text-[14px] text-red-500">{erro}</p>}
      <div className="sticky bottom-20 mt-12 flex justify-end">
        <button
          type="submit"
          disabled={salvando || enviandoFoto}
          className="rounded-full bg-[var(--color-foreground)] px-7 py-3 text-[15px] text-[var(--color-background)] shadow-lg transition hover:opacity-85 disabled:opacity-40"
        >
          {salvando ? "Salvando…" : textoBotao}
        </button>
      </div>
    </form>
  );
}
