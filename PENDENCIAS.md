# Pendências (dependem do Murilo)

## Etapa 1
- [ ] **E-mail de contato correto.** Hoje está `murilo.valiat@gmail.com` (não foi alterado). Informar o certo.
- [ ] **Título do app da Apple ("Hoje").** O site instalado no iPhone abre direto em `/admin/hoje`, então parece proposital. Confirmar se fica.
- [x] **Título do hero:** trocado para "Desenvolvedor Full Stack em formação · Analista de TI" por um ajuste automático que roda uma vez (28/11/2026). Pode ser editado no painel normalmente.
- [x] **Botão "Código" do Portfólio:** o repositório já está preenchido e o botão aparece.
- [ ] **Níveis de idioma.** Português virou "nativo" (28/11/2026). Inglês e espanhol estão como "básico"; se quiser outro texto (ex.: "básico, estudando"), ajustar em `/admin/conteudo`.
- [x] **Ícones PNG** refeitos na paleta nova (28/11/2026). No iPhone, o ícone já instalado só muda ao remover e adicionar o site de novo à tela de início.
- [x] **AWS fora do site:** o projeto Portfólio e a stack do `/servicos` agora dizem VPS (28/11/2026).

## Etapa 2
- [ ] **Revisar o projeto migrado** em `/admin/projetos`: AWS já saiu e a URL do código está preenchida; falta escrever problema e aprendizados.
- [ ] **Upload aceita só imagem** (JPG, PNG, WEBP, GIF até 5 MB). Vídeo de demo fica para a Etapa 3: decidir entre ampliar o upload ou hospedar o vídeo fora e colar a URL.

## Etapa 3
Os quatro projetos novos entram como **rascunho** (não aparecem no site). Para revisar: `/admin/projetos` → Editar; logado, a página `/projetos/<slug>` mostra o rascunho.

- [ ] **Capas.** Sem capa, o card mostra só o título sobre um fundo liso. Enviar uma imagem por projeto (ela também vira a imagem de compartilhamento/Open Graph).
- [ ] **Brasa:** escrever problema, solução e aprendizados; conferir a stack.
- [ ] **Plasma Studio 3D:** informar a stack usada e escrever os textos do case. Confirmar com o cliente se pode ser exibido no portfólio.
- [ ] **Pipeline de Notas:** gravar o vídeo de demonstração. O upload do site só aceita imagem, então hospede o vídeo (MP4) em outro lugar e cole a URL em "URL da demo"; enquanto estiver vazio, aparece "vídeo em breve". Escrever problema e aprendizados.
- [ ] **Portal AVF:** enviar screenshots **com dados fictícios** na galeria; informar a stack e escrever os textos. O sistema marca "demo com dados fictícios" e recusa link, iframe e URL de código para ele.
- [ ] **Portfólio:** a descrição foi atualizada automaticamente (saiu AWS, entrou VPS) e o repositório foi preenchido. Revisar o texto.
- [ ] Marcar **Publicado** em cada projeto quando o texto estiver pronto.


## Infra
- [ ] **Apagar os segredos antigos da AWS/EC2 no GitHub** (`AWS_*`, `EC2_*`, `ECR_REPOSITORY`): o deploy usa só o `GITHUB_TOKEN`. Em github.com/Murilo-Valiati/portfolio-site → Settings → Secrets and variables → Actions.

## Etapa 4 (hero 3D)
- [ ] **Modelos melhores (opcional):** ver `ASSETS.md`.
- [ ] O monitor da cena clicado leva à seção Projetos; as capas dos projetos em destaque não são mais usadas no hero.

## Redesign do hero: estúdio 3D (28/11/2026)
- [x] **Celular mostra a imagem parada** (decidido em 28/11/2026). Com o estúdio 3D o Lighthouse mobile ia de 93 para 72; com a imagem, 100. Em telas de toque a Hero mostra `public/hero/estudio-{claro,escuro}.webp`, capturas da própria cena. Para reverter, tirar `(pointer: coarse)` de `usaImagem()` em `hero-3d.tsx` e a regra `@media (pointer: coarse)` de `.hero-parado` no `globals.css`.
- [ ] **Desktop: Lighthouse 78** (antes 100), por criar o contexto WebGL e compilar os shaders logo após o carregamento. Medido em Chrome headless, com GPU emulada na CPU; num computador com placa de vídeo o custo real é menor.
- [ ] **Mudou a cena? Gere as imagens de novo:** `npm run build && npm run start`, depois `node scripts/capturar-hero.mjs http://localhost:3000`.
- [ ] **Medições anteriores eram otimistas:** o Chrome de teste herdava o "reduzir movimento" do Windows e media a cena parada. O `lh.sh` agora força `--force-prefers-no-reduced-motion`.
- [ ] **Windows com "reduzir movimento" ligado:** neste computador a cena aparece sem animação. Para ver as animações: Configurações → Acessibilidade → Efeitos visuais → Efeitos de animação.
- [ ] **Docker local:** o Docker Desktop abriu com erro e não subiu o motor; o build de produção no Docker roda no GitHub Actions a cada publicação.
