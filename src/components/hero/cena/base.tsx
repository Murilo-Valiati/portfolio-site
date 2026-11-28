"use client";

import { createContext, useContext, useEffect, useLayoutEffect, useMemo, useRef, type ReactNode } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

export type V3 = [number, number, number];

/** true quando a cena deve ficar parada (prefers-reduced-motion). */
export const Parado = createContext(false);

/**
 * Pedidos de atualização da sombra. A sombra não é recalculada a cada quadro
 * (é o passo mais caro da cena): só em um ritmo baixo, ou em todo quadro
 * enquanto algo se move rápido (entrada, cadeira sendo arrastada).
 */
export const sombra = { emTodoQuadro: 0 };


/**
 * Junta as peças estáticas de um trecho da cena em uma malha por material.
 * Centenas de chamadas de desenho viram algumas dezenas. Ficam de fora as
 * malhas instanciadas (LEDs, teclas, ripas) e tudo que estiver dentro de um
 * grupo com `userData.manter` (peças interativas ou animadas).
 */
export function Mesclar({ children }: { children: ReactNode }) {
  const ref = useRef<THREE.Group>(null);

  // Sem lista de dependências: refaz a junção sempre que este trecho
  // renderiza de novo (troca de tema, redimensionamento).
  useLayoutEffect(() => {
    const raiz = ref.current;
    if (!raiz) return;
    raiz.updateWorldMatrix(true, true);
    const inversa = raiz.matrixWorld.clone().invert();
    const relativa = new THREE.Matrix4();
    const porMaterial = new Map<THREE.Material, THREE.BufferGeometry[]>();
    const ocultas: THREE.Mesh[] = [];
    const pais: THREE.Object3D[] = [];

    const visitar = (o: THREE.Object3D) => {
      if (o.userData.manter || !o.visible) return;
      const malha = o as THREE.Mesh;
      if (malha.isMesh && !(o as THREE.InstancedMesh).isInstancedMesh && !Array.isArray(malha.material)) {
        const origem = malha.geometry;
        if (origem.index && origem.attributes.uv && origem.attributes.normal) {
          const g = new THREE.BufferGeometry();
          g.setIndex(origem.index.clone());
          for (const nome of ["position", "normal", "uv"]) {
            g.setAttribute(nome, origem.attributes[nome].clone());
          }
          g.applyMatrix4(relativa.multiplyMatrices(inversa, malha.matrixWorld));
          const lista = porMaterial.get(malha.material) ?? [];
          lista.push(g);
          porMaterial.set(malha.material, lista);
          ocultas.push(malha);
          pais.push(malha.parent!);
        }
      }
      o.children.forEach(visitar);
    };
    raiz.children.forEach(visitar);

    const novas: THREE.Mesh[] = [];
    porMaterial.forEach((lista, material) => {
      const junta = mergeGeometries(lista, false);
      lista.forEach((g) => g.dispose());
      if (!junta) return;
      const m = new THREE.Mesh(junta, material);
      m.castShadow = true;
      m.receiveShadow = !(material as THREE.MeshStandardMaterial).transparent;
      m.matrixAutoUpdate = false;
      novas.push(m);
    });
    // As originais saem do grafo: nem desenhadas nem percorridas a cada quadro
    // (recalcular matrizes de centenas de peças paradas pesa no celular).
    ocultas.forEach((m) => m.removeFromParent());
    novas.forEach((m) => raiz.add(m));

    return () => {
      novas.forEach((m) => {
        raiz.remove(m);
        m.geometry.dispose();
      });
      ocultas.forEach((m, i) => pais[i].add(m));
    };
  });

  return <group ref={ref}>{children}</group>;
}

/** Ruído determinístico 0..1 a partir de um número. */
function ruido(n: number) {
  const x = Math.sin(n * 127.1) * 43758.5453;
  return x - Math.floor(x);
}

/** Curva de saída suave com um leve passo além do fim (assentamento). */
function saidaSuave(t: number) {
  const c = 1.2;
  const u = t - 1;
  return 1 + (c + 1) * u * u * u + c * u * u;
}

