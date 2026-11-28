"use client";

import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import {
  Entrada,
  Mesclar,
  P,
  Parado,
  Planta,
  sombra,
  temaDaCena,
  type HeroCores,
} from "@/components/hero/cena/base";
import { Cadeira } from "@/components/hero/cena/cadeira";
import { Estacao } from "@/components/hero/cena/estacao";
import { Aparador, Ripado } from "@/components/hero/cena/movel";
import {
  PainelRede,
  Prateleira,
  QuadroWeb,
} from "@/components/hero/cena/parede";
import { Rack } from "@/components/hero/cena/rack";
import { SALA, Sala } from "@/components/hero/cena/sala";

export type { HeroCores };

function Cena({
  sigla,
  cores,
  parado,
  leve,
}: {
  sigla: string;
  cores: HeroCores;
  parado: boolean;
  leve: boolean;
}) {
  const raiz = useRef<THREE.Group>(null);
  const { viewport, invalidate, gl, get } = useThree();
  const olhar = useRef({ angulo: 0, altura: 0 });
  const ponteiro = useRef({ x: 0, y: 0, rolagem: 0 });
  const tema = useMemo(() => temaDaCena(cores), [cores]);

  // Montagem em etapas: uma peça por vez, com um quadro entre elas. Criar a
  // sala inteira de uma vez (geometrias, texturas, shaders) travava a página
  // por quase um segundo num celular médio; em partes, cada tarefa é curta.
  const [etapa, setEtapa] = useState(1);
  useEffect(() => {
    invalidate();
    if (etapa >= ETAPAS) return;
    let espera: number | undefined;
    const quadro = requestAnimationFrame(() => {
      espera = window.setTimeout(() => setEtapa((e) => e + 1), 0);
    });
    return () => {
      cancelAnimationFrame(quadro);
      if (espera !== undefined) window.clearTimeout(espera);
    };
  }, [etapa, invalidate]);

  // Todas as peças projetam e recebem sombra, menos as telas e os LEDs.
  useLayoutEffect(() => {
    raiz.current?.traverse((o) => {
      const malha = o as THREE.Mesh;
      if (!malha.isMesh || malha.userData.semSombra) return;
      malha.castShadow = true;
      malha.receiveShadow = true;
    });
    invalidate();
  }, [cores, etapa, invalidate]);

  // Ambiente de estúdio gerado em código: dá reflexo ao metal, ao vidro e à laca.
  useEffect(() => {
    const gerador = new THREE.PMREMGenerator(gl);
    const ambiente = gerador.fromScene(new RoomEnvironment(), 0.04).texture;
    const { scene } = get();
    scene.environment = ambiente;
    invalidate();
    return () => {
      scene.environment = null;
      ambiente.dispose();
      gerador.dispose();
    };
  }, [gl, get, invalidate]);

  useEffect(() => {
    get().scene.environmentIntensity = tema.escuro ? 0.32 : 0.5;
    invalidate();
  }, [get, tema.escuro, invalidate]);

  useEffect(() => {
    if (parado) return;
    const mover = (e: PointerEvent) => {
      ponteiro.current.x = (e.clientX / window.innerWidth) * 2 - 1;
      ponteiro.current.y = (e.clientY / window.innerHeight) * 2 - 1;
    };
    const rolar = () => {
      ponteiro.current.rolagem = Math.min(1, window.scrollY / 600);
    };
    window.addEventListener("pointermove", mover, { passive: true });
    window.addEventListener("scroll", rolar, { passive: true });
    return () => {
      window.removeEventListener("pointermove", mover);
      window.removeEventListener("scroll", rolar);
    };
  }, [parado]);

  // Sombra sob demanda: recalculada ~12 vezes por segundo (6 no modo leve), ou
  // em todo quadro enquanto algo se move rápido. A primeira sai no 1º quadro.
  const relogioSombra = useRef(Infinity);
  useEffect(() => {
    const { shadowMap } = get().gl;
    shadowMap.autoUpdate = false;
    shadowMap.needsUpdate = true;
    invalidate();
  }, [get, cores, invalidate]);

  useFrame(({ gl: renderizador }, delta) => {
    relogioSombra.current += delta;
    const intervalo = leve ? 1 / 6 : 1 / 12;
    if (sombra.emTodoQuadro > 0 || relogioSombra.current >= intervalo) {
      renderizador.shadowMap.needsUpdate = true;
      relogioSombra.current = 0;
      sombra.emTodoQuadro = Math.max(0, sombra.emTodoQuadro - 1);
    }
  });

  // A câmera orbita um pouco em volta da sala seguindo o cursor (o objeto fica
  // parado, o ponto de vista é que muda), e a sala sobe de leve com a rolagem.
  useFrame(({ camera }, delta) => {
    const g = raiz.current;
    if (!g || parado) return;
    const p = ponteiro.current;
    const passo = Math.min(1, delta * 2.2);
    const o = olhar.current;
    o.angulo = THREE.MathUtils.lerp(o.angulo, -p.x * 0.11, passo);
    o.altura = THREE.MathUtils.lerp(o.altura, p.y * 0.55, passo);
    const angulo = CAMERA.angulo + o.angulo;
    camera.position.set(
      Math.sin(angulo) * CAMERA.raio,
      CAMERA.altura + o.altura,
      Math.cos(angulo) * CAMERA.raio,
    );
    camera.lookAt(0, 0, 0);
    g.position.y = THREE.MathUtils.lerp(g.position.y, p.rolagem * 0.3, passo);
  });

  // O diorama ocupa ~9,6 x 8,4 unidades na tela; encolhe para caber no quadro.
  const escala = Math.min(1, viewport.width / 10.5, viewport.height / 9.3);

  return (
    <>
      <ambientLight intensity={tema.escuro ? 0.22 : 0.3} />
      <hemisphereLight
        args={["#e6f2e7", "#1c221d", tema.escuro ? 0.45 : 0.35]}
      />
      {/* luz principal quente, com sombra suave */}
      <directionalLight
        position={[4.5, 10, 8]}
        intensity={tema.escuro ? 2.5 : 2.4}
        color="#fff0dc"
        castShadow
        shadow-mapSize={leve ? [1024, 1024] : [2048, 2048]}
        shadow-bias={-0.0003}
        shadow-normalBias={0.025}
      >
        <orthographicCamera
          attach="shadow-camera"
          args={[-6.5, 6.5, 6.5, -6.5, 1, 40]}
        />
      </directionalLight>
      {/* preenchimento frio vindo da esquerda e contraluz verde */}
      <directionalLight
        position={[-6, 4, 8]}
        intensity={tema.escuro ? 0.3 : 0.4}
        color="#cfe0f0"
      />
      <directionalLight
        position={[8, 3, -4]}
        intensity={tema.escuro ? 0.5 : 0.25}
        color="#a8dcae"
      />

      <group ref={raiz} scale={escala}>
        {/* entrada: a sala sobe e os móveis descem nela, um de cada vez */}
        <Entrada altura={-0.5} duracao={1.0}>
          <group position={[0.1, -1.85, -0.1]}>
            <Mesclar>
              <Sala tema={tema} />
            </Mesclar>

            {/*
              Todas as luzes pontuais ficam aqui, presentes desde o início. Se
              entrassem junto com os móveis, o número de luzes mudaria a cada
              peça e o three.js recompilaria todos os shaders (quadros de meio
              segundo travados no celular).
            */}
            {/* brilho da tela do monitor */}
            <pointLight
              position={[1.35, 2.3, -1.25]}
              color="#c4ead0"
              intensity={0.9}
              distance={2.2}
              decay={2}
            />
            {/* lâmpada da luminária */}
            <pointLight
              position={[2.43, 2.25, -2.07]}
              color="#ffd9a0"
              intensity={1.6}
              distance={2.6}
              decay={2}
            />
            {/* fita de LED sob a prateleira */}
            <pointLight
              position={[1.62, 2.97, -2.0]}
              color={P.salvia}
              intensity={1.4}
              distance={2.6}
              decay={2}
            />
            {/* brilho verde discreto do rack no canto */}
            <pointLight
              position={[-2.7, 1.5, -0.9]}
              color={P.salvia}
              intensity={2.2}
              distance={3.2}
              decay={2}
            />

            {etapa >= 4 && (
              <Entrada atraso={0.25}>
                <Mesclar>
                  <Ripado
                    p={[1.62, 2.08, SALA.fundoZ]}
                    largura={3.4}
                    altura={3.84}
                  />
                  <Prateleira p={[1.62, 3.32, SALA.fundoZ + 0.055]} />
                </Mesclar>
              </Entrada>
            )}
            {etapa >= 2 && (
              <Entrada atraso={0.35}>
                <Mesclar>
                  <Rack p={[-2.9, 0, -1.95]} />
                </Mesclar>
              </Entrada>
            )}
            {etapa >= 3 && (
              <Entrada atraso={0.45}>
                <Mesclar>
                  <Estacao
                    p={[0.9, 0, -1.62]}
                    sigla={sigla}
                    cores={cores}
                    parado={parado}
                  />
                </Mesclar>
              </Entrada>
            )}
            {etapa >= 5 && (
              <Entrada atraso={0.55}>
                <Mesclar>
                  <Aparador
                    p={[SALA.lateralX + 0.3, 0, 0.75]}
                    r={[0, Math.PI / 2, 0]}
                  />
                  <PainelRede
                    p={[SALA.lateralX, 2.45, 0.75]}
                    r={[0, Math.PI / 2, 0]}
                  />
                </Mesclar>
              </Entrada>
            )}
            {etapa >= 6 && (
              <Entrada atraso={0.6}>
                <Mesclar>
                  <QuadroWeb
                    p={[-0.75, 2.86, SALA.fundoZ]}
                    sigla={sigla}
                    cores={cores}
                  />
                </Mesclar>
              </Entrada>
            )}
            {etapa >= 7 && (
              <Entrada atraso={0.7}>
                <Cadeira p={[1.25, 0, 0.35]} parado={parado} />
              </Entrada>
            )}
            {etapa >= 8 && (
              <Entrada atraso={0.8}>
                <Mesclar>
                  <Planta
                    p={[-2.95, 0, 2.3]}
                    escala={1.5}
                    folhas={9}
                    corVaso={P.terracota}
                  />
                </Mesclar>
              </Entrada>
            )}
          </group>
        </Entrada>
      </group>
    </>
  );
}

