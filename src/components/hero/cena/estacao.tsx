"use client";

import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import {
  Bloco,
  Caixa,
  Cilindro,
  P,
  Planta,
  luz,
  mat,
  type HeroCores,
  type V3,
} from "@/components/hero/cena/base";
import { texturaEditor, texturaTerminal } from "@/components/hero/cena/telas";

/** Altura da superfície do tampo. */
const TAMPO = 1.495;

function Monitor({
  p,
  sigla,
  cores,
  parado,
}: {
  p: V3;
  sigla: string;
  cores: HeroCores;
  parado: boolean;
}) {
  const [sobre, setSobre] = useState(false);
  const editor = useMemo(() => texturaEditor(sigla), [sigla]);
  const invalidate = useThree((s) => s.invalidate);

  useEffect(() => () => editor.dispose(), [editor]);
  useEffect(() => {
    document.body.style.cursor = sobre ? "pointer" : "";
    invalidate();
    return () => {
      document.body.style.cursor = "";
    };
  }, [sobre, invalidate]);

  const irParaProjetos = () => {
    document
      .getElementById("projetos")
      ?.scrollIntoView({ behavior: parado ? "auto" : "smooth", block: "start" });
  };

  const carcaca = mat(P.grafite, "plastico");
  const metal = mat(P.cinza, "metal");

  return (
    <group position={p}>
      {/* base, haste e articulação */}
      <Bloco p={[0, 0.02, 0.02]} s={[0.78, 0.04, 0.4]} raio={0.018} m={metal} />
      <Bloco p={[0, 0.36, -0.1]} s={[0.11, 0.7, 0.05]} raio={0.02} m={metal} />
      <Bloco p={[0, 0.74, -0.06]} s={[0.22, 0.18, 0.08]} raio={0.02} m={carcaca} />

      <group
        position={[0, 0.9, 0]}
        userData={{ manter: true }}
        onPointerOver={(e) => {
          e.stopPropagation();
          setSobre(true);
        }}
        onPointerOut={() => setSobre(false)}
        onClick={(e) => {
          e.stopPropagation();
          irParaProjetos();
        }}
      >
        <Bloco s={[2.3, 1.06, 0.07]} raio={0.03} m={sobre ? mat(cores.destaque, "plastico") : carcaca} />
        <mesh position={[0, 0.015, 0.036]} userData={{ semSombra: true }}>
          <planeGeometry args={[2.22, 0.962]} />
          <meshBasicMaterial map={editor} toneMapped={false} />
        </mesh>
        {/* luz de energia */}
        <Caixa p={[1.02, -0.5, 0.036]} s={[0.05, 0.012, 0.004]} m={luz(P.salvia)} />
      </group>
    </group>
  );
}

const COLUNAS = 14;
const LINHAS = 4;

function Teclado({ p, cores }: { p: V3; cores: HeroCores }) {
  const ref = useRef<THREE.InstancedMesh>(null);

  useLayoutEffect(() => {
    const malha = ref.current;
    if (!malha) return;
    const m = new THREE.Matrix4();
    const cor = new THREE.Color();
    let i = 0;
    for (let l = 0; l < LINHAS; l++) {
      for (let c = 0; c < COLUNAS; c++) {
        m.setPosition((c - (COLUNAS - 1) / 2) * 0.07, 0, (l - (LINHAS - 1) / 2) * 0.07);
        malha.setMatrixAt(i, m);
        const realce = (l === 0 && c === 0) || (l === 2 && c === COLUNAS - 1);
        const modificadora = c === 0 || c === COLUNAS - 1 || (l === 3 && (c < 3 || c > 9));
        cor.set(realce ? cores.destaque : modificadora ? "#aab1ab" : P.branco);
        malha.setColorAt(i, cor);
        i++;
      }
    }
    malha.instanceMatrix.needsUpdate = true;
    if (malha.instanceColor) malha.instanceColor.needsUpdate = true;
  }, [cores.destaque]);

  return (
    <group position={p} rotation={[0, -0.03, 0]}>
      <Bloco p={[0, 0.02, 0]} s={[1.06, 0.04, 0.36]} raio={0.018} m={mat(P.grafiteClaro, "metal")} />
      <instancedMesh ref={ref} args={[undefined, undefined, COLUNAS * LINHAS]} position={[0, 0.052, 0]}>
        <boxGeometry args={[0.058, 0.026, 0.058]} />
        <meshStandardMaterial roughness={0.6} />
      </instancedMesh>
    </group>
  );
}

