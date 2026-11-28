# Assets do hero 3D

A cena do hero (`src/components/hero/hero-scene.tsx`) é feita só com primitivas do three.js
(caixas, cilindros, toros). Não há modelo externo nem textura baixada: o logo do monitor é
desenhado em um canvas 2D com a fonte do título.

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
2. Em `hero-scene.tsx`, carregar com `GLTFLoader` de `three/examples/jsm/loaders/GLTFLoader.js`
   (e `DRACOLoader` se usar Draco) e renderizar com `<primitive object={gltf.scene} />` no lugar
   de `<Mesa />` e `<Cadeira />`.
3. Manter os nomes dos nós `Monitor` (recebe a textura do logo e o clique) e `Cadeira` (gira).
4. Medir o Lighthouse mobile de novo; a referência atual está no PENDENCIAS.md.

Use apenas modelos com licença que permita uso no seu site, e não copie modelos de terceiros
sem permissão.
