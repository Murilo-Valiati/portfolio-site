"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { CATEGORIAS, ROTULO_CATEGORIA, type Categoria, type Peca } from "@/lib/guarda-roupa/tipos";
import { api, urlFoto, v } from "./_componentes/cliente";

type Filtro = Categoria | "todas" | "favoritas" | "arquivadas";

export default function Acervo() {
  const [pecas, setPecas] = useState<Peca[] | null>(null);
  const [erro, setErro] = useState("");
  const [filtro, setFiltro] = useState<Filtro>("todas");
  const [busca, setBusca] = useState("");

  useEffect(() => {
    api.listar().then((r) => setPecas(r.pecas)).catch((e) => setErro(e.message));
  }, []);

  const visiveis = useMemo(() => {
    if (!pecas) return [];
    const termo = busca.trim().toLowerCase();
    return pecas
      .filter((p) => (filtro === "arquivadas" ? p.arquivada : !p.arquivada))
      .filter((p) => (filtro === "favoritas" ? p.favorita : true))
      .filter((p) =>
        CATEGORIAS.includes(filtro as Categoria) ? v(p.categoria) === filtro : true
      )
      .filter((p) => {
        if (!termo) return true;
        return [v(p.nome), v(p.marca), v(p.modelo), v(p.corPrincipal), v(p.corSecundaria), v(p.composicao)]
          .filter(Boolean)
          .some((t) => String(t).toLowerCase().includes(termo));
      })
      .sort((a, b) => Number(b.favorita) - Number(a.favorita) || b.atualizadaEm.localeCompare(a.atualizadaEm));
  }, [pecas, filtro, busca]);

  const presentes = useMemo(
    () => CATEGORIAS.filter((c) => pecas?.some((p) => !p.arquivada && v(p.categoria) === c)),
    [pecas]
  );
  const rascunhos = pecas?.filter((p) => p.rascunho && !p.arquivada).length ?? 0;

  return (
    <main>
      <div className="flex items-end justify-between gap-4">
        <div>
          <h1 className="font-[family-name:var(--font-display)] text-[34px] font-medium leading-tight sm:text-[42px]">
            Acervo
          </h1>
          {pecas && (
            <p className="mt-1 text-[14px] opacity-60">
              {pecas.filter((p) => !p.arquivada).length} peças
              {rascunhos > 0 && ` · ${rascunhos} a confirmar`}
            </p>
          )}
        </div>
        <Link
          href="/admin/guarda-roupa/nova"
          className="rounded-full bg-[var(--color-foreground)] px-5 py-2.5 text-[14px] text-[var(--color-background)] transition hover:opacity-85"
        >
          + Peça
        </Link>
      </div>

      <input
        type="search"
        value={busca}
        onChange={(e) => setBusca(e.target.value)}
        placeholder="Buscar por nome, marca, cor ou tecido"
        className="mt-8 w-full border-b border-[var(--color-border)] bg-transparent py-3 text-[16px] outline-none placeholder:opacity-50 focus:border-[var(--color-foreground)]"
      />

      <div className="no-scrollbar -mx-5 mt-4 flex gap-1 overflow-x-auto px-5 sm:mx-0 sm:px-0">
        {(["todas", "favoritas", ...presentes, "arquivadas"] as Filtro[]).map((f) => (
          <button
            key={f}
            onClick={() => setFiltro(f)}
            className={`shrink-0 rounded-full px-4 py-2 text-[13px] transition ${
              filtro === f
                ? "bg-[var(--color-accent-soft)] text-[var(--color-foreground)]"
                : "opacity-60 hover:opacity-100"
            }`}
          >
            {f === "todas" ? "Todas" : f === "favoritas" ? "Favoritas" : f === "arquivadas" ? "Arquivadas" : ROTULO_CATEGORIA[f]}
          </button>
        ))}
      </div>

      {erro && <p className="mt-10 text-red-500">{erro}</p>}
      {!pecas && !erro && <p className="mt-10 opacity-50">Carregando…</p>}
      {pecas && visiveis.length === 0 && (
        <p className="mt-16 text-center opacity-50">Nenhuma peça aqui.</p>
      )}

      <ul className="mt-8 grid grid-cols-2 gap-x-4 gap-y-10 sm:grid-cols-3 lg:grid-cols-4">
        {visiveis.map((p) => {
          const foto = p.fotos.find((f) => f.tipo === "peca") ?? p.fotos[0];
          return (
            <li key={p.id}>
              <Link href={`/admin/guarda-roupa/peca/${p.id}`} className="group block">
                <div className="relative aspect-[4/5] overflow-hidden bg-[var(--color-surface)]">
                  {foto ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={urlFoto(foto.arquivo)}
                      alt={v(p.nome) ?? ""}
                      loading="lazy"
                      className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.03]"
                    />
                  ) : (
                    <div className="flex h-full w-full flex-col items-center justify-center gap-2 px-4 text-center">
                      <span className="font-[family-name:var(--font-display)] text-[40px] italic opacity-25">
                        {(v(p.nome) ?? "?").slice(0, 1)}
                      </span>
                      <span className="text-[11px] uppercase tracking-[0.14em] opacity-40">sem foto</span>
                    </div>
                  )}
                  {p.favorita && (
                    <span className="absolute right-2.5 top-2 text-[15px]" aria-label="Favorita">★</span>
                  )}
                  {p.rascunho && (
                    <span className="absolute left-2.5 top-2.5 rounded-full bg-[var(--color-background)] px-2 py-0.5 text-[10.5px] uppercase tracking-[0.12em] opacity-90">
                      a confirmar
                    </span>
                  )}
                </div>
                <p className="mt-3 text-[14.5px] leading-snug">{v(p.nome)}</p>
                <p className="mt-0.5 text-[12.5px] opacity-55">
                  {[v(p.marca), v(p.tamanho) && `tam. ${v(p.tamanho)}`].filter(Boolean).join(" · ") || " "}
                </p>
              </Link>
            </li>
          );
        })}
      </ul>
    </main>
  );
}
