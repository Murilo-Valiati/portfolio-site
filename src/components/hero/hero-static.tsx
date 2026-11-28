/* eslint-disable @next/next/no-img-element -- imagem pré-renderizada, servida estática */

/**
 * Versão parada da cena do hero: sempre em telas de toque, e no desktop quando
 * não há WebGL ou a pessoa economiza dados. São capturas da própria cena 3D
 * (uma por tema), geradas com `scripts/capturar-hero.mjs`. Só a do tema ativo
 * é baixada.
 */

/**
 * Versão parada da cena do hero, para quando não há WebGL
 * ou a pessoa economiza dados, e sempre em telas de toque. São capturas da própria cena 3D (uma por tema),
 * geradas com `scripts/capturar-hero.mjs`. Só a do tema ativo é baixada.
 */
export function HeroStatic({ sigla }: { sigla: string }) {
  const rotulo = `Ilustração de um estúdio de tecnologia: mesa com monitor mostrando código, rack de servidores, painel de rede e o logo ${sigla} no quadro da parede`;
  return (
    <>
      <img
        src="/hero/estudio-claro.webp"
        alt={rotulo}
        width={1100}
        height={1026}
        loading="lazy"
        fetchPriority="high"
        decoding="async"
        className="hero-tema-claro h-full w-full object-contain"
      />
      <img
        src="/hero/estudio-escuro.webp"
        alt={rotulo}
        width={1100}
        height={1026}
        loading="lazy"
        fetchPriority="high"
        decoding="async"
        className="hero-tema-escuro h-full w-full object-contain"
      />
    </>
  );
}
