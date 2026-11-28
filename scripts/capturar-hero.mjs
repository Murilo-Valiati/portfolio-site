// Gera as imagens paradas do hero (public/hero/estudio-{claro,escuro}.webp)
// a partir da própria cena 3D. Uso, com o site rodando (npm run start):
//   node scripts/capturar-hero.mjs http://localhost:3000
// Precisa do Google Chrome instalado (CHROME_PATH para outro caminho).
import { spawn } from "node:child_process";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const url = process.argv[2] ?? "http://localhost:3000";
const chromePath =
  process.env.CHROME_PATH ?? "C:/Program Files/Google/Chrome/Application/chrome.exe";
const porta = 9335;
const perfil = mkdtempSync(join(tmpdir(), "hero-"));
const chrome = spawn(
  chromePath,
  ["--headless=new", `--remote-debugging-port=${porta}`, `--user-data-dir=${perfil}`, "about:blank"],
  { stdio: "ignore" }
);
const dorme = (ms) => new Promise((r) => setTimeout(r, ms));

let alvo;
for (let i = 0; i < 40 && !alvo; i++) {
  try {
    const lista = await (await fetch(`http://127.0.0.1:${porta}/json`)).json();
    alvo = lista.find((t) => t.type === "page");
  } catch {}
  if (!alvo) await dorme(250);
}
const ws = new WebSocket(alvo.webSocketDebuggerUrl);
await new Promise((r) => (ws.onopen = r));
let id = 0;
const pendentes = new Map();
ws.onmessage = (m) => {
  const d = JSON.parse(m.data);
  if (d.id && pendentes.has(d.id)) {
    pendentes.get(d.id)(d.result);
    pendentes.delete(d.id);
  }
};
const cmd = (method, params = {}) =>
  new Promise((r) => {
    const i = ++id;
    pendentes.set(i, r);
    ws.send(JSON.stringify({ id: i, method, params }));
  });
const avaliar = async (expr) =>
  (await cmd("Runtime.evaluate", { expression: expr, awaitPromise: true, returnByValue: true }))
    ?.result?.value;

// Cena parada (reduced motion) mostra tudo de uma vez, com a câmera na posição base.
await cmd("Emulation.setEmulatedMedia", {
  features: [{ name: "prefers-reduced-motion", value: "reduce" }],
});
await cmd("Emulation.setDeviceMetricsOverride", {
  width: 1280,
  height: 900,
  deviceScaleFactor: 1.5,
  mobile: false,
});
await cmd("Emulation.setDefaultBackgroundColorOverride", { color: { r: 0, g: 0, b: 0, a: 0 } });

for (const tema of ["claro", "escuro"]) {
  await cmd("Page.navigate", { url });
  for (let i = 0; i < 200; i++) {
    if (await avaliar("!!document.querySelector('canvas')")) break;
    await dorme(50);
  }
  // Só o canvas fica visível, num quadro de 733 x 684 (1100 x 1026 px), a proporção da Hero no desktop.
  await avaliar(`(() => {
    document.documentElement.classList.toggle("dark", ${tema === "escuro"});
    const caixa = document.querySelector("canvas").closest(".relative.h-full").parentElement;
    caixa.style.cssText = "position:fixed;left:0;top:0;width:733px;height:684px;z-index:9999";
    const css = document.createElement("style");
    css.textContent = "html,body{background:transparent!important} body *{visibility:hidden} canvas{visibility:visible}";
    document.head.append(css);
  })()`);
  await dorme(2500);
  // Um ancestral com transform muda a referência do position:fixed, então o
  // recorte segue a posição real do canvas.
  const r = JSON.parse(
    await avaliar(
      "JSON.stringify(document.querySelector('canvas').getBoundingClientRect())"
    )
  );
  const foto = await cmd("Page.captureScreenshot", {
    format: "webp",
    quality: 82,
    clip: { x: r.x, y: r.y, width: r.width, height: r.height, scale: 1 },
  });
  const destino = join("public", "hero", `estudio-${tema}.webp`);
  writeFileSync(destino, Buffer.from(foto.data, "base64"));
  console.log("gerado", destino);
}

ws.close();
chrome.kill();
