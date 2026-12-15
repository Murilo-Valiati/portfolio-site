"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const ITENS = [
  { href: "/admin/guarda-roupa", rotulo: "Acervo", ativo: (p: string) => p === "/admin/guarda-roupa" || p.includes("/peca/") },
  { href: "/admin/guarda-roupa/nova", rotulo: "Nova peça", ativo: (p: string) => p.endsWith("/nova") },
  { href: "/admin/guarda-roupa/perfil", rotulo: "Perfil", ativo: (p: string) => p.endsWith("/perfil") },
  { href: "/admin/guarda-roupa/ajustes", rotulo: "Ajustes", ativo: (p: string) => p.endsWith("/ajustes") },
];

/** Barra inferior fixa (iPhone): respeita a área segura da tela. */
export function NavGuardaRoupa() {
  const caminho = usePathname();
  return (
    <nav
      className="fixed inset-x-0 bottom-0 z-40 bg-[color-mix(in_srgb,var(--color-background)_88%,transparent)] backdrop-blur-md"
      style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
    >
      <ul className="mx-auto flex max-w-xl justify-around px-2">
        {ITENS.map((i) => {
          const ativo = i.ativo(caminho);
          return (
            <li key={i.href}>
              <Link
                href={i.href}
                aria-current={ativo ? "page" : undefined}
                className={`block px-3 py-4 text-[13px] tracking-wide transition ${
                  ativo ? "text-[var(--color-accent)]" : "opacity-60 hover:opacity-100"
                }`}
              >
                {i.rotulo}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
