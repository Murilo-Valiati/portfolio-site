import type { Metadata } from "next";
import Link from "next/link";
import { NavGuardaRoupa } from "./_componentes/nav";

export const metadata: Metadata = {
  title: "Guarda-roupa",
  robots: { index: false, follow: false },
};

export default function LayoutGuardaRoupa({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-full flex-1 bg-[var(--color-background)] text-[var(--color-foreground)]">
      <header className="mx-auto flex max-w-5xl items-center justify-between px-5 pt-6 sm:px-8">
        <Link
          href="/admin"
          className="text-[13px] tracking-wide opacity-60 transition hover:opacity-100"
        >
          ← Painel
        </Link>
        <span className="font-[family-name:var(--font-display)] text-[15px] italic opacity-70">
          Guarda-roupa
        </span>
      </header>
      <div className="mx-auto max-w-5xl px-5 pb-32 pt-6 sm:px-8">{children}</div>
      <NavGuardaRoupa />
    </div>
  );
}
