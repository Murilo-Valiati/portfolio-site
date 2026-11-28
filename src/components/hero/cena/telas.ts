import * as THREE from "three";
import { P, type HeroCores } from "@/components/hero/cena/base";

// Conteúdo das telas da cena, desenhado em canvas 2D (sem imagem baixada).

const MONO = "ui-monospace, 'Cascadia Mono', Consolas, monospace";

const C = {
  fundo: "#101512",
  barra: "#171d19",
  painel: "#141a16",
  linha: "#243028",
  texto: "#d7e4d8",
  apagado: "#6f7f72",
  salvia: P.salvia,
  aco: "#8ea6d4",
  ocre: P.ocre,
  terracota: "#d48b6a",
};

function nova(largura: number, altura: number) {
  const c = document.createElement("canvas");
  c.width = largura;
  c.height = altura;
  const g = c.getContext("2d")!;
  return { c, g };
}

function finalizar(c: HTMLCanvasElement) {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

function arredondado(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  g.beginPath();
  g.moveTo(x + r, y);
  g.arcTo(x + w, y, x + w, y + h, r);
  g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r);
  g.arcTo(x, y, x + w, y, r);
  g.closePath();
}

function bolinhas(g: CanvasRenderingContext2D, x: number, y: number, raio: number) {
  [C.terracota, C.ocre, C.salvia].forEach((cor, i) => {
    g.fillStyle = cor;
    g.beginPath();
    g.arc(x + i * raio * 3.2, y, raio, 0, Math.PI * 2);
    g.fill();
  });
}

type Trecho = [string, string];

/** Monitor principal: editor de código. */
export function texturaEditor(sigla: string): THREE.CanvasTexture {
  const L = 1200;
  const A = 520;
  const { c, g } = nova(L, A);

  g.fillStyle = C.fundo;
  g.fillRect(0, 0, L, A);

  // barra de título
  g.fillStyle = C.barra;
  g.fillRect(0, 0, L, 38);
  bolinhas(g, 24, 19, 6);
  g.fillStyle = C.apagado;
  g.font = `15px ${MONO}`;
  g.textBaseline = "middle";
  g.textAlign = "center";
  g.fillText("portfolio-site — page.tsx", L / 2, 20);
  g.textAlign = "left";

  // barra de atividades
  g.fillStyle = C.painel;
  g.fillRect(0, 38, 50, A - 38);
  [70, 112, 154, 196].forEach((y, i) => {
    g.fillStyle = i === 0 ? C.salvia : C.linha;
    arredondado(g, 15, y, 20, 20, 5);
    g.fill();
  });

  // explorador de arquivos
  g.fillStyle = C.barra;
  g.fillRect(50, 38, 215, A - 38);
  g.font = `14px ${MONO}`;
  const arquivos: [number, string, string][] = [
    [0, "▾ src", C.texto],
    [1, "▾ app", C.texto],
    [2, "layout.tsx", C.apagado],
    [2, "page.tsx", C.salvia],
    [2, "globals.css", C.apagado],
    [1, "▾ components", C.texto],
    [2, "hero-3d.tsx", C.apagado],
    [2, "project-card.tsx", C.apagado],
    [1, "▸ lib", C.texto],
    [0, "Dockerfile", C.aco],
    [0, "docker-compose.yml", C.aco],
    [0, "package.json", C.ocre],
  ];
  arquivos.forEach(([nivel, nome, cor], i) => {
    const y = 66 + i * 27;
    if (nome === "page.tsx") {
      g.fillStyle = C.linha;
      g.fillRect(50, y - 13, 215, 26);
    }
    g.fillStyle = cor;
    g.fillText(nome, 66 + nivel * 16, y);
  });

  // abas
  g.fillStyle = C.painel;
  g.fillRect(265, 38, L - 265, 36);
  g.fillStyle = C.fundo;
  g.fillRect(265, 38, 150, 36);
  g.fillStyle = C.salvia;
  g.fillRect(265, 38, 150, 3);
  g.fillStyle = C.texto;
  g.fillText("page.tsx", 286, 57);
  g.fillStyle = C.apagado;
  g.fillText("hero-3d.tsx", 440, 57);
  g.fillText("projects.ts", 590, 57);

  // código
  const linhas: Trecho[][] = [
    [["import", C.aco], [" { listarPublicados } ", C.texto], ["from", C.aco], [' "@/lib/projects"', C.ocre], [";", C.texto]],
    [["import", C.aco], [" { Hero3D } ", C.texto], ["from", C.aco], [' "@/components/hero"', C.ocre], [";", C.texto]],
    [],
    [["export default async function", C.aco], [" Home", C.salvia], ["() {", C.texto]],
    [["  const", C.aco], [" projetos = ", C.texto], ["await", C.aco], [" listarPublicados", C.salvia], ["();", C.texto]],
    [],
    [["  return", C.aco], [" (", C.texto]],
    [["    <", C.apagado], ["main", C.terracota], [" className", C.salvia], ["=", C.texto], ['"hero"', C.ocre], [">", C.apagado]],
    [["      <", C.apagado], ["Hero3D", C.terracota], [" sigla", C.salvia], ["=", C.texto], [`"${sigla}"`, C.ocre], [" />", C.apagado]],
    [["      <", C.apagado], ["Projetos", C.terracota], [" itens", C.salvia], ["={projetos}", C.texto], [" />", C.apagado]],
    [["    </", C.apagado], ["main", C.terracota], [">", C.apagado]],
    [["  );", C.texto]],
    [["}", C.texto]],
  ];
  g.font = `17px ${MONO}`;
  linhas.forEach((linha, i) => {
    const y = 104 + i * 28;
    g.fillStyle = C.apagado;
    g.textAlign = "right";
    g.fillText(String(i + 1), 312, y);
    g.textAlign = "left";
    let x = 332;
    linha.forEach(([texto, cor]) => {
      g.fillStyle = cor;
      g.fillText(texto, x, y);
      x += g.measureText(texto).width;
    });
  });
  // cursor
  g.fillStyle = C.salvia;
  g.fillRect(332 + 9 * 10.2, 104 + 12 * 28 - 11, 2, 22);

  // minimapa
  for (let i = 0; i < 46; i++) {
    const largura = 18 + ((i * 37) % 52);
    g.fillStyle = i % 7 === 3 ? C.salvia : C.linha;
    g.globalAlpha = i % 7 === 3 ? 0.55 : 1;
    g.fillRect(L - 92, 88 + i * 8, largura, 3);
  }
  g.globalAlpha = 1;

  // barra de status
  g.fillStyle = P.verdeEscuro;
  g.fillRect(0, A - 28, L, 28);
  g.fillStyle = "#eaf5ea";
  g.font = `14px ${MONO}`;
  g.fillText("⎇ master   ✓ build   Docker · VPS", 16, A - 13);
  g.textAlign = "right";
  g.fillText("TypeScript React   UTF-8", L - 16, A - 13);

  return finalizar(c);
}

