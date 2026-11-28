"use client";

import { useLayoutEffect, useRef } from "react";
import * as THREE from "three";
import { Bloco, Caixa, Cilindro, P, luz, mat, type V3 } from "@/components/hero/cena/base";

/** Painel ripado de madeira sobre feltro escuro, atrás da estação. */
export function Ripado({ p, largura, altura }: { p: V3; largura: number; altura: number }) {
  const ref = useRef<THREE.InstancedMesh>(null);
  const passo = 0.13;
  const total = Math.floor(largura / passo);

  useLayoutEffect(() => {
    const malha = ref.current;
    if (!malha) return;
    const m = new THREE.Matrix4();
    for (let i = 0; i < total; i++) {
      m.setPosition((i - (total - 1) / 2) * passo, 0, 0);
      malha.setMatrixAt(i, m);
    }
    malha.instanceMatrix.needsUpdate = true;
  }, [total]);

  return (
    <group position={p}>
      <Caixa p={[0, 0, 0.008]} s={[largura, altura, 0.016]} m={mat("#1a1f1b", "tecido")} />
      <instancedMesh
        ref={ref}
        args={[undefined, undefined, total]}
        position={[0, 0, 0.035]}
        material={mat("#a67d4e", "madeira")}
      >
        <boxGeometry args={[0.07, altura, 0.04]} />
      </instancedMesh>
    </group>
  );
}

/** Aparador baixo na parede lateral, sob o painel de rede. */
export function Aparador({ p, r }: { p: V3; r?: V3 }) {
  const madeira = mat(P.madeiraEscura, "madeira");
  const metal = mat(P.grafite, "metal");
  const laca = mat("#f1f3ee", "plastico");
  const topo = 0.82;

  return (
    <group position={p} rotation={r}>
      {/* pés */}
      {[-0.98, 0.98].map((x) =>
        [-0.18, 0.18].map((z) => (
          <Cilindro key={`${x}${z}`} p={[x, 0.1, z]} raio={0.022} raioBase={0.014} altura={0.2} lados={10} m={metal} />
        ))
      )}
      {/* corpo e tampo */}
      <Bloco p={[0, 0.5, 0]} s={[2.2, 0.6, 0.52]} raio={0.03} m={madeira} />
      <Bloco p={[0, topo - 0.015, 0]} s={[2.26, 0.03, 0.56]} raio={0.012} m={mat(P.madeira, "madeira")} />
      {/* portas */}
      {[-0.72, 0, 0.72].map((x) => (
        <group key={x} position={[x, 0.5, 0.262]}>
          <Bloco s={[0.69, 0.52, 0.022]} raio={0.01} m={laca} />
          <Cilindro p={[0.27, 0.12, 0.022]} r={[Math.PI / 2, 0, 0]} raio={0.022} altura={0.02} lados={14} m={mat(P.cinza, "metal")} />
        </group>
      ))}

      <group position={[0, topo, 0]}>
        {/* switch de bancada */}
        <group position={[-0.62, 0, 0.02]}>
          <Bloco p={[0, 0.045, 0]} s={[0.62, 0.09, 0.34]} raio={0.02} m={mat(P.grafiteClaro, "metal")} />
          {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
            <Caixa key={i} p={[-0.23 + i * 0.058, 0.04, 0.172]} s={[0.042, 0.038, 0.006]} m={mat(P.preto, "fosco")} />
          ))}
          {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
            <Caixa
              key={`l${i}`}
              p={[-0.23 + i * 0.058, 0.074, 0.172]}
              s={[0.016, 0.01, 0.006]}
              m={luz(i % 3 === 1 ? P.ocre : P.salvia)}
            />
          ))}
        </group>

        {/* livros deitados */}
        <Bloco p={[0.22, 0.03, 0]} r={[0, 0.12, 0]} s={[0.42, 0.06, 0.3]} raio={0.012} m={mat(P.verdeEscuro, "fosco")} />
        <Bloco p={[0.22, 0.085, 0.01]} r={[0, -0.08, 0]} s={[0.38, 0.05, 0.27]} raio={0.012} m={mat(P.branco, "fosco")} />
        <Bloco p={[0.2, 0.13, 0]} r={[0, 0.2, 0]} s={[0.32, 0.04, 0.24]} raio={0.012} m={mat(P.ocre, "fosco")} />

        {/* suporte com fone de ouvido */}
        <group position={[0.82, 0, 0]}>
          <Cilindro p={[0, 0.012, 0]} raio={0.11} altura={0.024} lados={24} m={mat(P.madeira, "madeira")} />
          <Cilindro p={[0, 0.2, 0]} raio={0.014} altura={0.38} lados={10} m={metal} />
          <mesh position={[0, 0.36, 0]} rotation={[0, Math.PI / 2, 0]} material={mat(P.grafite, "plastico")}>
            <torusGeometry args={[0.11, 0.016, 8, 20, Math.PI]} />
          </mesh>
          {[-0.11, 0.11].map((z) => (
            <Cilindro
              key={z}
              p={[0, 0.33, z]}
              r={[Math.PI / 2, 0, 0]}
              raio={0.062}
              altura={0.05}
              lados={18}
              m={mat(z < 0 ? P.verdeEscuro : P.verdeEscuro, "plastico")}
            />
          ))}
        </group>
      </group>
    </group>
  );
}
