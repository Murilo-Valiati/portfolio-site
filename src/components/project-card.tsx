import Link from "next/link";
import { ProjectDemo } from "@/components/project-demo";
import { ROTULO_STATUS } from "@/lib/projects";
import type { ProjetoView } from "@/lib/projeto-view";

const linkClass =
  "border-b border-current pb-px opacity-[.82] transition hover:opacity-100 hover:text-[var(--color-link)]";

export function ProjectCard({ view }: { view: ProjetoView }) {
  const { projeto, demoUrl, embutivel, linkExterno, codigoUrl } = view;

  return (
    <article
      id={`projeto-${projeto.slug}`}
      className="hover-card flex scroll-mt-24 flex-col overflow-hidden rounded-[14px] border border-[var(--color-border)] bg-[var(--color-surface)]"
    >
      <ProjectDemo
        titulo={projeto.titulo}
        tipo={projeto.demoTipo}
        url={demoUrl}
        capa={projeto.capa || projeto.galeria[0] || ""}
        embutivel={embutivel}
      />

      <div className="flex flex-1 flex-col gap-3.5 p-[22px_26px_24px]">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h3 className="text-[17px] font-semibold">{projeto.titulo}</h3>
          <span
            className="text-[11px] text-[var(--color-muted)]"
            style={{ fontFamily: "var(--font-mono)" }}
          >
            {ROTULO_STATUS[projeto.status]}
          </span>
        </div>

        {projeto.dadosFicticios && (
          <span
            className="self-start rounded-full border border-[var(--color-border)] px-2.5 py-[3px] text-[11px] text-[var(--color-muted)]"
            style={{ fontFamily: "var(--font-mono)" }}
          >
            demo com dados fictícios
          </span>
        )}

        <p className="text-[14.5px] leading-[1.65] opacity-[.82]">{projeto.resumo}</p>

        {projeto.stack.length > 0 && (
          <ul className="flex flex-wrap gap-2">
            {projeto.stack.map((tag) => (
              <li
                key={tag}
                className="tag-pill rounded-full px-2.5 py-[3px] text-[11px]"
                style={{ fontFamily: "var(--font-mono)" }}
              >
                {tag}
              </li>
            ))}
          </ul>
        )}

        <div className="mt-auto flex flex-wrap gap-x-5 gap-y-2 pt-1.5 text-sm">
          <Link href={`/projetos/${projeto.slug}`} className={linkClass}>
            Ver case
          </Link>
          {linkExterno && (
            <a href={linkExterno} target="_blank" rel="noreferrer" className={linkClass}>
              Abrir em nova aba
            </a>
          )}
          {codigoUrl && (
            <a href={codigoUrl} target="_blank" rel="noreferrer" className={linkClass}>
              Código
            </a>
          )}
        </div>
      </div>
    </article>
  );
}
