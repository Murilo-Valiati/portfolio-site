"use client";

import { Bloco, Cilindro, mat, type Tema } from "@/components/hero/cena/base";

// Medidas do diorama (o chão fica em y = 0).
export const SALA = {
  /** face interna da parede do fundo */
  fundoZ: -2.57,
  /** face interna da parede lateral */
  lateralX: -3.57,
  altura: 4.1,
};

/** Piso e as duas paredes em canto: dão profundidade e apoiam os elementos. */
export function Sala({ tema }: { tema: Tema }) {
  const parede = mat(tema.parede, "fosco");
  const lateral = mat(tema.paredeLateral, "fosco");
  const rodape = mat(tema.rodape, "plastico");

  return (
    <group>
      {/* laje do piso */}
      <Bloco p={[0, -0.14, 0.1]} s={[7.5, 0.28, 5.7]} raio={0.06} m={mat(tema.piso, "assoalho")} />

      {/* parede do fundo e lateral */}
      <Bloco p={[0, 1.91, -2.66]} s={[7.5, 4.38, 0.18]} raio={0.05} m={parede} />
      <Bloco p={[-3.66, 1.91, 0.1]} s={[0.18, 4.38, 5.7]} raio={0.05} m={lateral} />

      {/* rodapés */}
      <Bloco p={[0.09, 0.08, -2.55]} s={[7.14, 0.16, 0.05]} raio={0.02} m={rodape} />
      <Bloco p={[-3.55, 0.08, 0.2]} s={[0.05, 0.16, 5.4]} raio={0.02} m={rodape} />

      {/* tapete redondo sob a cadeira */}
      <Cilindro p={[1.0, 0.012, 0.75]} raio={1.75} altura={0.024} lados={48} m={mat(tema.tapete, "tecido")} />
      <Cilindro p={[1.0, 0.016, 0.75]} raio={1.42} altura={0.026} lados={48} m={mat(tema.tapeteCentro, "tecido")} />
    </group>
  );
}