/**
 * Entrada da peça quando a cena aparece: desce de `altura` e assenta, depois de
 * `atraso` segundos. O tempo só corre com o quadro visível (frameloop parado
 * fora da tela), então a animação espera o usuário chegar à Hero.
 */
export function Entrada({
  atraso = 0,
  altura = 1.2,
  duracao = 0.9,
  children,
}: {
  atraso?: number;
  altura?: number;
  duracao?: number;
  children: ReactNode;
}) {
  const parado = useContext(Parado);
  const ref = useRef<THREE.Group>(null);
  const tempo = useRef(0);
  const feito = useRef(false);
  const compilada = useRef(false);
  const get = useThree((s) => s.get);

  useLayoutEffect(() => {
    const g = ref.current;
    if (!g) return;
    // Fica escondida até os shaders dela estarem prontos.
    g.visible = false;
    if (!parado) g.position.y = altura;
  }, [altura, parado]);

  // Compila os shaders desta peça em segundo plano (KHR_parallel_shader_compile)
  // antes de mostrá-la: nada de compilar no meio de um quadro.
  useEffect(() => {
    const g = ref.current;
    if (!g) return;
    const { gl, camera, scene, invalidate } = get();
    let vivo = true;
    gl.compileAsync(g, camera, scene)
      .catch(() => undefined)
      .then(() => {
        if (!vivo) return;
        compilada.current = true;
        if (parado) {
          g.visible = true;
          feito.current = true;
        }
        invalidate();
      });
    return () => {
      vivo = false;
    };
  }, [get, parado]);

  useFrame((_, delta) => {
    const g = ref.current;
    if (!g || feito.current || !compilada.current) return;
    // Uma aba que volta do segundo plano não deve pular a animação inteira.
    tempo.current += Math.min(delta, 0.05);
    const t = (tempo.current - atraso) / duracao;
    sombra.emTodoQuadro = Math.max(sombra.emTodoQuadro, 2);
    if (t < 0) return;
    g.visible = true;
    if (t >= 1) {
      g.position.y = 0;
      g.scale.setScalar(1);
      feito.current = true;
      return;
    }
    const e = saidaSuave(t);
    g.position.y = altura * (1 - e);
    g.scale.setScalar(0.9 + 0.1 * Math.min(1, e));
  });

  return <group ref={ref}>{children}</group>;
}

/** Flutuação lenta, para elementos soltos da parede. */
export function Flutuar({
  amplitude = 0.04,
  velocidade = 0.8,
  fase = 0,
  children,
}: {
  amplitude?: number;
  velocidade?: number;
  fase?: number;
  children: ReactNode;
}) {
  const parado = useContext(Parado);
  const ref = useRef<THREE.Group>(null);
  const tempo = useRef(0);

  useFrame((_, delta) => {
    const g = ref.current;
    if (!g || parado) return;
    tempo.current += delta;
    const t = tempo.current * velocidade + fase;
    g.position.y = Math.sin(t) * amplitude;
    g.position.z = Math.sin(t * 0.7) * amplitude * 0.4;
    g.rotation.z = Math.sin(t * 0.6) * 0.012;
  });

  return (
    <group ref={ref} userData={{ manter: true }}>
      {children}
    </group>
  );
}

export interface HeroCores {
  fundo: string;
  superficie: string;
  texto: string;
  suave: string;
  destaque: string;
  destaqueSuave: string;
  secundaria: string;
  /** font-family do título (Fraunces), para o logo nas telas. */
  fonteTitulo: string;
}

/** Cores fixas dos objetos: não mudam com o tema do site. */
export const P = {
  madeira: "#b98d5a",
  madeiraEscura: "#8a6238",
  grafite: "#25292b",
  grafiteClaro: "#3b4144",
  preto: "#131516",
  branco: "#e9ece6",
  cinza: "#9aa19c",
  salvia: "#97d099",
  verde: "#3f8a45",
  verdeEscuro: "#2e6b32",
  verdeProfundo: "#1f3d27",
  ocre: "#c9a36a",
  terracota: "#b9714f",
  aco: "#6282b7",
  tela: "#0f1412",
} as const;

