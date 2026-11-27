import type { Metadata } from "next";
import Link from "next/link";
import { cookies } from "next/headers";
import { notFound } from "next/navigation";
import { FluxoNotas } from "@/components/fluxo-notas";
import { ProjectDemo } from "@/components/project-demo";
import { ThemeToggle } from "@/components/theme-toggle";
import { getContent } from "@/lib/content";
import { montarView } from "@/lib/projeto-view";
import { obterPorSlug, ROTULO_STATUS, type Projeto } from "@/lib/projects";
import { SESSION_COOKIE_NAME, verifySessionToken } from "@/lib/session";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ slug: string }> };

/** Rascunho só existe para quem está logado no painel (para revisar antes de publicar). */
async function carregar(slug: string): Promise<{ projeto: Projeto; rascunho: boolean } | null> {
  const projeto = await obterPorSlug(slug);
  if (!projeto) return null;
  if (projeto.publicado) return { projeto, rascunho: false };

  const token = (await cookies()).get(SESSION_COOKIE_NAME)?.value;
  const logado = token ? await verifySessionToken(token) : false;
  return logado ? { projeto, rascunho: true } : null;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const achado = await carregar(slug);
  if (!achado) return { title: "Projeto não encontrado" };

  const { projeto, rascunho } = achado;
  const titulo = `${projeto.titulo} | Murilo Valiati`;
  const imagem = projeto.capa || projeto.galeria[0];

  return {
    title: titulo,
    description: projeto.resumo,
    alternates: { canonical: `/projetos/${projeto.slug}` },
    robots: rascunho ? { index: false, follow: false } : undefined,
    openGraph: {
      type: "article",
      title: titulo,
      description: projeto.resumo,
      url: `/projetos/${projeto.slug}`,
      siteName: "Murilo Valiati",
      locale: "pt_BR",
      images: imagem ? [{ url: imagem, alt: projeto.titulo }] : undefined,
    },
    twitter: {
      card: imagem ? "summary_large_image" : "summary",
      title: titulo,
      description: projeto.resumo,
      images: imagem ? [imagem] : undefined,
    },
  };
}

function Secao({ titulo, children }: { titulo: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-4">
      <h2 className="inline-block font-[family-name:var(--font-display)] text-[24px] font-semibold">
        {titulo}
        <span className="mt-3 block h-0.5 w-[46px] rounded-full bg-[var(--color-accent)]" />
      </h2>
      {children}
    </section>
  );
}

function Texto({ children }: { children: string }) {
  return (
    <p className="max-w-[680px] whitespace-pre-line text-[16px] leading-[1.75] opacity-[.9]">
      {children}
    </p>
  );
}

const botaoClass =
  "rounded-[10px] border border-[var(--color-border)] px-5 py-[11px] text-sm transition hover:border-[var(--color-accent)] hover:bg-[var(--color-accent)]/8 hover:text-[var(--color-accent)]";