/** Notebook: terminal com o deploy. */
export function texturaTerminal(): THREE.CanvasTexture {
  const L = 640;
  const A = 400;
  const { c, g } = nova(L, A);

  g.fillStyle = "#0c100e";
  g.fillRect(0, 0, L, A);
  g.fillStyle = C.barra;
  g.fillRect(0, 0, L, 34);
  bolinhas(g, 20, 17, 5.5);

  g.textBaseline = "middle";
  g.font = `19px ${MONO}`;
  const linhas: Trecho[][] = [
    [["murilo@vps", C.salvia], [":~$ ", C.apagado], ["docker compose pull", C.texto]],
    [["✓ ", C.salvia], ["portfolio  Pulled", C.apagado]],
    [["murilo@vps", C.salvia], [":~$ ", C.apagado], ["docker compose up -d", C.texto]],
    [["✓ ", C.salvia], ["Container portfolio  Started", C.apagado]],
    [["murilo@vps", C.salvia], [":~$ ", C.apagado], ["curl -I localhost:3100", C.texto]],
    [["HTTP/1.1 ", C.apagado], ["200 OK", C.salvia]],
    [["murilo@vps", C.salvia], [":~$ ", C.apagado], ["ping -c 1 gateway", C.texto]],
    [["64 bytes  ", C.apagado], ["time=0.4 ms", C.ocre]],
    [["murilo@vps", C.salvia], [":~$ ", C.apagado], ["█", C.salvia]],
  ];
  linhas.forEach((linha, i) => {
    let x = 22;
    const y = 70 + i * 36;
    linha.forEach(([texto, cor]) => {
      g.fillStyle = cor;
      g.fillText(texto, x, y);
      x += g.measureText(texto).width;
    });
  });

  return finalizar(c);
}

