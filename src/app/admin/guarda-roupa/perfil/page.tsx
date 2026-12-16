"use client";

import { useEffect, useRef, useState } from "react";
import type { Medidas, Perfil, TamanhoPorMarca } from "@/lib/guarda-roupa/tipos";
import { api, urlFoto } from "../_componentes/cliente";

const rotulo = "block text-[11.5px] uppercase tracking-[0.12em] opacity-55";
const entrada =
  "mt-1.5 w-full border-b border-[var(--color-border)] bg-transparent py-2 text-[16px] outline-none focus:border-[var(--color-foreground)]";

const CAMPOS_MEDIDAS: { k: keyof Omit<Medidas, "data" | "calcado">; label: string }[] = [
  { k: "pesoKg", label: "Peso (kg)" },
  { k: "peitoCm", label: "Peito (cm)" },
  { k: "cinturaUmbigoCm", label: "Cintura no umbigo (cm)" },
  { k: "quadrilCm", label: "Quadril (cm)" },
  { k: "peCinturaCalcaCm", label: "Pé até a cintura da calça (cm)" },
  { k: "cinturaOmbroCm", label: "Cintura até o ombro (cm)" },
  { k: "comprimentoPeCm", label: "Comprimento do pé (cm)" },
  { k: "ombroCm", label: "Ombro a ombro (cm)" },
  { k: "pescocoCm", label: "Pescoço (cm)" },
  { k: "bracoComprimentoCm", label: "Comprimento do braço (cm)" },
  { k: "bracoCircCm", label: "Circunferência do braço (cm)" },
  { k: "mangaCm", label: "Comprimento da manga (cm)" },
  { k: "coxaCm", label: "Coxa (cm)" },
  { k: "entrepernaCm", label: "Entreperna (cm)" },
  { k: "cinturaCalcaCm", label: "Cintura onde usa a calça (cm)" },
];

const num = (n: number | null | undefined) => (n == null ? "" : String(n).replace(".", ","));
const lerNum = (t: string) => {
  const n = Number(t.replace(",", "."));
  return t.trim() === "" || !Number.isFinite(n) ? null : n;
};

function Secao({ titulo, children }: { titulo: string; children: React.ReactNode }) {
  return (
    <section className="mt-12">
      <h2 className="font-[family-name:var(--font-display)] text-[21px] font-medium">{titulo}</h2>
      <div className="mt-5">{children}</div>
    </section>
  );
}