export interface Tema {
  escuro: boolean;
  parede: string;
  paredeLateral: string;
  piso: string;
  rodape: string;
  tapete: string;
  tapeteCentro: string;
}

/** Paredes e piso acompanham o tema claro/escuro do site. */
export function temaDaCena(cores: HeroCores): Tema {
  const hsl = { h: 0, s: 0, l: 0 };
  new THREE.Color(cores.fundo).getHSL(hsl);
  const escuro = hsl.l < 0.5;
  return escuro
    ? {
        escuro,
        parede: "#343c36",
        paredeLateral: "#2b332d",
        piso: "#4a4138",
        rodape: "#1b1f1c",
        tapete: "#2c4a33",
        tapeteCentro: "#35583c",
      }
    : {
        escuro,
        parede: "#e3ece3",
        paredeLateral: "#d5e0d6",
        piso: "#c4ae8c",
        rodape: "#f4f7f3",
        tapete: "#4c7f53",
        tapeteCentro: "#5b8f61",
      };
}

export type Acabamento =
  | "plastico"
  | "fosco"
  | "madeira"
  | "assoalho"
  | "metal"
  | "tecido"
  | "vidro";

const ACABAMENTOS: Record<Acabamento, { roughness: number; metalness: number }> = {
  plastico: { roughness: 0.42, metalness: 0.05 },
  fosco: { roughness: 0.95, metalness: 0 },
  madeira: { roughness: 0.62, metalness: 0 },
  assoalho: { roughness: 0.5, metalness: 0 },
  metal: { roughness: 0.34, metalness: 0.6 },
  tecido: { roughness: 1, metalness: 0 },
  vidro: { roughness: 0.06, metalness: 0.25 },
};

/** Gerador pseudoaleatório fixo: as texturas saem iguais a cada visita. */
function sorteio(semente: number) {
  let a = semente;
  return () => {
    a = (a * 1664525 + 1013904223) % 4294967296;
    return a / 4294967296;
  };
}

function texturaDeCanvas(c: HTMLCanvasElement) {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 4;
  return t;
}

let veio: THREE.CanvasTexture | null = null;
/** Veios de madeira em tons claros: multiplicam a cor do material. */
function texturaVeio() {
  if (veio) return veio;
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 256;
  const g = c.getContext("2d")!;
  const r = sorteio(7);
  g.fillStyle = "#ffffff";
  g.fillRect(0, 0, c.width, c.height);
  for (let i = 0; i < 70; i++) {
    const y = r() * c.height;
    const onda = 2 + r() * 5;
    g.strokeStyle = `rgba(92, 58, 26, ${0.05 + r() * 0.16})`;
    g.lineWidth = 0.6 + r() * 2.4;
    g.beginPath();
    g.moveTo(0, y);
    for (let x = 0; x <= c.width; x += 32) {
      g.lineTo(x, y + Math.sin(x / 70 + i) * onda);
    }
    g.stroke();
  }
  veio = texturaDeCanvas(c);
  return veio;
}

let assoalho: THREE.CanvasTexture | null = null;
/** Tábuas corridas com juntas desencontradas. */
function texturaAssoalho() {
  if (assoalho) return assoalho;
  const c = document.createElement("canvas");
  c.width = 1024;
  c.height = 768;
  const g = c.getContext("2d")!;
  const r = sorteio(21);
  const fileira = 64;
  for (let y = 0; y < c.height; y += fileira) {
    let x = -r() * 300;
    while (x < c.width) {
      const comprimento = 260 + r() * 240;
      const tom = 205 + Math.floor(r() * 50);
      g.fillStyle = `rgb(${tom}, ${tom}, ${tom})`;
      g.fillRect(x, y, comprimento, fileira);
      for (let k = 0; k < 5; k++) {
        g.strokeStyle = `rgba(40, 28, 16, ${0.04 + r() * 0.08})`;
        g.lineWidth = 1;
        const yy = y + 6 + r() * (fileira - 12);
        g.beginPath();
        g.moveTo(x + 4, yy);
        g.lineTo(x + comprimento - 4, yy + (r() - 0.5) * 5);
        g.stroke();
      }
      g.fillStyle = "rgba(0, 0, 0, 0.42)";
      g.fillRect(x + comprimento - 2, y, 2, fileira);
      x += comprimento;
    }
    g.fillStyle = "rgba(0, 0, 0, 0.42)";
    g.fillRect(0, y, c.width, 2);
  }
  assoalho = texturaDeCanvas(c);
  return assoalho;
}

