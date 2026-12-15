"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";

const removeBtnClass =
  "self-start rounded-md border border-[var(--color-border)] px-2 py-1 text-xs text-red-400 hover:border-red-400";

const blocks = [
  {
    href: "/admin/hoje",
    title: "Hoje",
    description:
      "O dia numa tela só — agenda, notas esperando você e hábitos, com o ditado a um toque.",
  },
  {
    href: "/admin/conteudo",
    title: "Administrativo",
    description:
      "Edite a bio, foto de perfil, skills, experiência, idiomas e contatos do site.",
  },
  {
    href: "/admin/projetos",
    title: "Projetos",
    description:
      "Cadastre os projetos do portfólio: textos do case, stack, demo, capa, galeria, ordem e destaque.",
  },
  {
    href: "/assistente",
    title: "Assistente de IA",
    description:
      "Acesse os cursos, converse com o tutor de IA e gere quizzes sobre as lições.",
  },
  {
    href: "/log-5bda56349c8d",
    title: "Log do Dia",
    description:
      "Diário pessoal — treino, estudo, alimentação, sono, humor e outros hábitos.",
  },
  {
    href: "/admin/agenda",
    title: "Agenda",
    description:
      "Rastreador de hábitos — hábito âncora, bons e maus hábitos, progresso diário.",
  },
  {
    href: "/admin/treino",
    title: "Treino vocal",
    description:
      "O treino de segunda voz do computador, pelo celular: ouvir a guia, cantar e ver o resultado. Precisa do PC ligado.",
  },
  {
    href: "/admin/guarda-roupa",
    title: "Guarda-roupa",
    description:
      "Suas roupas fotografadas, medidas e compras num catálogo privado. Base do consultor de estilo e do Personal Shopper.",
  },
  {
    href: "/admin/notas",
    title: "Notas",
    description:
      "Compromissos com hora marcada — a automação lê e cria os eventos no calendário.",
  },
];

export default function AdminHubPage() {
  const router = useRouter();

  async function handleLogout() {
    await fetch("/api/admin/logout", { method: "POST" });
    router.push("/admin/login");
    router.refresh();
  }

  return (
    <main className="min-h-full flex-1 bg-[var(--color-background)] px-6 py-10 text-[var(--color-foreground)]">
      <div className="mx-auto flex max-w-3xl flex-col gap-8">
        <div className="flex items-center justify-between">
          <div>
            <Link
              href="/"
              className="text-sm opacity-70 transition hover:text-[var(--color-accent)] hover:opacity-100"
            >
              ← Portfólio
            </Link>
            <h1 className="mt-1 font-[family-name:var(--font-display)] text-[28px] font-semibold">
              Painel do usuário
            </h1>
          </div>
          <button onClick={handleLogout} className={removeBtnClass}>
            Sair
          </button>
        </div>

        <div className="grid gap-5 sm:grid-cols-2">
          {blocks.map((block) => (
            <a
              key={block.href}
              href={block.href}
              className="hover-card flex flex-col gap-3 rounded-[14px] border border-[var(--color-border)] bg-[var(--color-surface)] p-[26px_28px]"
            >
              <h2 className="font-[family-name:var(--font-display)] text-[19px] font-semibold">
                {block.title}
              </h2>
              <p className="text-[14.5px] leading-[1.65] opacity-[.82]">
                {block.description}
              </p>
              <span className="mt-auto pt-2 text-sm text-[var(--color-accent)]">
                Acessar →
              </span>
            </a>
          ))}
        </div>
      </div>
    </main>
  );
}