/** Quadro na parede: navegador com o próprio site. */
export function texturaSite(sigla: string, cores: HeroCores): THREE.CanvasTexture {
  const L = 800;
  const A = 520;
  const { c, g } = nova(L, A);
  const serifa = `${cores.fonteTitulo || "Georgia"}, Georgia, serif`;

  g.fillStyle = "#151816";
  g.fillRect(0, 0, L, A);

  // barra do navegador
  g.fillStyle = "#222724";
  g.fillRect(0, 0, L, 52);
  bolinhas(g, 26, 26, 7);
  g.fillStyle = "#151816";
  arredondado(g, 130, 12, 520, 28, 14);
  g.fill();
  g.fillStyle = C.apagado;
  g.font = `15px ${MONO}`;
  g.textBaseline = "middle";
  g.fillText("murilovaliati.com.br", 150, 27);

  // navegação da página
  g.fillStyle = C.salvia;
  g.font = `600 26px ${serifa}`;
  g.fillText(sigla, 40, 92);
  g.fillStyle = "#3a423c";
  [0, 1, 2, 3].forEach((i) => {
    arredondado(g, 500 + i * 68, 86, 50, 10, 5);
    g.fill();
  });

  // hero
  g.fillStyle = C.salvia;
  g.font = `600 86px ${serifa}`;
  g.fillText(sigla, 40, 196);
  g.fillStyle = "#cfd8d0";
  arredondado(g, 40, 262, 300, 14, 7);
  g.fill();
  g.fillStyle = "#5c665e";
  arredondado(g, 40, 290, 240, 10, 5);
  g.fill();
  g.fillStyle = C.salvia;
  arredondado(g, 40, 324, 128, 38, 19);
  g.fill();
  g.strokeStyle = "#5c665e";
  g.lineWidth = 2;
  arredondado(g, 182, 324, 112, 38, 19);
  g.stroke();

  // bloco da cena à direita
  g.fillStyle = "#1e2420";
  arredondado(g, 440, 130, 320, 240, 18);
  g.fill();
  g.fillStyle = P.madeira;
  arredondado(g, 490, 286, 220, 14, 5);
  g.fill();
  g.fillStyle = "#101512";
  arredondado(g, 540, 196, 120, 72, 6);
  g.fill();
  g.fillStyle = C.salvia;
  g.fillRect(556, 214, 60, 5);
  g.fillRect(556, 228, 86, 5);
  g.fillRect(556, 242, 44, 5);

  // cards de projeto
  [0, 1, 2].forEach((i) => {
    g.fillStyle = "#1e2420";
    arredondado(g, 40 + i * 245, 404, 230, 150, 14);
    g.fill();
    g.fillStyle = i === 0 ? P.verdeEscuro : i === 1 ? "#325c6e" : "#4a4032";
    arredondado(g, 54 + i * 245, 418, 202, 60, 8);
    g.fill();
    g.fillStyle = "#5c665e";
    arredondado(g, 54 + i * 245, 492, 130, 9, 4);
    g.fill();
  });

  return finalizar(c);
}

/** Cartões menores à frente do quadro: peças de interface. */
export function texturaCartao(tipo: "codigo" | "componentes"): THREE.CanvasTexture {
  const L = 360;
  const A = 240;
  const { c, g } = nova(L, A);

  g.fillStyle = "#1b211d";
  g.fillRect(0, 0, L, A);
  g.textBaseline = "middle";

  if (tipo === "codigo") {
    g.fillStyle = C.salvia;
    g.font = `700 104px ${MONO}`;
    g.textAlign = "center";
    g.fillText("</>", L / 2, A / 2 - 14);
    g.fillStyle = "#3a423c";
    arredondado(g, 90, 186, 180, 12, 6);
    g.fill();
  } else {
    // botão, alternador e amostras de cor
    g.fillStyle = C.salvia;
    arredondado(g, 28, 30, 170, 52, 26);
    g.fill();
    g.fillStyle = "#17201a";
    arredondado(g, 62, 50, 100, 12, 6);
    g.fill();

    g.fillStyle = P.verdeEscuro;
    arredondado(g, 232, 34, 100, 44, 22);
    g.fill();
    g.fillStyle = "#eaf5ea";
    g.beginPath();
    g.arc(310, 56, 16, 0, Math.PI * 2);
    g.fill();

    [P.salvia, P.verdeEscuro, "#325c6e", P.aco, P.ocre].forEach((cor, i) => {
      g.fillStyle = cor;
      arredondado(g, 28 + i * 63, 112, 52, 52, 12);
      g.fill();
    });

    g.fillStyle = "#3a423c";
    arredondado(g, 28, 190, 220, 12, 6);
    g.fill();
    arredondado(g, 262, 190, 70, 12, 6);
    g.fill();
  }

  return finalizar(c);
}
