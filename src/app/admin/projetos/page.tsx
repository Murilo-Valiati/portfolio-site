"use client";

import { useEffect, useRef, useState } from "react";
import type { Projeto, ProjetoEntrada, StatusProjeto, TipoDemo } from "@/lib/projects";

const inputClass =
  "rounded-md border border-[var(--color-border)] bg-transparent px-3 py-2 text-sm outline-none focus:border-[var(--color-accent)]";
const labelClass = "flex flex-col gap-1 text-sm";
const cardClass =
  "flex flex-col gap-4 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-6";
const ghostBtnClass =
  "rounded-md border border-[var(--color-border)] px-2.5 py-1 text-xs transition hover:border-[var(--color-accent)] hover:text-[var(--color-accent)] disabled:opacity-40";
const removeBtnClass =
  "rounded-md border border-[var(--color-border)] px-2.5 py-1 text-xs text-red-400 hover:border-red-400";
const primaryBtnClass =
  "rounded-md border border-[var(--color-accent)] bg-[var(--color-accent)] px-4 py-2 text-sm text-[var(--color-on-accent)] transition hover:bg-[var(--color-accent-strong)] disabled:opacity-50";

// Espelham STATUS_PROJETO / TIPOS_DEMO de lib/projects (que usa fs e não pode
// ser importado como valor num componente de cliente).
const STATUS: { valor: StatusProjeto; rotulo: string }[] = [
  { valor: "ativo", rotulo: "Ativo" },
  { valor: "em-desenvolvimento", rotulo: "Em desenvolvimento" },
  { valor: "concluido", rotulo: "Concluído" },
];
const TIPOS: { valor: TipoDemo; rotulo: string }[] = [
  { valor: "iframe", rotulo: "Iframe (protótipo ao vivo)" },
  { valor: "video", rotulo: "Vídeo" },
  { valor: "imagens", rotulo: "Imagens" },
  { valor: "link", rotulo: "Link" },
];

type Rascunho = ProjetoEntrada & { id: string | null; stackTexto: string };

const VAZIO: Rascunho = {
  id: null,
  slug: "",
  titulo: "",
  resumo: "",
  problema: "",
  solucao: "",
  stack: [],
  stackTexto: "",
  aprendizados: "",
  status: "em-desenvolvimento",
  demoTipo: "link",
  demoUrl: "",
  codigoUrl: "",
  capa: "",
  galeria: [],
  destaque: false,
  publicado: false,
  dadosFicticios: false,
};

function paraRascunho(p: Projeto): Rascunho {
  return { ...p, stackTexto: p.stack.join(", ") };
}

