"use client";

import { use, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import type { Compra, Peca } from "@/lib/guarda-roupa/tipos";
import { FormPeca } from "../../_componentes/form-peca";
import { api, v } from "../../_componentes/cliente";

export default function FichaPeca({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const router = useRouter();
  const [peca, setPeca] = useState<Peca | null>(null);
  const [compras, setCompras] = useState<Compra[]>([]);
  const [pecasIds, setPecasIds] = useState<Set<string>>(new Set());
  const [erro, setErro] = useState("");
  const [aviso, setAviso] = useState("");
  const [versao, setVersao] = useState(0);

  useEffect(() => {
    api
      .listar()
      .then((r) => {
        const p = r.pecas.find((x) => x.id === id);
        if (!p) throw new Error("Peça não encontrada.");
        setPeca(p);
        setCompras(r.compras);
        setPecasIds(new Set(r.pecas.map((x) => x.id)));
      })
      .catch((e) => setErro(e.message));
  }, [id]);

  async function alternar(campo: "favorita" | "arquivada" | "rascunho", valor: boolean, msg: string) {
    if (!peca) return;
    const dados: Record<string, unknown> = { [campo]: valor };
    // Confirmar a peça confirma também as sugestões da IA que ficaram nela.
    if (campo === "rascunho" && !valor) {
      for (const [k, c] of Object.entries(peca)) {
        if (c && typeof c === "object" && "origem" in c && (c as { origem: string }).origem === "ia") {
          dados[k] = { ...(c as object), origem: "eu" };
        }
      }
    }
    const { peca: nova } = await api.atualizar(peca.id, dados);
    setPeca(nova);
    setAviso(msg);
  }

  async function excluir() {
    if (!peca) return;
    if (!window.confirm(`Excluir "${v(peca.nome)}" para sempre, com as fotos? Não dá para desfazer. Para só esconder, use Arquivar.`)) return;
    await api.excluir(peca.id);
    router.replace("/admin/guarda-roupa");
  }

  if (erro) return <p className="mt-10 text-red-500">{erro}</p>;
  if (!peca) return <p className="mt-10 opacity-50">Carregando…</p>;

  const compra = peca.compraId ? compras.find((c) => c.id === peca.compraId) ?? null : null;
  const botao = "rounded-full px-4 py-2 text-[13px] transition bg-[var(--color-surface)] hover:opacity-80";

  return (
    <main>
      <h1 className="font-[family-name:var(--font-display)] text-[30px] font-medium leading-tight sm:text-[38px]">
        {v(peca.nome)}
      </h1>

      {peca.rascunho && (
        <div className="mt-5 bg-[var(--color-accent-soft)] px-5 py-4 text-[14px] leading-relaxed">
          Esta peça ainda não foi conferida. Revise os campos (os marcados como IA são sugestões), adicione as fotos reais e confirme.
          <button
            onClick={() => alternar("rascunho", false, "Peça confirmada.")}
            className="ml-2 underline underline-offset-2"
          >
            Está tudo certo
          </button>
        </div>
      )}

      <div className="mt-5 flex flex-wrap gap-2">
        <button className={botao} onClick={() => alternar("favorita", !peca.favorita, peca.favorita ? "Saiu das favoritas." : "Favoritada.")}>
          {peca.favorita ? "★ Favorita" : "☆ Favoritar"}
        </button>
        <button className={botao} onClick={() => alternar("arquivada", !peca.arquivada, peca.arquivada ? "Voltou ao acervo." : "Arquivada: some das listas, mas o histórico fica.")}>
          {peca.arquivada ? "Desarquivar" : "Arquivar"}
        </button>
        <button className={`${botao} text-red-500`} onClick={excluir}>
          Excluir
        </button>
      </div>
      {aviso && <p className="mt-3 text-[13px] opacity-60">{aviso}</p>}

      <div className="mt-10">
        <FormPeca
          key={versao}
          inicial={peca}
          compra={compra}
          pecasDaCompra={compra?.itens.filter((x) => pecasIds.has(x)).length}
          textoBotao="Salvar alterações"
          aoSalvar={async (dados) => {
            const { peca: nova } = await api.atualizar(peca.id, dados);
            setPeca(nova);
            setVersao((x) => x + 1);
            setAviso("Alterações salvas.");
            window.scrollTo({ top: 0, behavior: "smooth" });
          }}
        />
      </div>
    </main>
  );
}
