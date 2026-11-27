"use client";

import { useEffect, useRef, useState } from "react";

export interface ProjectDemoProps {
  titulo: string;
  tipo: "iframe" | "video" | "imagens" | "link";
  /** URL já normalizada (https://…); vazia quando não há demo. */
  url: string;
  capa: string;
  /** Só vale para iframe: o destino aceita ser embutido (checado no servidor). */
  embutivel: boolean;
  /** Altura do iframe quando ativo. */
  alturaIframe?: number;
}

function Capa({ titulo, capa, aviso }: { titulo: string; capa: string; aviso?: string }) {
  if (capa) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={capa}
        alt={`Capa do projeto ${titulo}`}
        loading="lazy"
        decoding="async"
        className="h-full w-full object-cover"
      />
    );
  }
  return (
    <div className="flex h-full w-full flex-col items-center justify-center gap-1.5 bg-[var(--color-accent-soft)] px-4 text-center">
      <span className="font-[family-name:var(--font-display)] text-[22px] font-semibold">
        {titulo}
      </span>
      {aviso && (
        <span
          className="text-[11px] text-[var(--color-muted)]"
          style={{ fontFamily: "var(--font-mono)" }}
        >
          {aviso}
        </span>
      )}
    </div>
  );
}

/**
 * Vídeo de demonstração: toca mudo e em loop só enquanto está na tela, e fica
 * parado para quem pediu menos movimento (aí aparecem os controles).
 */
function VideoDemo({ titulo, url, capa }: { titulo: string; url: string; capa: string }) {
  const ref = useRef<HTMLVideoElement>(null);
  const [reduzido, setReduzido] = useState(false);

  useEffect(() => {
    const video = ref.current;
    if (!video) return;

    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const aplicar = () => setReduzido(mq.matches);
    aplicar();
    mq.addEventListener("change", aplicar);

    const io = new IntersectionObserver(
      ([entrada]) => {
        if (mq.matches) return;
        if (entrada.isIntersecting) {
          video.play().catch(() => {});
        } else {
          video.pause();
        }
      },
      { threshold: 0.5 }
    );
    io.observe(video);

    return () => {
      io.disconnect();
      mq.removeEventListener("change", aplicar);
    };
  }, []);

  return (
    <video
      ref={ref}
      src={url}
      poster={capa || undefined}
      muted
      loop
      playsInline
      preload="none"
      controls={reduzido}
      aria-label={`Vídeo de demonstração do projeto ${titulo}`}
      className="h-full w-full bg-black object-cover"
    />
  );
}

export function ProjectDemo({
  titulo,
  tipo,
  url,
  capa,
  embutivel,
  alturaIframe = 440,
}: ProjectDemoProps) {
  const [aberto, setAberto] = useState(false);

  if (tipo === "iframe" && url && embutivel) {
    if (aberto) {
      return (
        <div
          className="w-full overflow-hidden border-b border-[var(--color-border)] bg-black"
          style={{ height: alturaIframe }}
        >
          <iframe
            src={url}
            title={`Demonstração ao vivo de ${titulo}`}
            loading="lazy"
            referrerPolicy="no-referrer"
            sandbox="allow-scripts allow-same-origin allow-forms allow-pointer-lock"
            allow="fullscreen"
            className="h-full w-full border-0"
          />
        </div>
      );
    }
    return (
      <div className="relative aspect-video w-full overflow-hidden border-b border-[var(--color-border)]">
        <Capa titulo={titulo} capa={capa} aviso="protótipo ao vivo" />
        <div className="absolute inset-0 flex items-end justify-start bg-gradient-to-t from-black/55 to-transparent p-4">
          <button
            type="button"
            onClick={() => setAberto(true)}
            className="rounded-[10px] border border-[var(--color-accent)] bg-[var(--color-accent)] px-4 py-2 text-sm text-[var(--color-on-accent)] transition hover:bg-[var(--color-accent-strong)]"
          >
            Testar aqui
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="aspect-video w-full overflow-hidden border-b border-[var(--color-border)]">
      {tipo === "video" && url ? (
        <VideoDemo titulo={titulo} url={url} capa={capa} />
      ) : (
        <Capa
          titulo={titulo}
          capa={capa}
          aviso={tipo === "video" ? "vídeo em breve" : undefined}
        />
      )}
    </div>
  );
}