export default function AdminProjetosPage() {
  const [projetos, setProjetos] = useState<Projeto[]>([]);
  const [rascunho, setRascunho] = useState<Rascunho | null>(null);
  const [carregando, setCarregando] = useState(true);
  const [salvando, setSalvando] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [mensagem, setMensagem] = useState<string | null>(null);
  const capaRef = useRef<HTMLInputElement>(null);
  const galeriaRef = useRef<HTMLInputElement>(null);
  const formRef = useRef<HTMLElement>(null);

  async function carregar() {
    const res = await fetch("/api/admin/projetos");
    const data = await res.json();
    setProjetos(data.projetos || []);
    setCarregando(false);
  }

  useEffect(() => {
    // Carga inicial: o estado só é escrito depois que a resposta chega.
    fetch("/api/admin/projetos")
      .then((res) => res.json())
      .then((data) => setProjetos(data.projetos || []))
      .finally(() => setCarregando(false));
  }, []);

  function abrir(r: Rascunho) {
    setMensagem(null);
    setRascunho(r);
    requestAnimationFrame(() =>
      formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" })
    );
  }

  function campo<K extends keyof Rascunho>(chave: K, valor: Rascunho[K]) {
    setRascunho((atual) => (atual ? { ...atual, [chave]: valor } : atual));
  }

  async function enviarImagem(file: File): Promise<string | null> {
    setEnviando(true);
    const form = new FormData();
    form.append("file", file);
    const res = await fetch("/api/admin/upload?tipo=projeto", {
      method: "POST",
      body: form,
    });
    const data = await res.json();
    setEnviando(false);
    if (!res.ok) {
      setMensagem(data.error || "Erro ao enviar imagem.");
      return null;
    }
    return data.url as string;
  }

  async function salvar() {
    if (!rascunho) return;
    setSalvando(true);
    setMensagem(null);
    const { id, stackTexto, ...resto } = rascunho;
    const corpo: ProjetoEntrada = {
      ...resto,
      stack: stackTexto
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean),
    };
    const res = await fetch(id ? `/api/admin/projetos/${id}` : "/api/admin/projetos", {
      method: id ? "PUT" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(corpo),
    });
    const data = await res.json();
    setSalvando(false);
    if (!res.ok) {
      setMensagem(data.error || "Erro ao salvar.");
      return;
    }
    setRascunho(paraRascunho(data.projeto));
    setMensagem("Projeto salvo.");
    await carregar();
  }

  async function remover(p: Projeto) {
    if (!window.confirm(`Apagar o projeto "${p.titulo}"? Isso não pode ser desfeito.`)) {
      return;
    }
    const res = await fetch(`/api/admin/projetos/${p.id}`, { method: "DELETE" });
    if (!res.ok) {
      setMensagem("Erro ao apagar.");
      return;
    }
    if (rascunho?.id === p.id) setRascunho(null);
    await carregar();
  }

  async function mover(indice: number, delta: number) {
    const destino = indice + delta;
    if (destino < 0 || destino >= projetos.length) return;
    const nova = [...projetos];
    [nova[indice], nova[destino]] = [nova[destino], nova[indice]];
    setProjetos(nova);
    const res = await fetch("/api/admin/projetos/ordem", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ids: nova.map((p) => p.id) }),
    });
    if (!res.ok) {
      setMensagem("Erro ao reordenar.");
      await carregar();
    }
  }

  if (carregando) {
    return (
      <main className="flex min-h-full flex-1 items-center justify-center bg-[var(--color-background)] text-[var(--color-foreground)]">
        Carregando…
      </main>
    );
  }

  return (
    <main className="min-h-full flex-1 bg-[var(--color-background)] px-6 py-10 text-[var(--color-foreground)]">
      <div className="mx-auto flex max-w-3xl flex-col gap-8">
        <div className="flex items-end justify-between gap-4">
          <div>
            <a
              href="/admin"
              className="text-sm opacity-70 transition hover:text-[var(--color-accent)] hover:opacity-100"
            >
              ← Painel
            </a>
            <h1 className="mt-1 text-2xl font-bold">Projetos</h1>
          </div>
          <button onClick={() => abrir({ ...VAZIO })} className={primaryBtnClass}>
            + Novo projeto
          </button>
        </div>

        <section className={cardClass}>
          <h2 className="text-lg font-semibold">Lista ({projetos.length})</h2>
          {projetos.length === 0 && (
            <p className="text-sm text-[var(--color-muted)]">
              Nenhum projeto ainda. Crie o primeiro em “Novo projeto”.
            </p>
          )}
          <ul className="flex flex-col gap-2">
            {projetos.map((p, i) => (
              <li
                key={p.id}
                className={`flex flex-wrap items-center gap-3 rounded-lg border px-3 py-2.5 ${
                  rascunho?.id === p.id
                    ? "border-[var(--color-accent)]"
                    : "border-[var(--color-border)]"
                }`}
              >
                <div className="flex flex-col gap-1">
                  <button
                    onClick={() => mover(i, -1)}
                    disabled={i === 0}
                    aria-label={`Subir ${p.titulo}`}
                    className={ghostBtnClass}
                  >
                    ↑
                  </button>
                  <button
                    onClick={() => mover(i, 1)}
                    disabled={i === projetos.length - 1}
                    aria-label={`Descer ${p.titulo}`}
                    className={ghostBtnClass}
                  >
                    ↓
                  </button>
                </div>
                <div className="min-w-0 flex-1">
                  <div className="truncate text-sm font-medium">{p.titulo}</div>
                  <div
                    className="mt-0.5 flex flex-wrap gap-x-3 text-[11.5px] text-[var(--color-muted)]"
                    style={{ fontFamily: "var(--font-mono)" }}
                  >
                    <span>/{p.slug}</span>
                    <span>{p.publicado ? "publicado" : "rascunho"}</span>
                    {p.destaque && <span>destaque</span>}
                    <span>{p.demoTipo}</span>
                  </div>
                </div>
                <button onClick={() => abrir(paraRascunho(p))} className={ghostBtnClass}>
                  Editar
                </button>
                <button onClick={() => remover(p)} className={removeBtnClass}>
                  Apagar
                </button>
              </li>
            ))}
          </ul>
        </section>

        {rascunho && (
          <section ref={formRef} className={cardClass}>
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-lg font-semibold">
                {rascunho.id ? "Editar projeto" : "Novo projeto"}
              </h2>
              <button onClick={() => setRascunho(null)} className={ghostBtnClass}>
                Fechar
              </button>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <label className={labelClass}>
                Título
                <input
                  className={inputClass}
                  value={rascunho.titulo}
                  onChange={(e) => campo("titulo", e.target.value)}
                />
              </label>
              <label className={labelClass}>
                Slug (endereço da página)
                <input
                  className={inputClass}
                  placeholder="gerado do título se ficar vazio"
                  value={rascunho.slug}
                  onChange={(e) => campo("slug", e.target.value)}
                />
              </label>
            </div>

            <label className={labelClass}>
              Resumo curto (aparece no card, até 280 caracteres)
              <textarea
                className={`${inputClass} min-h-[70px]`}
                maxLength={280}
                value={rascunho.resumo}
                onChange={(e) => campo("resumo", e.target.value)}
              />
            </label>
            <label className={labelClass}>
              Problema
              <textarea
                className={`${inputClass} min-h-[90px]`}
                value={rascunho.problema}
                onChange={(e) => campo("problema", e.target.value)}
              />
            </label>
            <label className={labelClass}>
              Solução
              <textarea
                className={`${inputClass} min-h-[90px]`}
                value={rascunho.solucao}
                onChange={(e) => campo("solucao", e.target.value)}
              />
            </label>
            <label className={labelClass}>
              Aprendizados
              <textarea
                className={`${inputClass} min-h-[90px]`}
                value={rascunho.aprendizados}
                onChange={(e) => campo("aprendizados", e.target.value)}
              />
            </label>
            <label className={labelClass}>
              Stack (tags separadas por vírgula)
              <input
                className={inputClass}
                placeholder="Next.js, TypeScript, Docker"
                value={rascunho.stackTexto}
                onChange={(e) => campo("stackTexto", e.target.value)}
              />
            </label>

            <div className="grid gap-4 sm:grid-cols-2">
              <label className={labelClass}>
                Status
                <select
                  className={inputClass}
                  value={rascunho.status}
                  onChange={(e) => campo("status", e.target.value as StatusProjeto)}
                >
                  {STATUS.map((s) => (
                    <option key={s.valor} value={s.valor}>
                      {s.rotulo}
                    </option>
                  ))}
                </select>
              </label>
              <label className={labelClass}>
                Tipo de demo
                <select
                  className={inputClass}
                  value={rascunho.demoTipo}
                  onChange={(e) => campo("demoTipo", e.target.value as TipoDemo)}
                >
                  {TIPOS.map((t) => (
                    <option key={t.valor} value={t.valor}>
                      {t.rotulo}
                    </option>
                  ))}
                </select>
              </label>
              <label className={labelClass}>
                URL da demo
                <input
                  className={inputClass}
                  placeholder="https://…"
                  value={rascunho.demoUrl}
                  onChange={(e) => campo("demoUrl", e.target.value)}
                />
              </label>
              <label className={labelClass}>
                URL do código
                <input
                  className={inputClass}
                  placeholder="github.com/…"
                  value={rascunho.codigoUrl}
                  onChange={(e) => campo("codigoUrl", e.target.value)}
                />
              </label>
            </div>

            <div className="flex flex-col gap-2 text-sm">
              Capa
              <div className="flex flex-wrap items-center gap-3">
                {rascunho.capa ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={rascunho.capa}
                    alt="Capa do projeto"
                    className="h-20 w-32 rounded-md border border-[var(--color-border)] object-cover"
                  />
                ) : (
                  <span className="flex h-20 w-32 items-center justify-center rounded-md border border-dashed border-[var(--color-border)] text-xs text-[var(--color-muted)]">
                    sem capa
                  </span>
                )}
                <button
                  onClick={() => capaRef.current?.click()}
                  disabled={enviando}
                  className={ghostBtnClass}
                >
                  {enviando ? "Enviando…" : "Enviar imagem"}
                </button>
                {rascunho.capa && (
                  <button onClick={() => campo("capa", "")} className={removeBtnClass}>
                    Remover
                  </button>
                )}
                <input
                  ref={capaRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/gif"
                  className="hidden"
                  onChange={async (e) => {
                    const file = e.target.files?.[0];
                    e.target.value = "";
                    if (!file) return;
                    const url = await enviarImagem(file);
                    if (url) campo("capa", url);
                  }}
                />
              </div>
            </div>

            <div className="flex flex-col gap-2 text-sm">
              Galeria ({rascunho.galeria.length}/12)
              <div className="flex flex-wrap items-center gap-3">
                {rascunho.galeria.map((url, i) => (
                  <div key={url} className="relative">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={url}
                      alt={`Imagem ${i + 1} da galeria`}
                      className="h-20 w-28 rounded-md border border-[var(--color-border)] object-cover"
                    />
                    <button
                      onClick={() =>
                        campo(
                          "galeria",
                          rascunho.galeria.filter((_, idx) => idx !== i)
                        )
                      }
                      aria-label={`Remover imagem ${i + 1}`}
                      className="absolute -top-2 -right-2 rounded-full border border-[var(--color-border)] bg-[var(--color-surface)] px-1.5 text-xs text-red-400"
                    >
                      ×
                    </button>
                  </div>
                ))}
                <button
                  onClick={() => galeriaRef.current?.click()}
                  disabled={enviando || rascunho.galeria.length >= 12}
                  className={ghostBtnClass}
                >
                  {enviando ? "Enviando…" : "+ Adicionar imagem"}
                </button>
                <input
                  ref={galeriaRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/gif"
                  className="hidden"
                  onChange={async (e) => {
                    const file = e.target.files?.[0];
                    e.target.value = "";
                    if (!file) return;
                    const url = await enviarImagem(file);
                    if (url) {
                      setRascunho((atual) =>
                        atual ? { ...atual, galeria: [...atual.galeria, url] } : atual
                      );
                    }
                  }}
                />
              </div>
            </div>

            <div className="flex flex-wrap gap-6 text-sm">
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={rascunho.publicado}
                  onChange={(e) => campo("publicado", e.target.checked)}
                />
                Publicado (aparece no site)
              </label>
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={rascunho.destaque}
                  onChange={(e) => campo("destaque", e.target.checked)}
                />
                Destaque
              </label>
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={rascunho.dadosFicticios}
                  onChange={(e) => campo("dadosFicticios", e.target.checked)}
                />
                Demo com dados fictícios (sem link nem iframe do sistema real)
              </label>
            </div>

            <div className="flex flex-wrap items-center gap-4">
              <button onClick={salvar} disabled={salvando} className={primaryBtnClass}>
                {salvando ? "Salvando…" : "Salvar projeto"}
              </button>
              {mensagem && (
                <span className="text-sm text-[var(--color-muted)]" role="status">
                  {mensagem}
                </span>
              )}
            </div>
            <p className="text-xs text-[var(--color-muted)]">
              Imagens enviadas só passam a valer depois de salvar o projeto.
            </p>
          </section>
        )}

        {!rascunho && mensagem && (
          <p className="text-sm text-[var(--color-muted)]" role="status">
            {mensagem}
          </p>
        )}
      </div>
    </main>
  );
}
