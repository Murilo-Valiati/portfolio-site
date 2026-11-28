"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";

export interface HeroCores {
  fundo: string;
  superficie: string;
  texto: string;
  suave: string;
  destaque: string;
  destaqueSuave: string;
  secundaria: string;
  /** font-family do título (Fraunces), para o logo na tela. */
  fonteTitulo: string;
}

// Materiais fixos da cena (madeira, metal, plástico): não mudam com o tema.
const MADEIRA = "#b8894f";
const MADEIRA_ESCURA = "#8f6636";
const METAL = "#1f2a44";
const PLASTICO = "#2a2c33";
const PLASTICO_CLARO = "#3a3d47";
const BRANCO = "#eceef2";
const TELA_FUNDO = "#0f1412";

/** Tela do monitor: o logo em serifa sobre fundo escuro, desenhado em canvas 2D. */
function texturaLogo(sigla: string, cores: HeroCores): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 1024;
  c.height = 400;
  const g = c.getContext("2d")!;
  g.fillStyle = TELA_FUNDO;
  g.fillRect(0, 0, c.width, c.height);

  g.fillStyle = cores.destaque;
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.font = `600 190px ${cores.fonteTitulo || "Georgia"}, Georgia, serif`;
  g.fillText(sigla, c.width / 2, c.height / 2 - 12);
  g.fillRect(c.width / 2 - 70, c.height / 2 + 108, 140, 10);

  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  // A tela é o lado de dentro de um arco de cilindro: vista por dentro a
  // imagem sai espelhada, então a textura é invertida na horizontal.
  t.wrapS = THREE.RepeatWrapping;
  t.repeat.x = -1;
  t.offset.x = 1;
  return t;
}

function Caixa({
  p,
  s,
  cor,
  r,
  brilho,
}: {
  p: [number, number, number];
  s: [number, number, number];
  cor: string;
  r?: [number, number, number];
  brilho?: string;
}) {
  return (
    <mesh position={p} rotation={r}>
      <boxGeometry args={s} />
      <meshStandardMaterial
        color={cor}
        flatShading
        roughness={0.8}
        emissive={brilho}
        emissiveIntensity={brilho ? 1.4 : 0}
      />
    </mesh>
  );
}

const ARCO = 0.78; // abertura da tela curva, em radianos
const RAIO = 3.9;
const TELA_ALT = 1.18;

function Monitor({
  sigla,
  cores,
  parado,
}: {
  sigla: string;
  cores: HeroCores;
  parado: boolean;
}) {
  const [sobre, setSobre] = useState(false);
  const logo = useMemo(() => texturaLogo(sigla, cores), [sigla, cores]);
  const invalidate = useThree((s) => s.invalidate);

  useEffect(() => () => logo.dispose(), [logo]);
  useEffect(() => {
    document.body.style.cursor = sobre ? "pointer" : "";
    invalidate();
    return () => {
      document.body.style.cursor = "";
    };
  }, [sobre, logo, invalidate]);

  const irParaProjetos = () => {
    document
      .getElementById("projetos")
      ?.scrollIntoView({ behavior: parado ? "auto" : "smooth", block: "start" });
  };

  // O arco é centrado em -Z do cilindro, que fica à frente do monitor: a face
  // interna (a tela) olha para +Z, onde está a cadeira.
  const inicio = Math.PI - ARCO / 2;

  return (
    <group position={[-0.55, 0, -0.55]}>
      {/* pé em V e haste */}
      <Caixa p={[-0.42, 0.03, 0.12]} s={[0.95, 0.05, 0.1]} cor={PLASTICO} r={[0, 0.5, 0]} />
      <Caixa p={[0.42, 0.03, 0.12]} s={[0.95, 0.05, 0.1]} cor={PLASTICO} r={[0, -0.5, 0]} />
      <Caixa p={[0, 0.38, -0.12]} s={[0.12, 0.72, 0.08]} cor={PLASTICO} />

      <group
        position={[0, 1.0, RAIO - 0.14]}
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
        {/* carcaça (lado de fora do arco) */}
        <mesh>
          <cylinderGeometry
            args={[RAIO + 0.05, RAIO + 0.05, TELA_ALT + 0.1, 24, 1, true, inicio - 0.012, ARCO + 0.024]}
          />
          <meshStandardMaterial
            color={sobre ? cores.destaque : PLASTICO_CLARO}
            flatShading
            side={THREE.DoubleSide}
          />
        </mesh>
        {/* tela (lado de dentro) */}
        <mesh>
          <cylinderGeometry args={[RAIO, RAIO, TELA_ALT, 24, 1, true, inicio, ARCO]} />
          <meshBasicMaterial map={logo} side={THREE.BackSide} toneMapped={false} />
        </mesh>
      </group>

      {/* barra de luz no topo */}
      <Caixa p={[0, 1.68, -0.06]} s={[1.5, 0.06, 0.1]} cor={PLASTICO} />
    </group>
  );
}