/** Peças montadas uma por vez (ver `etapa` em Cena). */
const ETAPAS = 8;

/** Pede um quadro novo em ritmo fixo (frameloop "demand"). */
function Pulso({ fps }: { fps: number }) {
  const invalidate = useThree((s) => s.invalidate);
  useEffect(() => {
    let id = 0;
    let ultimo = 0;
    const passo = 1000 / fps;
    const laco = (agora: number) => {
      if (agora - ultimo >= passo - 2) {
        ultimo = agora;
        invalidate();
      }
      id = requestAnimationFrame(laco);
    };
    id = requestAnimationFrame(laco);
    return () => cancelAnimationFrame(id);
  }, [fps, invalidate]);
  return null;
}

const CAMERA = {
  posicao: [8.5, 7.4, 9.5] as [number, number, number],
  angulo: Math.atan2(8.5, 9.5),
  raio: Math.hypot(8.5, 9.5),
  altura: 7.4,
};

export default function HeroScene({
  sigla,
  cores,
  visivel,
  parado,
  leve,
}: {
  sigla: string;
  cores: HeroCores;
  /** Fora da tela o laço de renderização para de vez. */
  visivel: boolean;
  /** prefers-reduced-motion: cena desenhada uma vez, sem giro nem parallax. */
  parado: boolean;
  /** Celular/tela pequena: menos pixels, sombra menor e 30 quadros por segundo. */
  leve: boolean;
}) {
  // No modo leve o laço é "demand" com um pulso de 30 fps: metade do trabalho
  // da GPU e da CPU, sem diferença visível para animações lentas.
  const pulso = leve && visivel && !parado;
  return (
    <Canvas
      shadows
      dpr={leve ? [1, 1.25] : [1, 1.5]}
      frameloop={parado || pulso ? "demand" : visivel ? "always" : "never"}
      // Câmera alta e de lado, com lente fechada: leitura quase isométrica.
      camera={{ position: CAMERA.posicao, fov: 24 }}
      gl={{ antialias: true, alpha: true, powerPreference: "low-power" }}
      onCreated={({ camera }) => camera.lookAt(0, 0, 0)}
      role="img"
      aria-label="Cena 3D: estúdio de tecnologia com mesa de trabalho, monitor com editor de código, rack de servidores e painel de rede. Clique no monitor para ir aos projetos."
    >
      <Parado.Provider value={parado}>
        {pulso && <Pulso fps={30} />}
        <Cena sigla={sigla} cores={cores} parado={parado} leve={leve} />
      </Parado.Provider>
    </Canvas>
  );
}
