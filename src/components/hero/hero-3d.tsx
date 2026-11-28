"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import { HeroStatic } from "@/components/hero/hero-static";
import type { HeroCores } from "@/components/hero/hero-scene";

// three + R3F + drei só entram no navegador, e só depois que a página já
// está interativa (ver `liberado` abaixo). Nada disso vai no HTML do servidor.
const HeroScene = dynamic(() => import("@/components/hero/hero-scene"), {
  ssr: false,
  loading: () => null,
});

type Modo = "aguardando" | "estatico" | "3d";

function temWebGL(): boolean {
  try {
    const c = document.createElement("canvas");
    return Boolean(c.getContext("webgl2") || c.getContext("webgl"));
  } catch {
    return false;
  }
}

/** Celular fraco ou economia de dados: fica na imagem estática. */
function aparelhoFraco(): boolean {
  const nav = navigator as Navigator & {
    deviceMemory?: number;
    connection?: { saveData?: boolean };
  };
  if (nav.connection?.saveData) return true;
  const toque = window.matchMedia("(pointer: coarse)").matches;
  if (!toque) return false;
  const poucaMemoria = typeof nav.deviceMemory === "number" && nav.deviceMemory <= 4;
  const poucosNucleos =
    typeof nav.hardwareConcurrency === "number" && nav.hardwareConcurrency <= 4;
  return poucaMemoria || poucosNucleos;
}

function lerCores(): HeroCores {
  const css = getComputedStyle(document.documentElement);
  const v = (nome: string, padrao: string) => css.getPropertyValue(nome).trim() || padrao;
  // color-mix() não é entendido pelo three; a borda vira o tom "muted".
  return {
    fundo: v("--color-background", "#141414"),
    superficie: v("--color-surface", "#1d1d1d"),
    texto: v("--color-foreground", "#ececec"),
    suave: v("--color-muted", "#a6a9a6"),
    destaque: v("--color-accent", "#97d099"),
    destaqueSuave: v("--color-accent-soft", "#2a332a"),
    secundaria: v("--color-secondary", "#325c6e"),
    fonteTitulo: "",
  };
}

/** Resolve var(--x) encadeado: getPropertyValue devolve o texto cru da variável. */
function resolverCor(valor: string): string {
  const sonda = document.createElement("span");
  sonda.style.color = valor;
  sonda.style.display = "none";
  document.body.appendChild(sonda);
  const cor = getComputedStyle(sonda).color;
  sonda.remove();
  return cor || valor;
}

function coresResolvidas(): HeroCores {
  const { fonteTitulo: _ignorada, ...brutas } = lerCores();
  void _ignorada;
  const cores = Object.fromEntries(
    Object.entries(brutas).map(([k, valor]) => [k, resolverCor(valor)])
  ) as Omit<HeroCores, "fonteTitulo">;
  // A Fraunces vem do next/font com um nome gerado; ele está na variável CSS.
  const fonteTitulo = getComputedStyle(document.documentElement)
    .getPropertyValue("--font-display")
    .trim();
  return { ...cores, fonteTitulo };
}

export function Hero3D({ sigla }: { sigla: string }) {
  const caixa = useRef<HTMLDivElement>(null);
  const [modo, setModo] = useState<Modo>("aguardando");
  const [cores, setCores] = useState<HeroCores | null>(null);
  const [visivel, setVisivel] = useState(true);
  const [parado, setParado] = useState(false);

  useEffect(() => {
    let cancelado = false;
    let ocioso: number | undefined;

    const decidir = () => {
      if (cancelado) return;
      if (!temWebGL() || aparelhoFraco()) {
        setModo("estatico");
        return;
      }
      setParado(window.matchMedia("(prefers-reduced-motion: reduce)").matches);
      // O logo é desenhado num canvas 2D: espera a fonte do título para não
      // sair com a fonte reserva.
      const pronto = () => {
        if (cancelado) return;
        setCores(coresResolvidas());
        setModo("3d");
      };
      if (document.fonts?.ready) document.fonts.ready.then(pronto, pronto);
      else pronto();
    };

    // Espera o load e um momento ocioso: o 3D nunca disputa com o primeiro paint.
    const agendar = () => {
      const w = window as Window & {
        requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number;
      };
      if (w.requestIdleCallback) {
        ocioso = w.requestIdleCallback(decidir, { timeout: 2500 });
      } else {
        ocioso = window.setTimeout(decidir, 600);
      }
    };

    if (document.readyState === "complete") agendar();
    else window.addEventListener("load", agendar, { once: true });

    return () => {
      cancelado = true;
      window.removeEventListener("load", agendar);
      if (ocioso !== undefined) {
        const w = window as Window & { cancelIdleCallback?: (id: number) => void };
        if (w.cancelIdleCallback) w.cancelIdleCallback(ocioso);
        window.clearTimeout(ocioso);
      }
    };
  }, []);

  useEffect(() => {
    if (modo !== "3d") return;

    const el = caixa.current;
    const io = new IntersectionObserver(([e]) => setVisivel(e.isIntersecting), {
      threshold: 0.05,
    });
    if (el) io.observe(el);

    // Troca de tema: as cores da cena acompanham as variáveis CSS.
    const mo = new MutationObserver(() => setCores(coresResolvidas()));
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });

    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const aoMudar = () => setParado(mq.matches);
    mq.addEventListener("change", aoMudar);

    return () => {
      io.disconnect();
      mo.disconnect();
      mq.removeEventListener("change", aoMudar);
    };
  }, [modo]);

  const tresD = modo === "3d" && cores;

  return (
    <div ref={caixa} className="relative h-full w-full">
      {/* A ilustração segura o espaço (sem salto de layout) até a cena assumir. */}
      <div
        className={`absolute inset-0 transition-opacity duration-500 ${
          tresD ? "pointer-events-none opacity-0" : "opacity-100"
        }`}
        aria-hidden={tresD ? true : undefined}
      >
        <HeroStatic sigla={sigla} />
      </div>
      {tresD && (
        <div className="absolute inset-0">
          <HeroScene sigla={sigla} cores={cores} visivel={visivel} parado={parado} />
        </div>
      )}
    </div>
  );
}