const COLUNAS = 13;
const LINHAS = 4;

function Teclado({ cores }: { cores: HeroCores }) {
  const ref = useRef<THREE.InstancedMesh>(null);

  useEffect(() => {
    const malha = ref.current;
    if (!malha) return;
    const m = new THREE.Matrix4();
    const cor = new THREE.Color();
    let i = 0;
    for (let l = 0; l < LINHAS; l++) {
      for (let c = 0; c < COLUNAS; c++) {
        m.setPosition((c - (COLUNAS - 1) / 2) * 0.092, 0, (l - (LINHAS - 1) / 2) * 0.092);
        malha.setMatrixAt(i, m);
        const realce = (l === 3 && c >= 4 && c <= 8) || (l === 0 && c === 12);
        const cinza = (c + l) % 5 === 0 || c === 0 || c === 12;
        cor.set(realce ? cores.destaque : cinza ? "#8b8f99" : BRANCO);
        malha.setColorAt(i, cor);
        i++;
      }
    }
    malha.instanceMatrix.needsUpdate = true;
    if (malha.instanceColor) malha.instanceColor.needsUpdate = true;
  }, [cores.destaque]);

  return (
    <group position={[0.1, 0.03, 0.45]} rotation={[0, -0.04, 0]}>
      <Caixa p={[0, 0.02, 0]} s={[1.3, 0.05, 0.44]} cor={PLASTICO} />
      <instancedMesh ref={ref} args={[undefined, undefined, COLUNAS * LINHAS]} position={[0, 0.07, 0]}>
        <boxGeometry args={[0.075, 0.045, 0.075]} />
        <meshStandardMaterial flatShading roughness={0.7} />
      </instancedMesh>
    </group>
  );
}

function Fan({
  p,
  r,
  cor,
  parado,
}: {
  p: [number, number, number];
  r: [number, number, number];
  cor: string;
  parado: boolean;
}) {
  const pas = useRef<THREE.Group>(null);

  useFrame((_, delta) => {
    if (!parado && pas.current) pas.current.rotation.z += delta * 2.2;
  });

  return (
    <group position={p} rotation={r}>
      <mesh>
        <torusGeometry args={[0.17, 0.035, 6, 14]} />
        <meshBasicMaterial color={cor} toneMapped={false} />
      </mesh>
      <group ref={pas}>
        {[0, 1, 2].map((k) => (
          <mesh key={k} rotation={[0, 0, (k * Math.PI) / 3]}>
            <boxGeometry args={[0.3, 0.05, 0.02]} />
            <meshStandardMaterial color={BRANCO} flatShading />
          </mesh>
        ))}
      </group>
    </group>
  );
}