function Notebook({ p, r }: { p: V3; r: V3 }) {
  const terminal = useMemo(() => texturaTerminal(), []);
  useEffect(() => () => terminal.dispose(), [terminal]);
  const aluminio = mat("#b9bfba", "metal");

  return (
    <group position={p} rotation={r}>
      <Bloco p={[0, 0.02, 0]} s={[0.86, 0.04, 0.58]} raio={0.018} m={aluminio} />
      <Caixa p={[0, 0.042, -0.06]} s={[0.74, 0.004, 0.3]} m={mat(P.grafite, "fosco")} />
      <Caixa p={[0, 0.042, 0.19]} s={[0.26, 0.004, 0.14]} m={mat("#a4aaa5", "metal")} />
      {/* tampa aberta, inclinada para trás */}
      <group position={[0, 0.04, -0.28]} rotation={[-0.24, 0, 0]}>
        <Bloco p={[0, 0.28, 0]} s={[0.86, 0.56, 0.03]} raio={0.014} m={aluminio} />
        <mesh position={[0, 0.285, 0.016]} userData={{ semSombra: true }}>
          <planeGeometry args={[0.8, 0.5]} />
          <meshBasicMaterial map={terminal} toneMapped={false} />
        </mesh>
      </group>
    </group>
  );
}

function Caneca({ p }: { p: V3 }) {
  const louca = mat(P.branco, "plastico");
  return (
    <group position={p}>
      <Cilindro p={[0, 0.008, 0]} raio={0.15} altura={0.016} lados={24} m={mat(P.madeiraEscura, "madeira")} />
      <Cilindro p={[0, 0.125, 0]} raio={0.1} raioBase={0.09} altura={0.22} lados={24} m={louca} />
      <Cilindro p={[0, 0.236, 0]} raio={0.086} altura={0.004} lados={24} m={mat("#4a2f1d", "plastico")} />
      <mesh position={[-0.11, 0.125, 0]} material={louca}>
        <torusGeometry args={[0.055, 0.016, 8, 16]} />
      </mesh>
    </group>
  );
}

function Luminaria({ p }: { p: V3 }) {
  const metal = mat(P.verdeProfundo, "metal");
  return (
    <group position={p}>
      <Cilindro p={[0, 0.015, 0]} raio={0.17} altura={0.03} lados={28} m={metal} />
      <Cilindro p={[0, 0.34, 0]} raio={0.016} altura={0.66} lados={10} m={mat(P.cinza, "metal")} />
      <group position={[0, 0.67, 0]} rotation={[0, 0, 0.95]}>
        <Cilindro p={[0, 0.24, 0]} raio={0.014} altura={0.5} lados={10} m={mat(P.cinza, "metal")} />
        <group position={[0, 0.5, 0]} rotation={[0, 0, 0.75]}>
          {/* cúpula e lâmpada */}
          <Cilindro p={[0, -0.02, 0]} raio={0.05} raioBase={0.15} altura={0.2} lados={24} m={metal} />
          <mesh position={[0, -0.11, 0]} material={luz("#ffe2b0")} userData={{ semSombra: true }}>
            <sphereGeometry args={[0.06, 14, 10]} />
          </mesh>
        </group>
      </group>
    </group>
  );
}

