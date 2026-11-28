"use client";

import { useEffect, useRef, useState } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import {
  Bloco,
  Cilindro,
  Mesclar,
  P,
  mat,
  sombra,
  type V3,
} from "@/components/hero/cena/base";

// Área em que a cadeira pode ser arrastada (coordenadas do chão da sala): fica
// à frente da mesa, sem atravessar o tampo nem sair do piso.
const LIMITES = { xMin: -1.7, xMax: 2.8, zMin: 0.05, zMax: 2.1 };

/** Cadeira de escritório: gira devagar e pode ser arrastada com mouse ou caneta. */
export function Cadeira({ p, parado }: { p: V3; parado: boolean }) {
  const corpo = useRef<THREE.Group>(null);
  const giro = useRef<THREE.Group>(null);
  const arrasto = useRef<{ dx: number; dz: number } | null>(null);
  const [sobre, setSobre] = useState(false);
  const [arrastando, setArrastando] = useState(false);
  const invalidate = useThree((s) => s.invalidate);

  useFrame((_, delta) => {
    if (arrasto.current) sombra.emTodoQuadro = Math.max(sombra.emTodoQuadro, 2);
    // Uma volta a cada ~16 s. Pausa enquanto é arrastada.
    if (!parado && !arrasto.current && giro.current) {
      giro.current.rotation.y += delta * 0.39;
    }
  });

  useEffect(() => {
    if (!sobre && !arrastando) return;
    document.body.style.cursor = arrastando ? "grabbing" : "grab";
    return () => {
      document.body.style.cursor = "";
    };
  }, [sobre, arrastando]);

  /** Ponto do chão (no espaço do pai da cadeira) sob o ponteiro. */
  const pontoNoChao = (raio: THREE.Ray): THREE.Vector3 | null => {
    const pai = corpo.current?.parent;
    if (!pai) return null;
    const origem = pai.localToWorld(new THREE.Vector3(0, 0, 0));
    const plano = new THREE.Plane(new THREE.Vector3(0, 1, 0), -origem.y);
    const toque = raio.intersectPlane(plano, new THREE.Vector3());
    return toque ? pai.worldToLocal(toque) : null;
  };

  const plastico = mat(P.grafite, "plastico");
  const metal = mat(P.cinza, "metal");
  const tecido = mat("#33503a", "tecido");
  const tecidoClaro = mat("#3d6046", "tecido");

  return (
    <group
      ref={corpo}
      position={p}
      onPointerOver={(e) => {
        e.stopPropagation();
        // No toque o gesto é do scroll da página: arrastar fica para mouse e caneta.
        if (e.pointerType !== "touch") setSobre(true);
      }}
      onPointerOut={() => setSobre(false)}
      onPointerDown={(e) => {
        if (e.pointerType === "touch" || !corpo.current) return;
        const ponto = pontoNoChao(e.ray);
        if (!ponto) return;
        e.stopPropagation();
        arrasto.current = {
          dx: corpo.current.position.x - ponto.x,
          dz: corpo.current.position.z - ponto.z,
        };
        setArrastando(true);
        // A captura mantém o arrasto mesmo se o ponteiro sair de cima da cadeira.
        try {
          (e.target as Element).setPointerCapture(e.pointerId);
        } catch {
          // Sem captura o arrasto ainda funciona enquanto o ponteiro estiver sobre ela.
        }
      }}
      onPointerMove={(e) => {
        const a = arrasto.current;
        if (!a || !corpo.current) return;
        const ponto = pontoNoChao(e.ray);
        if (!ponto) return;
        e.stopPropagation();
        corpo.current.position.x = THREE.MathUtils.clamp(
          ponto.x + a.dx,
          LIMITES.xMin,
          LIMITES.xMax,
        );
        corpo.current.position.z = THREE.MathUtils.clamp(
          ponto.z + a.dz,
          LIMITES.zMin,
          LIMITES.zMax,
        );
        invalidate();
      }}
      onPointerUp={(e) => {
        if (!arrasto.current) return;
        arrasto.current = null;
        setArrastando(false);
        try {
          (e.target as Element).releasePointerCapture(e.pointerId);
        } catch {
          // já liberada
        }
      }}
      onPointerCancel={() => {
        arrasto.current = null;
        setArrastando(false);
      }}
    >
      {/* base de cinco pontas com rodízios (não gira) */}
      <Mesclar>
        {[0, 1, 2, 3, 4].map((i) => (
          <group key={i} rotation={[0, (i * Math.PI * 2) / 5, 0]}>
            <Bloco
              p={[0.3, 0.15, 0]}
              r={[0, 0, -0.1]}
              s={[0.6, 0.055, 0.085]}
              raio={0.025}
              m={metal}
            />
            <mesh
              position={[0.58, 0.06, 0]}
              material={mat(P.preto, "plastico")}
            >
              <sphereGeometry args={[0.06, 12, 10]} />
            </mesh>
          </group>
        ))}
        <Cilindro
          p={[0, 0.2, 0]}
          raio={0.09}
          altura={0.1}
          lados={16}
          m={metal}
        />
        <Cilindro
          p={[0, 0.5, 0]}
          raio={0.04}
          raioBase={0.055}
          altura={0.6}
          lados={14}
          m={plastico}
        />
      </Mesclar>

      <group ref={giro} rotation={[0, Math.PI + 0.5, 0]}>
        <Mesclar>
          {/* mecanismo sob o assento */}
          <Bloco
            p={[0, 0.8, 0]}
            s={[0.42, 0.08, 0.5]}
            raio={0.03}
            m={plastico}
          />
          {/* assento estofado */}
          <Bloco
            p={[0, 0.9, 0.02]}
            s={[0.96, 0.15, 0.92]}
            raio={0.07}
            m={tecido}
          />
          <Bloco
            p={[0, 0.955, 0.04]}
            s={[0.8, 0.07, 0.76]}
            raio={0.034}
            m={tecidoClaro}
          />

          {/* haste e encosto, levemente reclinados */}
          <group position={[0, 0.84, -0.48]} rotation={[-0.13, 0, 0]}>
            <Bloco
              p={[0, 0.32, -0.04]}
              s={[0.12, 0.7, 0.05]}
              raio={0.022}
              m={plastico}
            />
            <Bloco
              p={[0, 0.82, 0.02]}
              s={[0.88, 1.0, 0.12]}
              raio={0.058}
              m={tecido}
            />
            <Bloco
              p={[0, 0.72, 0.065]}
              s={[0.7, 0.5, 0.06]}
              raio={0.028}
              m={tecidoClaro}
            />
            <Bloco
              p={[0, 1.46, 0.02]}
              s={[0.46, 0.2, 0.1]}
              raio={0.048}
              m={tecido}
            />
            <Bloco
              p={[0, 1.34, -0.03]}
              s={[0.08, 0.16, 0.04]}
              raio={0.018}
              m={plastico}
            />
          </group>

          {/* braços */}
          {[-0.55, 0.55].map((x) => (
            <group key={x} position={[x, 0.9, 0.02]}>
              <Bloco
                p={[0, 0.17, -0.04]}
                s={[0.06, 0.36, 0.07]}
                raio={0.02}
                m={metal}
              />
              <Bloco
                p={[0, 0.37, 0.02]}
                s={[0.13, 0.055, 0.5]}
                raio={0.026}
                m={plastico}
              />
            </group>
          ))}
        </Mesclar>
      </group>
    </group>
  );
}