function Gabinete({ cores, parado }: { cores: HeroCores; parado: boolean }) {
  return (
    <group position={[2.05, 0, -0.5]}>
      {/* moldura branca + interior escuro */}
      <Caixa p={[0, 0.72, 0]} s={[0.78, 1.44, 1.2]} cor={BRANCO} />
      <Caixa p={[-0.02, 0.72, 0.03]} s={[0.8, 1.22, 1.02]} cor="#131820" />
      {/* placa de vídeo com filete aceso */}
      <Caixa p={[-0.38, 0.62, 0.05]} s={[0.1, 0.16, 0.7]} cor={PLASTICO} />
      <Caixa p={[-0.44, 0.62, 0.05]} s={[0.02, 0.04, 0.5]} cor={cores.destaque} brilho={cores.destaque} />
      {/* fans do topo e da frente */}
      {[-0.36, 0, 0.36].map((z) => (
        <Fan key={`t${z}`} p={[0, 1.45, z]} r={[-Math.PI / 2, 0, 0]} cor={cores.destaque} parado={parado} />
      ))}
      {[1.08, 0.72, 0.36].map((y) => (
        <Fan key={`f${y}`} p={[0, y, 0.61]} r={[0, 0, 0]} cor={cores.destaque} parado={parado} />
      ))}
    </group>
  );
}

const TAMPO_Y = 1.45;

function Mesa({ cores, sigla, parado }: { cores: HeroCores; sigla: string; parado: boolean }) {
  return (
    <group>
      {/* tampo de madeira com borda mais escura */}
      <Caixa p={[0, TAMPO_Y, 0]} s={[5.7, 0.16, 2.5]} cor={MADEIRA} />
      <Caixa p={[0, TAMPO_Y - 0.12, 0]} s={[5.6, 0.1, 2.4]} cor={MADEIRA_ESCURA} />

      {/* pés em U de metal */}
      {[-2.5, 2.5].map((x) => (
        <group key={x} position={[x, 0, 0]}>
          <Caixa p={[0, 0.68, 1.02]} s={[0.16, 1.36, 0.16]} cor={METAL} />
          <Caixa p={[0, 0.68, -1.02]} s={[0.16, 1.36, 0.16]} cor={METAL} />
          <Caixa p={[0, 0.08, 0]} s={[0.16, 0.16, 2.2]} cor={METAL} />
        </group>
      ))}

      <group position={[0, TAMPO_Y + 0.08, 0]}>
        {/* suporte de madeira do monitor */}
        <Caixa p={[-0.55, 0.22, -0.6]} s={[2.9, 0.08, 0.8]} cor={MADEIRA} />
        <Caixa p={[-1.8, 0.1, -0.6]} s={[0.08, 0.18, 0.7]} cor={MADEIRA_ESCURA} />
        <Caixa p={[0.7, 0.1, -0.6]} s={[0.08, 0.18, 0.7]} cor={MADEIRA_ESCURA} />
        <group position={[0, 0.26, 0]}>
          <Monitor sigla={sigla} cores={cores} parado={parado} />
        </group>

        {/* caixas de som */}
        {[-2.3, 1.2].map((x) => (
          <group key={x} position={[x, 0, -0.55]}>
            <Caixa p={[0, 0.3, 0]} s={[0.34, 0.6, 0.4]} cor={MADEIRA} />
            <Caixa p={[0, 0.3, 0.03]} s={[0.3, 0.56, 0.4]} cor={PLASTICO} />
          </group>
        ))}

        {/* mouse pad, teclado, mouse */}
        <Caixa p={[0.25, 0.012, 0.5]} s={[2.5, 0.024, 0.95]} cor="#17181c" />
        <Teclado cores={cores} />
        <mesh position={[1.1, 0.07, 0.5]} scale={[1, 0.55, 1.5]}>
          <sphereGeometry args={[0.11, 8, 6]} />
          <meshStandardMaterial color={PLASTICO_CLARO} flatShading />
        </mesh>

        {/* celular (sem marca) */}
        <Caixa p={[-0.85, 0.035, 0.62]} s={[0.24, 0.025, 0.46]} cor={cores.secundaria} r={[0, 0.25, 0]} />

        {/* caneca com café sobre o descanso */}
        <group position={[-1.6, 0, 0.6]}>
          <mesh position={[0, 0.012, 0]}>
            <cylinderGeometry args={[0.2, 0.2, 0.024, 12]} />
            <meshStandardMaterial color={MADEIRA_ESCURA} flatShading />
          </mesh>
          <mesh position={[0, 0.17, 0]}>
            <cylinderGeometry args={[0.14, 0.13, 0.3, 12]} />
            <meshStandardMaterial color={BRANCO} flatShading />
          </mesh>
          <mesh position={[0, 0.322, 0]}>
            <cylinderGeometry args={[0.115, 0.115, 0.01, 12]} />
            <meshStandardMaterial color="#5a3a22" flatShading />
          </mesh>
          <mesh position={[-0.16, 0.17, 0]}>
            <torusGeometry args={[0.075, 0.022, 5, 10]} />
            <meshStandardMaterial color={BRANCO} flatShading />
          </mesh>
        </group>

        <Gabinete cores={cores} parado={parado} />
      </group>
    </group>
  );
}

