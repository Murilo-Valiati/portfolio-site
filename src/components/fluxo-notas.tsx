const ETAPAS = [
  { titulo: "Back Tap", detalhe: "toque nas costas do iPhone" },
  { titulo: "Áudio", detalhe: "gravado pelo atalho" },
  { titulo: "Gemini API", detalhe: "transcreve e estrutura" },
  { titulo: "Reclaim.ai", detalhe: "tarefa criada sozinha" },
];

/** Diagrama do fluxo do Pipeline de Notas: horizontal no desktop, vertical no celular. */
export function FluxoNotas() {
  return (
    <ol
      aria-label="Fluxo do Pipeline de Notas"
      className="flex flex-col items-stretch gap-2 sm:flex-row sm:items-center"
    >
      {ETAPAS.map((etapa, i) => (
        <li key={etapa.titulo} className="flex flex-col items-center gap-2 sm:flex-1 sm:flex-row">
          <div className="w-full rounded-[12px] border border-[var(--color-border)] bg-[var(--color-surface)] px-4 py-3 text-center">
            <div className="text-sm font-semibold">{etapa.titulo}</div>
            <div
              className="mt-1 text-[11px] text-[var(--color-muted)]"
              style={{ fontFamily: "var(--font-mono)" }}
            >
              {etapa.detalhe}
            </div>
          </div>
          {i < ETAPAS.length - 1 && (
            <span aria-hidden="true" className="text-[var(--color-accent)] sm:px-0.5">
              <span className="sm:hidden">↓</span>
              <span className="hidden sm:inline">→</span>
            </span>
          )}
        </li>
      ))}
    </ol>
  );
}
