"use client";

import { useMemo } from "react";
import { Bloco, Cabo, Caixa, Leds, P, mat, type Led, type V3 } from "@/components/hero/cena/base";

const FRENTE = 0.56; // z da face dos equipamentos
const PASSO = 0.31;
const BASE_Y = 0.36;

type Unidade = "servidor" | "switch" | "storage";

// De baixo para cima.
const UNIDADES: Unidade[] = ["storage", "servidor", "servidor", "servidor", "switch", "switch", "servidor"];

/** Rack de servidores: gabinete, unidades com baias e portas, LEDs e patch cords. */
export function Rack({ p }: { p: V3 }) {
  const corpo = mat(P.grafite, "metal");
  const placa = mat(P.grafiteClaro, "metal");
  const escuro = mat(P.preto, "fosco");
  const aco = mat(P.cinza, "metal");

  const leds = useMemo<Led[]>(() => {
    const lista: Led[] = [];
    UNIDADES.forEach((tipo, i) => {
      const y = BASE_Y + i * PASSO;
      if (tipo === "switch") {
        for (let c = 0; c < 12; c++) {
          const apagado = (c * 5 + i) % 4 === 0;
          lista.push({
            p: [-0.33 + c * 0.052, y + 0.095, FRENTE + 0.024],
            cor: apagado ? "#2d3a30" : c % 5 === 2 ? P.ocre : P.salvia,
            // portas com link piscam com o tráfego
            pisca: apagado ? undefined : 2.5 + ((c * 7 + i) % 5),
          });
        }
      } else {
        // energia fixa; atividade de disco piscando
        lista.push({ p: [0.36, y + 0.06, FRENTE + 0.024], cor: P.salvia });
        lista.push({ p: [0.36, y - 0.01, FRENTE + 0.024], cor: i % 3 === 1 ? P.ocre : P.salvia, pisca: 1.5 + i * 0.6 });
        lista.push({ p: [0.41, y + 0.06, FRENTE + 0.024], cor: i % 2 ? "#2d3a30" : P.salvia });
      }
    });
    return lista;
  }, []);

  const ySwitchA = BASE_Y + 4 * PASSO;
  const ySwitchB = BASE_Y + 5 * PASSO;

  const cabos = useMemo(() => {
    const z = FRENTE + 0.03;
    const cores = [P.salvia, P.branco, P.ocre, P.aco, P.salvia];
    return cores.map((cor, i) => {
      const xa = -0.3 + i * 0.104;
      const xb = -0.2 + ((i * 3) % 5) * 0.104;
      const pontos: V3[] = [
        [xa, ySwitchB - 0.03, z],
        [xa + 0.01, ySwitchB - 0.12, z + 0.1],
        [(xa + xb) / 2, (ySwitchA + ySwitchB) / 2 - 0.02, z + 0.13],
        [xb - 0.01, ySwitchA + 0.08, z + 0.1],
        [xb, ySwitchA - 0.03, z],
      ];
      return { cor, pontos };
    });
  }, [ySwitchA, ySwitchB]);

  return (
    <group position={p}>
      {/* pés niveladores */}
      {[-0.46, 0.46].map((x) =>
        [-0.42, 0.42].map((z) => (
          <Caixa key={`${x}${z}`} p={[x, 0.03, z]} s={[0.12, 0.06, 0.12]} m={escuro} />
        ))
      )}

      {/* gabinete */}
      <Bloco p={[0, 1.33, 0]} s={[1.15, 2.54, 1.1]} raio={0.045} m={corpo} />
      {/* vão frontal */}
      <Caixa p={[0, 1.33, 0.545]} s={[1.0, 2.34, 0.02]} m={escuro} />
      {/* trilhos verticais com furação */}
      {[-0.485, 0.485].map((x) => (
        <Caixa key={x} p={[x, 1.33, FRENTE]} s={[0.035, 2.3, 0.02]} m={aco} />
      ))}

      {/* tampa superior com grelha de ventilação */}
      {[-0.3, -0.15, 0, 0.15, 0.3].map((z) => (
        <Caixa key={z} p={[0, 2.602, z]} s={[0.8, 0.012, 0.06]} m={escuro} />
      ))}

      {/* lateral: aletas e filete */}
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <Caixa key={i} p={[0.577, 0.5 + i * 0.09, 0.1]} s={[0.012, 0.035, 0.55]} m={escuro} />
      ))}
      <Caixa p={[0.577, 2.3, 0]} s={[0.012, 0.03, 0.9]} m={mat(P.verdeEscuro, "plastico")} />

      {UNIDADES.map((tipo, i) => {
        const y = BASE_Y + i * PASSO;
        return (
          <group key={i} position={[0, y, FRENTE]}>
            <Bloco s={[0.93, 0.27, 0.04]} raio={0.012} m={i % 2 ? placa : corpo} />
            {/* puxadores */}
            {[-0.435, 0.435].map((x) => (
              <Caixa key={x} p={[x, 0, 0.03]} s={[0.02, 0.16, 0.03]} m={aco} />
            ))}

            {tipo === "servidor" && (
              <>
                {[0, 1, 2, 3].map((b) => (
                  <group key={b} position={[-0.31 + b * 0.15, 0, 0.021]}>
                    <Caixa s={[0.13, 0.19, 0.01]} m={escuro} />
                    <Caixa p={[0, -0.065, 0.008]} s={[0.09, 0.02, 0.008]} m={aco} />
                  </group>
                ))}
                <Caixa p={[0.3, -0.07, 0.022]} s={[0.07, 0.035, 0.01]} m={escuro} />
              </>
            )}

            {tipo === "storage" && (
              <>
                {[0, 1, 2, 3, 4, 5].map((b) => (
                  <Caixa key={b} p={[-0.34 + b * 0.105, 0, 0.021]} s={[0.085, 0.2, 0.01]} m={escuro} />
                ))}
              </>
            )}

            {tipo === "switch" && (
              <>
                {Array.from({ length: 12 }, (_, c) => (
                  <Caixa key={c} p={[-0.33 + c * 0.052, -0.03, 0.021]} s={[0.04, 0.045, 0.012]} m={escuro} />
                ))}
                <Caixa p={[0.36, 0, 0.021]} s={[0.1, 0.12, 0.01]} m={mat(P.verdeProfundo, "plastico")} />
              </>
            )}
          </group>
        );
      })}

      {/* abas laterais, moldura e porta de vidro */}
      {[-0.56, 0.56].map((x) => (
        <Caixa key={x} p={[x, 1.33, 0.66]} s={[0.03, 2.5, 0.24]} m={corpo} />
      ))}
      <Caixa p={[0, 2.565, 0.66]} s={[1.15, 0.03, 0.24]} m={corpo} />
      <Caixa p={[0, 0.095, 0.66]} s={[1.15, 0.03, 0.24]} m={corpo} />
      {[-0.535, 0.535].map((x) => (
        <Caixa key={`m${x}`} p={[x, 1.33, 0.785]} s={[0.05, 2.46, 0.02]} m={placa} />
      ))}
      <Caixa p={[0, 2.535, 0.785]} s={[1.02, 0.05, 0.02]} m={placa} />
      <Caixa p={[0, 0.125, 0.785]} s={[1.02, 0.05, 0.02]} m={placa} />
      <mesh position={[0, 1.33, 0.785]} material={mat("#cfe8d6", "vidro")} userData={{ semSombra: true }}>
        <planeGeometry args={[1.02, 2.36]} />
      </mesh>
      <Caixa p={[0.47, 1.33, 0.8]} s={[0.025, 0.22, 0.02]} m={aco} />

      {cabos.map((c, i) => (
        <Cabo key={i} pontos={c.pontos} cor={c.cor} />
      ))}

      <Leds itens={leds} tamanho={0.026} />
    </group>
  );
}