export default function PaginaPerfil() {
  const [p, setP] = useState<Perfil | null>(null);
  const [medidas, setMedidas] = useState<Record<string, string>>({});
  const [listas, setListas] = useState({ estilos: "", cores: "", evitar: "" });
  const [erro, setErro] = useState("");
  const [aviso, setAviso] = useState("");
  const [salvando, setSalvando] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const inputFoto = useRef<HTMLInputElement>(null);

  function carregar(perfil: Perfil) {
    setP(perfil);
    const ultima = perfil.medidas[perfil.medidas.length - 1];
    const m: Record<string, string> = { calcado: ultima?.calcado ?? "" };
    for (const { k } of CAMPOS_MEDIDAS) m[k] = num(ultima ? ultima[k] : null);
    setMedidas(m);
    setListas({
      estilos: perfil.estilos.join(", "),
      cores: perfil.cores.join(", "),
      evitar: perfil.evitar.join(", "),
    });
  }

  useEffect(() => {
    api.perfil().then((r) => carregar(r.perfil)).catch((e) => setErro(e.message));
  }, []);

  if (erro && !p) return <p className="mt-10 text-red-500">{erro}</p>;
  if (!p) return <p className="mt-10 opacity-50">Carregando…</p>;

  const set = <K extends keyof Perfil>(k: K, valor: Perfil[K]) => setP((x) => (x ? { ...x, [k]: valor } : x));
  const separar = (t: string) => t.split(",").map((x) => x.trim()).filter(Boolean);

  async function salvar() {
    if (!p) return;
    setSalvando(true);
    setErro("");
    try {
      const m: Record<string, unknown> = { calcado: medidas.calcado };
      for (const { k } of CAMPOS_MEDIDAS) m[k] = lerNum(medidas[k] ?? "");
      const { perfil } = await api.salvarPerfil({
        ...p,
        estilos: separar(listas.estilos),
        cores: separar(listas.cores),
        evitar: separar(listas.evitar),
        medidas: m,
      });
      const novaLinha = perfil.medidas.length > p.medidas.length;
      carregar(perfil);
      setAviso(novaLinha ? "Perfil salvo. As medidas novas entraram no histórico." : "Perfil salvo.");
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Não foi possível salvar.");
    } finally {
      setSalvando(false);
    }
  }

  async function adicionarFotos(e: React.ChangeEvent<HTMLInputElement>) {
    const arquivos = Array.from(e.target.files ?? []);
    e.target.value = "";
    if (!arquivos.length || !p) return;
    setEnviando(true);
    try {
      const novas = [];
      for (const a of arquivos) {
        const arquivo = await api.enviarFoto(a);
        novas.push({ id: crypto.randomUUID(), arquivo, autorizadaParaIA: false, descricao: "", data: new Date().toISOString() });
      }
      const { perfil } = await api.salvarPerfil({ fotos: [...p.fotos, ...novas] });
      setP((x) => (x ? { ...x, fotos: perfil.fotos } : x));
    } catch (err) {
      setErro(err instanceof Error ? err.message : "Falha ao enviar a foto.");
    } finally {
      setEnviando(false);
    }
  }

  async function atualizarFotos(fotos: Perfil["fotos"]) {
    const { perfil } = await api.salvarPerfil({ fotos });
    setP((x) => (x ? { ...x, fotos: perfil.fotos } : x));
  }

  const tamanhos = p.tamanhosPorMarca;
  const setTam = (i: number, campo: keyof TamanhoPorMarca, valor: string) =>
    set("tamanhosPorMarca", tamanhos.map((t, j) => (j === i ? { ...t, [campo]: valor } : t)));

  return (
    <main>
      <h1 className="font-[family-name:var(--font-display)] text-[34px] font-medium leading-tight sm:text-[42px]">
        Perfil
      </h1>
      <p className="mt-2 max-w-prose text-[14px] opacity-60">
        Base das recomendações. Tamanho nunca é universal: registre o que serve em cada marca e modelagem.
      </p>

      <Secao titulo="Você">
        <div className="grid gap-x-8 gap-y-6 sm:grid-cols-2">
          <label><span className={rotulo}>Sexo</span><input className={entrada} value={p.sexo} onChange={(e) => set("sexo", e.target.value)} /></label>
          <label><span className={rotulo}>Idade</span><input className={entrada} inputMode="numeric" value={num(p.idade)} onChange={(e) => set("idade", lerNum(e.target.value))} /></label>
          <label><span className={rotulo}>Altura (cm)</span><input className={entrada} inputMode="decimal" value={num(p.alturaCm)} onChange={(e) => set("alturaCm", lerNum(e.target.value))} /></label>
          <label><span className={rotulo}>Cidade</span><input className={entrada} value={p.cidade} onChange={(e) => set("cidade", e.target.value)} /></label>
          <label className="sm:col-span-2"><span className={rotulo}>Estrutura corporal</span><input className={entrada} value={p.estrutura} onChange={(e) => set("estrutura", e.target.value)} /></label>
          <label className="sm:col-span-2"><span className={rotulo}>Caimento preferido</span><input className={entrada} value={p.caimento} onChange={(e) => set("caimento", e.target.value)} /></label>
        </div>
      </Secao>

      <Secao titulo="Medidas">
        <div className="grid gap-x-8 gap-y-6 sm:grid-cols-2">
          {CAMPOS_MEDIDAS.map(({ k, label }) => (
            <label key={k}>
              <span className={rotulo}>{label}</span>
              <input className={entrada} inputMode="decimal" value={medidas[k] ?? ""} onChange={(e) => setMedidas((m) => ({ ...m, [k]: e.target.value }))} />
            </label>
          ))}
          <label>
            <span className={rotulo}>Calçado</span>
            <input className={entrada} value={medidas.calcado ?? ""} onChange={(e) => setMedidas((m) => ({ ...m, calcado: e.target.value }))} />
          </label>
        </div>
        {p.medidas.length > 1 && (
          <details className="mt-6 text-[13px]">
            <summary className="cursor-pointer opacity-60">Histórico ({p.medidas.length} registros)</summary>
            <div className="no-scrollbar mt-3 overflow-x-auto">
              <table className="w-full min-w-[560px] text-left">
                <thead className="opacity-50">
                  <tr>
                    <th className="py-1.5 pr-3 font-normal">Data</th>
                    {CAMPOS_MEDIDAS.map((c) => <th key={c.k} className="py-1.5 pr-3 font-normal">{c.label.replace(/ \(.*\)/, "")}</th>)}
                    <th className="py-1.5 font-normal">Calçado</th>
                  </tr>
                </thead>
                <tbody>
                  {[...p.medidas].reverse().map((m) => (
                    <tr key={m.data} className="border-t border-[var(--color-border)]">
                      <td className="py-1.5 pr-3">{new Date(m.data).toLocaleDateString("pt-BR")}</td>
                      {CAMPOS_MEDIDAS.map((c) => <td key={c.k} className="py-1.5 pr-3">{num(m[c.k]) || "—"}</td>)}
                      <td className="py-1.5">{m.calcado || "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </details>
        )}
      </Secao>

      <Secao titulo="Estilo">
        <div className="grid gap-y-6">
          <label><span className={rotulo}>Estilos (separe por vírgula)</span><input className={entrada} value={listas.estilos} onChange={(e) => setListas((l) => ({ ...l, estilos: e.target.value }))} /></label>
          <label><span className={rotulo}>Cores preferidas</span><input className={entrada} value={listas.cores} onChange={(e) => setListas((l) => ({ ...l, cores: e.target.value }))} /></label>
          <label><span className={rotulo}>Evitar</span><input className={entrada} value={listas.evitar} onChange={(e) => setListas((l) => ({ ...l, evitar: e.target.value }))} /></label>
          <label><span className={rotulo}>Observações</span><textarea rows={3} className={`${entrada} resize-none`} value={p.observacoes} onChange={(e) => set("observacoes", e.target.value)} /></label>
        </div>
      </Secao>

      <Secao titulo="Tamanhos por marca">
        {tamanhos.length === 0 && <p className="text-[14px] opacity-50">Nenhum registro ainda.</p>}
        <div className="grid gap-6">
          {tamanhos.map((t, i) => (
            <div key={t.id} className="grid grid-cols-2 gap-x-6 gap-y-3 sm:grid-cols-5">
              <input className={entrada} placeholder="Marca" value={t.marca} onChange={(e) => setTam(i, "marca", e.target.value)} />
              <input className={entrada} placeholder="Peça" value={t.peca} onChange={(e) => setTam(i, "peca", e.target.value)} />
              <input className={entrada} placeholder="Modelagem" value={t.modelagem} onChange={(e) => setTam(i, "modelagem", e.target.value)} />
              <input className={entrada} placeholder="Tamanho" value={t.tamanho} onChange={(e) => setTam(i, "tamanho", e.target.value)} />
              <div className="flex items-end gap-2">
                <input className={entrada} placeholder="Observação" value={t.observacao} onChange={(e) => setTam(i, "observacao", e.target.value)} />
                <button type="button" className="pb-2 text-[13px] opacity-50 hover:opacity-100" onClick={() => set("tamanhosPorMarca", tamanhos.filter((_, j) => j !== i))}>✕</button>
              </div>
            </div>
          ))}
        </div>
        <button
          type="button"
          className="mt-5 text-[13.5px] underline underline-offset-2 opacity-70 hover:opacity-100"
          onClick={() => set("tamanhosPorMarca", [...tamanhos, { id: crypto.randomUUID(), marca: "", peca: "", modelagem: "", tamanho: "", observacao: "" }])}
        >
          + Registro
        </button>
      </Secao>

      <div className="mt-10 flex items-center justify-end gap-4">
        {aviso && <span className="text-[13px] opacity-60">{aviso}</span>}
        {erro && <span className="text-[13px] text-red-500">{erro}</span>}
        <button
          onClick={salvar}
          disabled={salvando}
          className="rounded-full bg-[var(--color-foreground)] px-7 py-3 text-[15px] text-[var(--color-background)] transition hover:opacity-85 disabled:opacity-40"
        >
          {salvando ? "Salvando…" : "Salvar perfil"}
        </button>
      </div>

      <Secao titulo="Fotos pessoais">
        <p className="max-w-prose text-[13.5px] leading-relaxed opacity-60">
          Ficam só no seu servidor. Nenhuma vai para uma IA, a não ser as que você marcar como autorizadas, e só quando o consultor existir (fase 2).
        </p>
        <div className="mt-5 grid grid-cols-2 gap-4 sm:grid-cols-4">
          {p.fotos.map((f) => (
            <figure key={f.id}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={urlFoto(f.arquivo)} alt="" className="aspect-[3/4] w-full object-cover" />
              <figcaption className="mt-2 space-y-1.5 text-[12.5px]">
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={f.autorizadaParaIA}
                    onChange={(e) => atualizarFotos(p.fotos.map((x) => (x.id === f.id ? { ...x, autorizadaParaIA: e.target.checked } : x)))}
                  />
                  Autorizada para IA
                </label>
                <button
                  className="opacity-50 hover:opacity-100"
                  onClick={() => {
                    if (window.confirm("Apagar esta foto para sempre?")) atualizarFotos(p.fotos.filter((x) => x.id !== f.id));
                  }}
                >
                  apagar
                </button>
              </figcaption>
            </figure>
          ))}
          <button
            disabled={enviando}
            onClick={() => inputFoto.current?.click()}
            className="flex aspect-[3/4] flex-col items-center justify-center gap-1 bg-[var(--color-surface)] text-[13px] opacity-80 transition hover:opacity-100 disabled:opacity-40"
          >
            <span className="text-[26px] font-light">+</span>
            {enviando ? "Enviando…" : "Adicionar foto"}
          </button>
        </div>
        <input ref={inputFoto} type="file" accept="image/*" multiple hidden onChange={adicionarFotos} />
      </Secao>
    </main>
  );
}
