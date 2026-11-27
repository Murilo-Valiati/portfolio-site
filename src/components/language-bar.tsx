export function LanguageBar({ name, level }: { name: string; level: string }) {
  return (
    <div className="rounded-[14px] border border-[var(--color-border)] bg-[var(--color-surface)] px-5 py-4">
      <div className="text-sm font-medium">{name}</div>
      {level && (
        <div
          className="mt-1 text-[12.5px] text-[var(--color-muted)]"
          style={{ fontFamily: "var(--font-mono)" }}
        >
          {level}
        </div>
      )}
    </div>
  );
}