const materiais = new Map<string, THREE.MeshStandardMaterial>();
const luzes = new Map<string, THREE.MeshBasicMaterial>();

/** Material compartilhado por cor + acabamento (um só por combinação). */
export function mat(cor: string, tipo: Acabamento = "plastico", duasFaces = false) {
  const chave = `${cor}|${tipo}|${duasFaces ? 2 : 1}`;
  let m = materiais.get(chave);
  if (!m) {
    m = new THREE.MeshStandardMaterial({
      color: cor,
      ...ACABAMENTOS[tipo],
      side: duasFaces ? THREE.DoubleSide : THREE.FrontSide,
    });
    if (tipo === "madeira") m.map = texturaVeio();
    if (tipo === "assoalho") m.map = texturaAssoalho();
    if (tipo === "vidro") {
      m.transparent = true;
      m.opacity = 0.2;
      m.depthWrite = false;
    }
    materiais.set(chave, m);
  }
  return m;
}

/** Material que não recebe luz: LEDs, lâmpadas, detalhes acesos. */
export function luz(cor: string) {
  let m = luzes.get(cor);
  if (!m) {
    m = new THREE.MeshBasicMaterial({ color: cor, toneMapped: false });
    luzes.set(cor, m);
  }
  return m;
}

/** Caixa com bordas arredondadas (bevel): a peça base da cena. */
export function Bloco({
  p,
  s,
  r,
  raio = 0.03,
  m,
}: {
  p?: V3;
  s: V3;
  r?: V3;
  raio?: number;
  m: THREE.Material;
}) {
  const [x, y, z] = s;
  const geo = useMemo(() => {
    const limite = Math.min(x, y, z) / 2 - 0.0005;
    return new RoundedBoxGeometry(x, y, z, 2, Math.max(0.001, Math.min(raio, limite)));
  }, [x, y, z, raio]);
  useEffect(() => () => geo.dispose(), [geo]);
  return <mesh position={p} rotation={r} geometry={geo} material={m} />;
}

/** Caixa reta, para peças pequenas demais para um bevel aparecer. */
export function Caixa({ p, s, r, m }: { p?: V3; s: V3; r?: V3; m: THREE.Material }) {
  return (
    <mesh position={p} rotation={r} material={m}>
      <boxGeometry args={s} />
    </mesh>
  );
}

export function Cilindro({
  p,
  r,
  raio,
  raioBase,
  altura,
  lados = 20,
  m,
}: {
  p?: V3;
  r?: V3;
  raio: number;
  raioBase?: number;
  altura: number;
  lados?: number;
  m: THREE.Material;
}) {
  return (
    <mesh position={p} rotation={r} material={m}>
      <cylinderGeometry args={[raio, raioBase ?? raio, altura, lados]} />
    </mesh>
  );
}

export interface Led {
  p: V3;
  cor: string;
  /** Atividade (piscadas por segundo). Sem valor, o LED fica aceso fixo. */
  pisca?: number;
}

const APAGADO = new THREE.Color("#1d2620");

