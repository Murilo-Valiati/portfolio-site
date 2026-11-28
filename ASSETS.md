# Assets do hero 3D

A cena do hero é um estúdio em diorama feito só com geometria do three.js (caixas com bordas
arredondadas, cilindros, tornos, tubos). Não há modelo externo nem textura baixada: telas,
veio da madeira e assoalho são desenhados em canvas 2D (`cena/telas.ts`, `cena/base.tsx`).

| Arquivo | Conteúdo |
|---|---|
| `hero/hero-3d.tsx` | decide 3D ou imagem parada, cores do tema, visibilidade |
| `hero/hero-scene.tsx` | canvas, luzes, câmera, montagem em etapas |
| `hero/cena/base.tsx` | materiais, peças base, `Entrada`, `Flutuar`, `Mesclar`, LEDs |
| `hero/cena/sala.tsx` | piso, paredes, tapete |
| `hero/cena/estacao.tsx` | mesa, monitor, teclado, notebook, luminária |
| `hero/cena/rack.tsx` | rack de servidores |
| `hero/cena/parede.tsx` | painel de rede, quadro do site, prateleira |
| `hero/cena/movel.tsx` | ripado e aparador |
| `hero/cena/cadeira.tsx` | cadeira arrastável |
| `hero/hero-static.tsx` | imagem parada (celular, sem WebGL) |

### Regras de desempenho (não quebrar)

- **Luzes pontuais só em `hero-scene.tsx`, presentes desde o início.** Luz que entra junto
  com um móvel muda a contagem de luzes e força o three.js a recompilar todos os shaders.
- **Peças paradas dentro de `<Mesclar>`**: são juntadas numa malha por material. Peça
  interativa ou animada vai num grupo com `userData={{ manter: true }}`.
- **Peça nova entra por `<Entrada>`**: compila os shaders em segundo plano antes de aparecer.
- Depois de mudar a cena, gere as imagens paradas de novo com `scripts/capturar-hero.mjs`.

## Para trocar por modelos melhores

Um modelo `.glb` substitui as primitivas sem mudar o resto (carregamento adiado, pausa fora
da tela, fallback estático). Orçamento sugerido para não derrubar a performance:

- arquivo final com até ~300 KB (Draco ou Meshopt);
- até ~20 mil triângulos na cena inteira;
- texturas WebP de até 512 px, de preferência cores por vértice ou materiais lisos.

### Onde conseguir

| Fonte | Tipo | Observação |
|---|---|---|
| Kenney (kenney.nl) | modelos prontos, low-poly | licença CC0 |
| Quaternius (quaternius.com) | modelos prontos, low-poly | licença CC0 |
| Poly Pizza (poly.pizza) | acervo com busca | conferir a licença de cada modelo |
| Spline (spline.design) | montar a cena visualmente | exporta GLB |
| Tripo / Meshy | geração por IA | revisar a malha e a licença de uso |
| Blender | modelar ou ajustar | exporta GLB |

### Conversão e compressão

```bash
npx @gltf-transform/cli optimize entrada.glb public/hero/mesa.glb --compress draco --texture-compress webp --texture-size 512
```

### Como plugar

1. Salvar o arquivo em `public/hero/mesa.glb`.
2. Em `hero-scene.tsx` (dentro de `<Mesclar>`), carregar com `GLTFLoader` de `three/examples/jsm/loaders/GLTFLoader.js`
   (e `DRACOLoader` se usar Draco) e renderizar com `<primitive object={gltf.scene} />` no lugar
   das peças equivalentes.
3. Manter o monitor (textura do editor e clique) e a cadeira (gira e é arrastável) fora da junção.
4. Medir o Lighthouse mobile de novo; a referência atual está no PENDENCIAS.md.

Use apenas modelos com licença que permita uso no seu site, e não copie modelos de terceiros
sem permissão.
