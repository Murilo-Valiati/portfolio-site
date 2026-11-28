/**
 * Versão parada da cena do hero: aparece antes do 3D carregar e fica no lugar
 * dele quando não há WebGL, o aparelho é fraco ou a pessoa economiza dados.
 * É um SVG leve da mesma mesa (monitor com o logo, gabinete, cadeira).
 */
export function HeroStatic({ sigla }: { sigla: string }) {
  return (
    <svg
      viewBox="0 0 560 380"
      role="img"
      aria-label="Ilustração de uma mesa de trabalho com monitor mostrando o logo, gabinete e cadeira"
      className="h-full w-full"
      preserveAspectRatio="xMidYMid meet"
    >
      <ellipse cx={285} cy={338} rx={235} ry={22} fill="#000" opacity={0.14} />

      {/* pés e tampo */}
      <rect x={70} y={226} width={14} height={104} fill="#1f2a44" />
      <rect x={456} y={226} width={14} height={104} fill="#1f2a44" />
      <rect x={52} y={204} width={436} height={16} rx={4} fill="#b8894f" />
      <rect x={58} y={220} width={424} height={8} fill="#8f6636" />

      {/* suporte e monitor */}
      <rect x={128} y={190} width={236} height={7} rx={2} fill="#b8894f" />
      <rect x={236} y={150} width={10} height={40} fill="#2a2c33" />
      <rect x={206} y={186} width={70} height={5} rx={2} fill="#2a2c33" />
      <rect x={130} y={58} width={222} height={100} rx={7} fill="#3a3d47" />
      <rect x={137} y={65} width={208} height={86} rx={3} fill="#0f1412" />
      <text
        x={241}
        y={118}
        textAnchor="middle"
        fontFamily="var(--font-display), Georgia, serif"
        fontSize={42}
        fontWeight={600}
        fill="var(--color-accent)"
      >
        {sigla}
      </text>
      <rect x={226} y={130} width={30} height={3} rx={1.5} fill="var(--color-accent)" />

      {/* caixas de som, teclado, caneca */}
      <rect x={96} y={160} width={22} height={44} rx={2} fill="#2a2c33" />
      <rect x={372} y={160} width={22} height={44} rx={2} fill="#2a2c33" />
      <rect x={196} y={196} width={96} height={8} rx={2} fill="#eceef2" />
      <rect x={150} y={188} width={16} height={16} rx={2} fill="#eceef2" />

      {/* gabinete com fans */}
      <rect x={408} y={96} width={58} height={108} rx={4} fill="#eceef2" />
      <rect x={414} y={104} width={46} height={92} rx={2} fill="#131820" />
      {[122, 150, 178].map((cy) => (
        <circle
          key={cy}
          cx={437}
          cy={cy}
          r={10}
          fill="none"
          stroke="var(--color-accent)"
          strokeWidth={3}
        />
      ))}

      {/* cadeira */}
      <rect x={300} y={196} width={58} height={74} rx={8} fill="#2a2c33" />
      <rect x={316} y={176} width={26} height={16} rx={4} fill="#2a2c33" />
      <rect x={292} y={270} width={74} height={14} rx={5} fill="#3a3d47" />
      <rect x={325} y={284} width={8} height={32} fill="#3a3d47" />
      <rect x={294} y={316} width={70} height={6} rx={3} fill="#2a2c33" />
      <circle cx={298} cy={328} r={5} fill="#15161a" />
      <circle cx={329} cy={330} r={5} fill="#15161a" />
      <circle cx={360} cy={328} r={5} fill="#15161a" />
    </svg>
  );
}