/** Vários pontos de luz pequenos em uma única chamada de desenho. */
export function Leds({ itens, tamanho = 0.03 }: { itens: Led[]; tamanho?: number }) {
  const ref = useRef<THREE.InstancedMesh>(null);
  const parado = useContext(Parado);
  const tempo = useRef(0);
  const passoAnterior = useRef(-1);
  const cores = useMemo(() => itens.map((l) => new THREE.Color(l.cor)), [itens]);
  const temPisca = itens.some((l) => l.pisca);

  useFrame((_, delta) => {
    const malha = ref.current;
    if (!malha || parado || !temPisca) return;
    tempo.current += delta;
    // Atualiza ~12 vezes por segundo: o pisca de LED de rede é seco, não suave.
    const passo = Math.floor(tempo.current * 12);
    if (passo === passoAnterior.current) return;
    passoAnterior.current = passo;
    itens.forEach((led, i) => {
      if (!led.pisca) return;
      const janela = Math.floor((tempo.current * led.pisca) + i * 3.7);
      const aceso = ruido(janela + i * 13.1) > 0.28;
      malha.setColorAt(i, aceso ? cores[i] : APAGADO);
    });
    if (malha.instanceColor) malha.instanceColor.needsUpdate = true;
  });

  useLayoutEffect(() => {
    const malha = ref.current;
    if (!malha) return;
    const m = new THREE.Matrix4();
    const cor = new THREE.Color();
    itens.forEach((led, i) => {
      m.setPosition(led.p[0], led.p[1], led.p[2]);
      malha.setMatrixAt(i, m);
      malha.setColorAt(i, cor.set(led.cor));
    });
    malha.instanceMatrix.needsUpdate = true;
    if (malha.instanceColor) malha.instanceColor.needsUpdate = true;
  }, [itens]);

  return (
    <instancedMesh ref={ref} args={[undefined, undefined, itens.length]} userData={{ semSombra: true }}>
      <boxGeometry args={[tamanho, tamanho, tamanho * 0.5]} />
      <meshBasicMaterial toneMapped={false} />
    </instancedMesh>
  );
}

/** Cabo: tubo que passa pelos pontos dados. */
export function Cabo({ pontos, cor, espessura = 0.012 }: { pontos: V3[]; cor: string; espessura?: number }) {
  const geo = useMemo(() => {
    const curva = new THREE.CatmullRomCurve3(pontos.map((q) => new THREE.Vector3(...q)));
    return new THREE.TubeGeometry(curva, 16, espessura, 6, false);
  }, [pontos, espessura]);
  useEffect(() => () => geo.dispose(), [geo]);
  return <mesh geometry={geo} material={mat(cor, "plastico")} />;
}

/** Vaso torneado com folhas: usado na mesa, na prateleira e no chão. */
export function Planta({
  p,
  escala = 1,
  folhas = 7,
  corVaso = P.branco,
}: {
  p: V3;
  escala?: number;
  folhas?: number;
  corVaso?: string;
}) {
  const vaso = useMemo(() => {
    const perfil = [
      [0.001, 0],
      [0.15, 0],
      [0.168, 0.02],
      [0.208, 0.32],
      [0.224, 0.332],
      [0.224, 0.372],
      [0.192, 0.372],
      [0.186, 0.33],
    ].map(([x, y]) => new THREE.Vector2(x, y));
    return new THREE.LatheGeometry(perfil, 24);
  }, []);
  useEffect(() => () => vaso.dispose(), [vaso]);

  const tons = [P.verdeEscuro, P.verde, P.salvia];

  return (
    <group position={p} scale={escala}>
      <mesh geometry={vaso} material={mat(corVaso, "fosco", true)} />
      <Cilindro p={[0, 0.33, 0]} raio={0.187} altura={0.02} m={mat("#3b2c20", "fosco")} />
      {Array.from({ length: folhas }, (_, i) => {
        const comprimento = 0.5 + (i % 4) * 0.09;
        const queda = 0.22 + (i % 3) * 0.24;
        return (
          <group key={i} position={[0, 0.34, 0]} rotation={[0, i * 2.4, 0]}>
            <group rotation={[0, 0, -queda]}>
              <mesh
                position={[0, comprimento / 2, 0]}
                scale={[0.12, comprimento / 2, 0.03]}
                material={mat(tons[i % tons.length], "fosco")}
              >
                <sphereGeometry args={[1, 10, 8]} />
              </mesh>
            </group>
          </group>
        );
      })}
    </group>
  );
}