// Área em que a cadeira pode ser arrastada (coordenadas do chão da cena): fica
// à frente da mesa, sem atravessar o tampo nem sair do enquadramento.
const CADEIRA_LIMITES = { xMin: -2.1, xMax: 2.4, zMin: 1.75, zMax: 3.3 };

function Cadeira({ parado }: { parado: boolean }) {
  const corpo = useRef<THREE.Group>(null);
  const giro = useRef<THREE.Group>(null);
  const arrasto = useRef<{ dx: number; dz: number } | null>(null);
  const [sobre, setSobre] = useState(false);
  const [arrastando, setArrastando] = useState(false);
  const invalidate = useThree((s) => s.invalidate);

  useFrame((_, delta) => {
    // Giro lento e contínuo: uma volta a cada ~16 s. Pausa enquanto é arrastada.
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

  return (
    <group
      ref={corpo}
      position={[1.15, 0, 2.15]}
      onPointerOver={(e) => {
        e.stopPropagation();
        // No toque o gesto é do scroll da página: arrastar fica para mouse e caneta.
        if (e.pointerType !== "touch") setSobre(true);
      }}
      onPointerOut={() => setSobre(false)}
      onPointerDown={(e) => {
        if (e.pointerType === "touch" || !corpo.current) return;
        const p = pontoNoChao(e.ray);
        if (!p) return;
        e.stopPropagation();
        arrasto.current = {
          dx: corpo.current.position.x - p.x,
          dz: corpo.current.position.z - p.z,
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
        const p = pontoNoChao(e.ray);
        if (!p) return;
        e.stopPropagation();
        const L = CADEIRA_LIMITES;
        corpo.current.position.x = THREE.MathUtils.clamp(p.x + a.dx, L.xMin, L.xMax);
        corpo.current.position.z = THREE.MathUtils.clamp(p.z + a.dz, L.zMin, L.zMax);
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
      {[0, 1, 2, 3, 4].map((i) => (
        <group key={i} rotation={[0, (i * Math.PI * 2) / 5, 0]}>
          <Caixa p={[0.32, 0.14, 0]} s={[0.64, 0.06, 0.09]} cor={PLASTICO} />
          <mesh position={[0.62, 0.07, 0]}>
            <sphereGeometry args={[0.07, 8, 6]} />
            <meshStandardMaterial color="#15161a" flatShading />
          </mesh>
        </group>
      ))}
      <mesh position={[0, 0.5, 0]}>
        <cylinderGeometry args={[0.055, 0.07, 0.7, 8]} />
        <meshStandardMaterial color={PLASTICO_CLARO} flatShading />
      </mesh>

      <group ref={giro} rotation={[0, 2.5, 0]}>
        {/* assento */}
        <Caixa p={[0, 0.92, 0]} s={[1.0, 0.16, 0.98]} cor={PLASTICO} />
        {/* encosto e apoio de cabeça, levemente reclinados */}
        <group position={[0, 0.98, -0.5]} rotation={[-0.14, 0, 0]}>
          <Caixa p={[0, 0.72, 0]} s={[0.94, 1.2, 0.1]} cor={PLASTICO} />
          <Caixa p={[0, 0.72, 0.03]} s={[0.78, 1.04, 0.1]} cor={PLASTICO_CLARO} />
          <Caixa p={[0, 1.5, 0.02]} s={[0.5, 0.24, 0.1]} cor={PLASTICO} />
          <Caixa p={[0, 1.34, -0.03]} s={[0.1, 0.2, 0.06]} cor={PLASTICO_CLARO} />
        </group>
        {/* braços */}
        {[-0.58, 0.58].map((x) => (
          <group key={x} position={[x, 0.98, 0]}>
            <Caixa p={[0, 0.2, 0]} s={[0.07, 0.4, 0.08]} cor={PLASTICO_CLARO} />
            <Caixa p={[0, 0.42, 0.04]} s={[0.16, 0.07, 0.56]} cor={PLASTICO} />
          </group>
        ))}
      </group>
    </group>
  );
}

function Cena({ sigla, cores, parado }: { sigla: string; cores: HeroCores; parado: boolean }) {
  const raiz = useRef<THREE.Group>(null);
  const { viewport } = useThree();
  const ponteiro = useRef({ x: 0, y: 0, rolagem: 0 });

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

  useFrame((_, delta) => {
    const g = raiz.current;
    if (!g || parado) return;
    const p = ponteiro.current;
    const passo = Math.min(1, delta * 3);
    g.rotation.y = THREE.MathUtils.lerp(g.rotation.y, p.x * 0.12, passo);
    g.rotation.x = THREE.MathUtils.lerp(g.rotation.x, p.y * 0.04, passo);
    g.position.y = THREE.MathUtils.lerp(g.position.y, p.rolagem * 0.3, passo);
  });

  // Cena pensada para ~9 unidades de largura na tela; encolhe em telas estreitas.
  const escala = Math.min(1.25, viewport.width / 7.9, viewport.height / 5.6);

  return (
    <group ref={raiz} scale={escala}>
      <ambientLight intensity={1.7} />
      <directionalLight position={[4, 8, 6]} intensity={2.3} />
      <directionalLight position={[-6, 3, -2]} intensity={0.5} />

      <group position={[-0.2, -1.5, -0.4]}>
        {/* sombra de contato falsa: mais barata que sombra em tempo real */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0.2, 0.005, 0.5]} scale={[1.25, 1, 1]}>
          <circleGeometry args={[2.7, 28]} />
          <meshBasicMaterial color="#000000" transparent opacity={0.1} depthWrite={false} />
        </mesh>
        <Mesa cores={cores} sigla={sigla} parado={parado} />
        <Cadeira parado={parado} />
      </group>
    </group>
  );
}

export default function HeroScene({
  sigla,
  cores,
  visivel,
  parado,
}: {
  sigla: string;
  cores: HeroCores;
  /** Fora da tela o laço de renderização para de vez. */
  visivel: boolean;
  /** prefers-reduced-motion: cena desenhada uma vez, sem giro nem parallax. */
  parado: boolean;
}) {
  return (
    <Canvas
      dpr={[1, 1.5]}
      frameloop={parado ? "demand" : visivel ? "always" : "never"}
      // Câmera alta e de lado, com lente fechada: leitura quase isométrica.
      camera={{ position: [8.5, 7.4, 9.5], fov: 24 }}
      gl={{ antialias: true, alpha: true, powerPreference: "low-power" }}
      onCreated={({ camera }) => camera.lookAt(0, 0, 0)}
      role="img"
      aria-label="Cena 3D: mesa de trabalho com monitor mostrando o logo, gabinete e cadeira. Clique no monitor para ir aos projetos."
    >
      <Cena sigla={sigla} cores={cores} parado={parado} />
    </Canvas>
  );
}
