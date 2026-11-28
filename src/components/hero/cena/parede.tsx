"use client";

import { useContext, useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import {
  Bloco,
  Caixa,
  Cilindro,
  Flutuar,
  Leds,
  Parado,
  P,
  Planta,
  luz,
  mat,
  type HeroCores,
  type Led,
  type V3,
} from "@/components/hero/cena/base";
import { texturaCartao, texturaSite } from "@/components/hero/cena/telas";

type No = { x: number; y: number; tipo: "nucleo" | "switch" | "ponta" };

// Topologia em estrela estendida: núcleo, dois switches e as pontas.
const NOS: No[] = [
  { x: 0, y: 0.08, tipo: "nucleo" },
  { x: -0.55, y: 0.3, tipo: "switch" },
  { x: 0.55, y: -0.2, tipo: "switch" },
  { x: -0.9, y: -0.05, tipo: "ponta" },
  { x: -0.85, y: 0.5, tipo: "ponta" },
  { x: -0.3, y: 0.52, tipo: "ponta" },
  { x: 0.9, y: 0.15, tipo: "ponta" },
  { x: 0.88, y: -0.48, tipo: "ponta" },
  { x: 0.3, y: -0.5, tipo: "ponta" },
  { x: -0.35, y: -0.42, tipo: "ponta" },
  { x: 0.4, y: 0.48, tipo: "ponta" },
];
const ELOS: [number, number][] = [
  [0, 1],
  [0, 2],
  [1, 3],
  [1, 4],
  [1, 5],
  [2, 6],
  [2, 7],
  [2, 8],
  [0, 9],
  [0, 10],
];

const PACOTES = 7;

/** Pacotes de dados que correm pelos enlaces do painel, do núcleo às pontas. */
function Pacotes() {
  const ref = useRef<THREE.InstancedMesh>(null);
  const parado = useContext(Parado);
  const tempo = useRef(0);
  const m = useMemo(() => new THREE.Matrix4(), []);

  useFrame((_, delta) => {
    const malha = ref.current;
    if (!malha) return;
    if (!parado) tempo.current += delta;
    for (let i = 0; i < PACOTES; i++) {
      // cada pacote percorre um enlace por vez, alternando o sentido
      const ciclo = tempo.current * 0.55 + i * 0.37;
      const volta = Math.floor(ciclo);
      const [a, b] = ELOS[(i * 3 + volta * 5) % ELOS.length];
      const ida = (volta + i) % 2 === 0;
      const f = ciclo - volta;
      const origem = NOS[ida ? a : b];
      const destino = NOS[ida ? b : a];
      const visivel = f < 0.85;
      const k = Math.min(1, f / 0.85);
      m.makeScale(visivel ? 1 : 0.0001, visivel ? 1 : 0.0001, 1);
      m.setPosition(
        origem.x + (destino.x - origem.x) * k,
        origem.y + (destino.y - origem.y) * k,
        0.1
      );
      malha.setMatrixAt(i, m);
    }
    malha.instanceMatrix.needsUpdate = true;
  });

  return (
    <instancedMesh
      ref={ref}
      args={[undefined, undefined, PACOTES]}
      material={luz(P.salvia)}
      userData={{ semSombra: true }}
    >
      <sphereGeometry args={[0.026, 10, 8]} />
    </instancedMesh>
  );
}

/** Painel na parede lateral com o mapa da rede em relevo. */
export function PainelRede({ p, r }: { p: V3; r?: V3 }) {
  const moldura = mat(P.grafite, "metal");
  const fundo = mat(P.verdeProfundo, "fosco");
  const trilha = mat("#5f8f64", "plastico");

  const leds = useMemo<Led[]>(
    () =>
      NOS.filter((n) => n.tipo === "ponta").map((n, i) => ({
        p: [n.x, n.y, 0.125],
        cor: i % 4 === 2 ? P.ocre : P.salvia,
        pisca: 0.8 + (i % 3) * 0.5,
      })),
    []
  );

  return (
    <group position={p} rotation={r}>
      <Bloco p={[0, 0, 0.035]} s={[2.36, 1.56, 0.07]} raio={0.03} m={moldura} />
      <Caixa p={[0, 0, 0.072]} s={[2.22, 1.42, 0.01]} m={fundo} />

      {/* grade discreta */}
      {[-0.74, -0.37, 0, 0.37, 0.74].map((x) => (
        <Caixa key={`v${x}`} p={[x, 0, 0.078]} s={[0.006, 1.36, 0.002]} m={mat("#28492f", "fosco")} />
      ))}
      {[-0.4, 0, 0.4].map((y) => (
        <Caixa key={`h${y}`} p={[0, y, 0.078]} s={[2.16, 0.006, 0.002]} m={mat("#28492f", "fosco")} />
      ))}

      {/* enlaces */}
      {ELOS.map(([a, b]) => {
        const na = NOS[a];
        const nb = NOS[b];
        const dx = nb.x - na.x;
        const dy = nb.y - na.y;
        return (
          <Caixa
            key={`${a}-${b}`}
            p={[(na.x + nb.x) / 2, (na.y + nb.y) / 2, 0.086]}
            r={[0, 0, Math.atan2(dy, dx)]}
            s={[Math.hypot(dx, dy), 0.022, 0.012]}
            m={trilha}
          />
        );
      })}

      {/* nós */}
      {NOS.map((n, i) => {
        if (n.tipo === "nucleo") {
          return (
            <group key={i} position={[n.x, n.y, 0.08]}>
              <Cilindro r={[Math.PI / 2, 0, 0]} p={[0, 0, 0.02]} raio={0.17} altura={0.04} lados={28} m={mat(P.grafiteClaro, "metal")} />
              <Cilindro r={[Math.PI / 2, 0, 0]} p={[0, 0, 0.045]} raio={0.12} altura={0.03} lados={28} m={luz(P.salvia)} />
              <Cilindro r={[Math.PI / 2, 0, 0]} p={[0, 0, 0.062]} raio={0.06} altura={0.02} lados={20} m={mat(P.verdeProfundo, "plastico")} />
            </group>
          );
        }
        if (n.tipo === "switch") {
          return (
            <group key={i} position={[n.x, n.y, 0.08]}>
              <Bloco p={[0, 0, 0.025]} s={[0.26, 0.16, 0.05]} raio={0.02} m={mat(P.branco, "plastico")} />
              <Caixa p={[0, -0.02, 0.052]} s={[0.18, 0.03, 0.006]} m={mat(P.grafite, "fosco")} />
              <Caixa p={[-0.07, 0.035, 0.052]} s={[0.035, 0.025, 0.006]} m={luz(P.salvia)} />
            </group>
          );
        }
        return (
          <group key={i} position={[n.x, n.y, 0.08]}>
            <Bloco p={[0, 0, 0.02]} s={[0.15, 0.11, 0.04]} raio={0.018} m={mat(P.grafiteClaro, "plastico")} />
          </group>
        );
      })}
      <Leds itens={leds} tamanho={0.03} />
      <Pacotes />

      {/* etiqueta e status no rodapé do painel */}
      <Caixa p={[-0.86, -0.62, 0.08]} s={[0.34, 0.035, 0.006]} m={mat("#5f8f64", "plastico")} />
      <Caixa p={[0.98, -0.62, 0.08]} s={[0.04, 0.04, 0.008]} m={luz(P.salvia)} />
      <Caixa p={[0.9, -0.62, 0.08]} s={[0.04, 0.04, 0.008]} m={luz(P.ocre)} />
    </group>
  );
}

/** Quadro com o navegador e dois cartões de interface em camadas à frente. */
export function QuadroWeb({ p, sigla, cores }: { p: V3; sigla: string; cores: HeroCores }) {
  const site = useMemo(() => texturaSite(sigla, cores), [sigla, cores]);
  const codigo = useMemo(() => texturaCartao("codigo"), []);
  const componentes = useMemo(() => texturaCartao("componentes"), []);

  useEffect(() => () => site.dispose(), [site]);
  useEffect(
    () => () => {
      codigo.dispose();
      componentes.dispose();
    },
    [codigo, componentes]
  );

  const moldura = mat(P.grafite, "metal");

  const cartao = (pos: V3, rot: V3, mapa: THREE.Texture) => (
    <group position={pos} rotation={rot}>
      <Bloco s={[0.66, 0.46, 0.04]} raio={0.02} m={moldura} />
      <mesh position={[0, 0, 0.021]} userData={{ semSombra: true }}>
        <planeGeometry args={[0.6, 0.4]} />
        <meshBasicMaterial map={mapa} toneMapped={false} />
      </mesh>
    </group>
  );

  return (
    <group position={p}>
      <Bloco p={[0, 0, 0.035]} s={[1.76, 1.18, 0.07]} raio={0.03} m={moldura} />
      <mesh position={[0, 0, 0.071]} userData={{ semSombra: true }}>
        <planeGeometry args={[1.66, 1.08]} />
        <meshBasicMaterial map={site} toneMapped={false} />
      </mesh>

      {/* cartões de interface soltos à frente do quadro */}
      <Flutuar amplitude={0.035} velocidade={0.9}>
        {cartao([-0.86, -0.42, 0.27], [0, 0.18, 0], componentes)}
      </Flutuar>
      <Flutuar amplitude={0.04} velocidade={0.75} fase={2}>
        {cartao([0.86, 0.42, 0.35], [0, -0.14, 0], codigo)}
      </Flutuar>
    </group>
  );
}

/** Prateleira com livros, roteador e planta. */
export function Prateleira({ p }: { p: V3 }) {
  const madeira = mat(P.madeira, "madeira");
  const metal = mat(P.grafite, "metal");
  const livros: [number, number, string][] = [
    [0.07, 0.42, P.verdeEscuro],
    [0.09, 0.36, P.branco],
    [0.06, 0.45, P.ocre],
    [0.08, 0.38, "#325c6e"],
    [0.07, 0.41, P.terracota],
    [0.1, 0.34, P.verdeProfundo],
  ];
  let cursor = -0.98;

  return (
    <group position={p}>
      <Bloco p={[0, 0, 0.21]} s={[2.3, 0.07, 0.42]} raio={0.025} m={madeira} />
      {[-0.8, 0.8].map((x) => (
        <group key={x} position={[x, -0.04, 0]}>
          <Caixa p={[0, -0.12, 0.02]} s={[0.04, 0.24, 0.04]} m={metal} />
          <Caixa p={[0, -0.01, 0.17]} s={[0.04, 0.03, 0.34]} m={metal} />
        </group>
      ))}

      {/* fita de LED sob a prateleira */}
      <mesh position={[0, -0.042, 0.36]} material={luz(P.salvia)} userData={{ semSombra: true }}>
        <boxGeometry args={[2.1, 0.012, 0.03]} />
      </mesh>

      {/* livros em pé e um deitado */}
      {livros.map(([larg, alt, cor], i) => {
        const x = cursor + larg / 2;
        cursor += larg + 0.008;
        return (
          <Bloco
            key={i}
            p={[x, 0.035 + alt / 2, 0.2]}
            r={i === livros.length - 1 ? [0, 0, -0.16] : undefined}
            s={[larg, alt, 0.28]}
            raio={0.012}
            m={mat(cor, "fosco")}
          />
        );
      })}

      {/* roteador com antenas */}
      <group position={[0.1, 0.035, 0.2]}>
        <Bloco p={[0, 0.05, 0]} s={[0.56, 0.09, 0.3]} raio={0.03} m={mat(P.branco, "plastico")} />
        {[-0.2, 0.2].map((x) => (
          <Cilindro key={x} p={[x, 0.26, -0.12]} r={[0, 0, x > 0 ? -0.18 : 0.18]} raio={0.014} altura={0.36} lados={8} m={mat(P.grafite, "plastico")} />
        ))}
        {[-0.18, -0.12, -0.06, 0].map((x, i) => (
          <Caixa key={x} p={[x, 0.05, 0.152]} s={[0.025, 0.014, 0.006]} m={luz(i === 3 ? P.ocre : P.salvia)} />
        ))}
      </group>

      <Planta p={[0.82, 0.035, 0.2]} escala={0.62} folhas={6} corVaso={P.terracota} />
    </group>
  );
}