export default async function ProjetoPage({ params }: Props) {
  const { slug } = await params;
  const achado = await carregar(slug);
  if (!achado) notFound();

  const { projeto, rascunho } = achado;
  const [{ profile }, view] = await Promise.all([getContent(), montarView(projeto)]);
  const capa = projeto.capa || projeto.galeria[0] || "";
  const temDemo =
    projeto.demoTipo === "iframe" || projeto.demoTipo === "video" || Boolean(capa);

  return (
    <>
      <header className="sticky top-0 z-20 border-b border-[var(--color-border)] bg-[var(--color-background)]/[.82] backdrop-blur-[8px]">
        <div className="mx-auto flex max-w-4xl items-center justify-between gap-4 px-4 py-[18px] sm:px-7">
          <Link
            href="/#projetos"
            className="text-sm opacity-[.72] transition hover:text-[var(--color-accent)] hover:opacity-100"
          >
            ← Projetos
          </Link>
          <div className="flex items-center gap-5">
            <Link
              href="/"
              className="font-[family-name:var(--font-display)] text-[19px] font-semibold tracking-[0.01em]"
            >
              {profile.shortName}
            </Link>
            <ThemeToggle />
          </div>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-4xl flex-1 flex-col gap-16 px-4 pt-14 pb-24 sm:px-7">
        <div className="flex flex-col gap-5">
          {rascunho && (
            <p
              className="self-start rounded-full border border-[var(--color-accent)] px-3 py-1 text-[11px] text-[var(--color-accent)]"
              style={{ fontFamily: "var(--font-mono)" }}
            >
              rascunho — visível só para você
            </p>
          )}
          <h1 className="text-balance font-[family-name:var(--font-display)] text-[34px] font-semibold tracking-[-0.01em] sm:text-[44px]">
            {projeto.titulo}
          </h1>
          <div
            className="flex flex-wrap items-center gap-2.5 text-[11px] text-[var(--color-muted)]"
            style={{ fontFamily: "var(--font-mono)" }}
          >
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--color-border)] py-[5px] pr-3 pl-2.5">
              <span className="status-dot h-1.5 w-1.5 rounded-full bg-[var(--color-accent)]" />
              {ROTULO_STATUS[projeto.status]}
            </span>
            {projeto.dadosFicticios && (
              <span className="rounded-full border border-[var(--color-border)] px-3 py-[5px]">
                demo com dados fictícios
              </span>
            )}
          </div>
          {projeto.resumo && (
            <p className="max-w-[680px] text-[18px] leading-[1.7] opacity-[.92]">
              {projeto.resumo}
            </p>
          )}
        </div>

        {projeto.problema && (
          <Secao titulo="Problema">
            <Texto>{projeto.problema}</Texto>
          </Secao>
        )}

        {projeto.solucao && (
          <Secao titulo="Solução">
            <Texto>{projeto.solucao}</Texto>
          </Secao>
        )}

        {projeto.stack.length > 0 && (
          <Secao titulo="Stack">
            <ul className="flex flex-wrap gap-2.5">
              {projeto.stack.map((tag) => (
                <li
                  key={tag}
                  className="tag-pill rounded-full px-3 py-[5px] text-[12.5px]"
                  style={{ fontFamily: "var(--font-mono)" }}
                >
                  {tag}
                </li>
              ))}
            </ul>
          </Secao>
        )}

        {(temDemo || projeto.slug === "pipeline-de-notas" || projeto.galeria.length > 0) && (
          <Secao titulo="Demo">
            {projeto.slug === "pipeline-de-notas" && <FluxoNotas />}

            {temDemo && (
              <div className="overflow-hidden rounded-[14px] border border-[var(--color-border)] bg-[var(--color-surface)]">
                <ProjectDemo
                  titulo={projeto.titulo}
                  tipo={projeto.demoTipo}
                  url={view.demoUrl}
                  capa={capa}
                  embutivel={view.embutivel}
                  alturaIframe={600}
                />
              </div>
            )}

            {projeto.galeria.length > 0 && (
              <ul className="grid gap-4 sm:grid-cols-2">
                {projeto.galeria.map((url, i) => (
                  <li
                    key={url}
                    className="overflow-hidden rounded-[12px] border border-[var(--color-border)]"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={url}
                      alt={`${projeto.titulo}: imagem ${i + 1}`}
                      loading="lazy"
                      decoding="async"
                      className="h-full w-full object-cover"
                    />
                  </li>
                ))}
              </ul>
            )}

            {projeto.dadosFicticios && (
              <p className="text-sm text-[var(--color-muted)]">
                As telas mostram dados fictícios. O sistema real é interno e não é
                acessível por aqui.
              </p>
            )}
          </Secao>
        )}

        {projeto.aprendizados && (
          <Secao titulo="Aprendizados">
            <Texto>{projeto.aprendizados}</Texto>
          </Secao>
        )}

        {(view.linkExterno || view.codigoUrl) && (
          <Secao titulo="Links">
            <div className="flex flex-wrap gap-3.5">
              {view.linkExterno && (
                <a
                  href={view.linkExterno}
                  target="_blank"
                  rel="noreferrer"
                  className="rounded-[10px] border border-[var(--color-accent)] bg-[var(--color-accent)] px-5 py-[11px] text-sm text-[var(--color-on-accent)] transition hover:border-[var(--color-accent-strong)] hover:bg-[var(--color-accent-strong)]"
                >
                  Abrir em nova aba
                </a>
              )}
              {view.codigoUrl && (
                <a
                  href={view.codigoUrl}
                  target="_blank"
                  rel="noreferrer"
                  className={botaoClass}
                >
                  Código
                </a>
              )}
            </div>
          </Secao>
        )}
      </main>

      <footer className="border-t border-[var(--color-border)] px-6 py-7 text-center text-[13px] text-[var(--color-muted)]">
        © {new Date().getFullYear()} {profile.name}
      </footer>
    </>
  );
}
