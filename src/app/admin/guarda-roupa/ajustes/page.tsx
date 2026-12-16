"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { api } from "../_componentes/cliente";

export default function Ajustes() {
  const router = useRouter();
  const [confirmacao, setConfirmacao] = useState("");
  const [msg, setMsg] = useState("");
  const [msgImport, setMsgImport] = useState("");
  const [ia, setIa] = useState<Awaited<ReturnType<typeof api.iaEstado>> | null>(null);
  useEffect(() => {
    api.iaEstado().then(setIa, () => setIa(null));
  }, []);

  async function importarArquivo(e: React.ChangeEvent<HTMLInputElement>) {
    const arquivo = e.target.files?.[0];
    e.target.value = "";
    if (!arquivo) return;
    try {
      const dados = JSON.parse(await arquivo.text());
      const r = await api.importar(dados);
      setMsgImport(
        `Importado: ${r.pecas} peças, ${r.compras} compras${r.perfil ? " e o perfil" : ""}.`
      );
    } catch (err) {
      setMsgImport(err instanceof SyntaxError ? "O arquivo não é um JSON válido." : err instanceof Error ? err.message : "Falha ao importar.");
    }
  }

  async function apagar() {
    try {
      await api.apagarTudo(confirmacao);
      setMsg("Tudo apagado.");
      router.replace("/admin/guarda-roupa");
    } catch (e) {
      setMsg(e instanceof Error ? e.message : "Não foi possível apagar.");
    }
  }

  return (
    <main>
      <h1 className="font-[family-name:var(--font-display)] text-[34px] font-medium leading-tight sm:text-[42px]">
        Ajustes
      </h1>

      <section className="mt-12">
        <h2 className="font-[family-name:var(--font-display)] text-[21px] font-medium">Inteligência artificial</h2>
        <p className="mt-3 max-w-prose text-[14px] leading-relaxed opacity-65">
          Cadastro por foto: {ia ? `${ia.motor} (${ia.modelo})` : "carregando…"}.{" "}
          {ia && (ia.ligada ? "Ligada." : ia.motivo)}
        </p>
        {ia && (
          <p className="mt-2 max-w-prose text-[13px] opacity-55">
            Este mês: {ia.uso.chamadas} {ia.uso.chamadas === 1 ? "leitura" : "leituras"}, cerca de US$ {ia.uso.custoUsd.toFixed(3)} de
            um teto de US$ {ia.tetoUsd.toFixed(2)}. No teto, a IA para até o mês virar; não há troca para outro serviço.
            A IA só sugere: nada vira confirmado sem você.
          </p>
        )}
      </section>

      <section className="mt-12">
        <h2 className="font-[family-name:var(--font-display)] text-[21px] font-medium">Seus dados</h2>
        <p className="mt-3 max-w-prose text-[14px] leading-relaxed opacity-65">
          Peças, compras, perfil, medidas e fotos ficam só no seu servidor, atrás do login do painel.
        </p>
        <a
          href="/api/admin/guarda-roupa/exportar"
          className="mt-5 inline-block rounded-full bg-[var(--color-surface)] px-5 py-2.5 text-[14px] transition hover:opacity-80"
        >
          Baixar tudo (ZIP com dados e fotos)
        </a>
      </section>

      <section className="mt-12">
        <h2 className="font-[family-name:var(--font-display)] text-[21px] font-medium">Importar</h2>
        <p className="mt-3 max-w-prose text-[14px] leading-relaxed opacity-65">
          Acrescenta peças, compras e perfil de um arquivo dados.json (o mesmo formato do ZIP acima). Não apaga nada.
          Fotos não vêm pela importação.
        </p>
        <label className="mt-5 inline-block cursor-pointer rounded-full bg-[var(--color-surface)] px-5 py-2.5 text-[14px] transition hover:opacity-80">
          Escolher arquivo .json
          <input type="file" accept="application/json,.json" hidden onChange={importarArquivo} />
        </label>
        {msgImport && <p className="mt-3 text-[13px] opacity-70">{msgImport}</p>}
      </section>

      <section className="mt-14">
        <h2 className="font-[family-name:var(--font-display)] text-[21px] font-medium text-red-500">Apagar tudo</h2>
        <p className="mt-3 max-w-prose text-[14px] leading-relaxed opacity-65">
          Remove para sempre todas as peças, compras, medidas e fotos do guarda-roupa. Baixe o ZIP antes se quiser guardar.
          Para confirmar, digite APAGAR.
        </p>
        <div className="mt-5 flex flex-wrap items-center gap-3">
          <input
            value={confirmacao}
            onChange={(e) => setConfirmacao(e.target.value)}
            placeholder="APAGAR"
            className="w-40 border-b border-[var(--color-border)] bg-transparent py-2 text-[16px] outline-none"
          />
          <button
            disabled={confirmacao !== "APAGAR"}
            onClick={apagar}
            className="rounded-full px-5 py-2.5 text-[14px] text-red-500 ring-1 ring-red-500/50 transition disabled:opacity-30"
          >
            Apagar tudo
          </button>
        </div>
        {msg && <p className="mt-3 text-[13px] opacity-70">{msg}</p>}
      </section>
    </main>
  );
}