/** Estação de trabalho: mesa, gaveteiro e tudo que fica sobre o tampo. */
export function Estacao({
  p,
  sigla,
  cores,
  parado,
}: {
  p: V3;
  sigla: string;
  cores: HeroCores;
  parado: boolean;
}) {
  const madeira = mat(P.madeira, "madeira");
  const madeiraEscura = mat(P.madeiraEscura, "madeira");
  const metal = mat(P.grafite, "metal");
  const laca = mat(P.branco, "plastico");

  return (
    <group position={p}>
      {/* tampo com borda arredondada e travessa de metal */}
      <Bloco p={[0, 1.45, 0]} s={[4.4, 0.09, 1.7]} raio={0.035} m={madeira} />
      <Bloco p={[0, 1.385, 0]} s={[4.24, 0.05, 1.54]} raio={0.02} m={madeiraEscura} />
      <Bloco p={[0, 1.33, -0.6]} s={[3.9, 0.07, 0.06]} raio={0.015} m={metal} />

      {/* cavaletes de metal */}
      {[-2.02, 2.02].map((x) => (
        <group key={x} position={[x, 0, 0]}>
          <Bloco p={[0, 0.7, 0.66]} s={[0.085, 1.33, 0.085]} raio={0.02} m={metal} />
          <Bloco p={[0, 0.7, -0.66]} s={[0.085, 1.33, 0.085]} raio={0.02} m={metal} />
          <Bloco p={[0, 0.04, 0]} s={[0.085, 0.08, 1.56]} raio={0.02} m={metal} />
          <Bloco p={[0, 1.32, 0]} s={[0.085, 0.07, 1.4]} raio={0.02} m={metal} />
        </group>
      ))}

      {/* gaveteiro */}
      <group position={[1.42, 0, 0.02]}>
        <Bloco p={[0, 0.68, 0]} s={[0.9, 1.1, 1.3]} raio={0.035} m={laca} />
        {[-0.38, 0.38].map((x) => (
          <Caixa key={x} p={[x, 0.065, 0]} s={[0.08, 0.13, 1.16]} m={metal} />
        ))}
        {[0.3, 0.66, 1.02].map((y) => (
          <group key={y} position={[0, y, 0.655]}>
            <Bloco s={[0.8, 0.31, 0.03]} raio={0.014} m={mat("#f3f5f0", "plastico")} />
            <Bloco p={[0, 0.07, 0.03]} s={[0.3, 0.028, 0.03]} raio={0.012} m={mat(P.cinza, "metal")} />
          </group>
        ))}
      </group>

      {/* cabos descendo por trás da mesa */}
      <Caixa p={[-0.2, 1.33, -0.78]} s={[1.2, 0.1, 0.1]} m={mat(P.preto, "fosco")} />

      <group position={[0, TAMPO, 0]}>
        {/* manta de mesa */}
        <Bloco p={[0.45, 0.008, 0.36]} s={[2.5, 0.016, 0.8]} raio={0.007} m={mat(P.verdeProfundo, "tecido")} />

        <Monitor p={[0.45, 0, -0.38]} sigla={sigla} cores={cores} parado={parado} />
        <Teclado p={[0.3, 0.016, 0.38]} cores={cores} />
        <mesh position={[1.22, 0.05, 0.4]} scale={[1, 0.5, 1.5]} material={mat(P.branco, "plastico")}>
          <sphereGeometry args={[0.075, 18, 12]} />
        </mesh>

        <Notebook p={[-1.4, 0, 0.02]} r={[0, 0.38, 0]} />
        <Caneca p={[-0.62, 0, 0.5]} />
        <Luminaria p={[1.95, 0, -0.5]} />
        <Planta p={[-2.0, 0, -0.52]} escala={0.5} folhas={6} corVaso={P.branco} />

        {/* bloco de notas e caneta */}
        <Bloco p={[1.82, 0.012, 0.42]} r={[0, -0.2, 0]} s={[0.34, 0.024, 0.46]} raio={0.008} m={mat("#f3f1e6", "fosco")} />
        <Cilindro p={[1.9, 0.034, 0.42]} r={[Math.PI / 2, 0, 0.5]} raio={0.011} altura={0.3} lados={8} m={mat(P.verdeEscuro, "plastico")} />
      </group>
    </group>
  );
}
