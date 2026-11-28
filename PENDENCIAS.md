# Pendências (dependem do Murilo)

## Etapa 1
- [ ] **E-mail de contato correto.** Hoje está `murilo.valiat@gmail.com` (não foi alterado). Informar o certo.
- [ ] **Título do app da Apple ("Hoje").** O site instalado no iPhone abre direto em `/admin/hoje`, então parece proposital. Confirmar se fica.
- [ ] **Título do hero.** É dado do painel, não código: em `/admin/conteudo` → Perfil → Título, trocar "Analista de TI" por "Desenvolvedor Full Stack em formação · Analista de TI".
- [ ] **Botão "Código" do projeto atual.** Agora ele some quando não há URL. Para aparecer, preencher o repositório no painel (ex.: `github.com/Murilo-Valiati/portfolio-site`).
- [ ] **Níveis de idioma.** Os números antigos viraram texto automático (100 → "fluente", 5 e 20 → "básico"). Ajustar no painel para o texto desejado (ex.: "nativo", "básico, estudando").
- [ ] **Ícones PNG** (`src/app/apple-icon.png`, `public/icone-512.png`) ainda têm o verde antigo. Precisam ser refeitos com a paleta nova.
- [ ] **Descrição e tags do projeto "Portfólio"** ainda citam AWS; o site agora roda em VPS (Hostinger) com imagem no GHCR. A página `/servicos` também cita AWS na stack.

## Etapa 2
- [ ] **Revisar o projeto migrado** em `/admin/projetos`: o resumo e a solução ainda citam "AWS EC2" e a tag "AWS"; preencher problema, aprendizados e a URL do código.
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


## Etapa 4 (hero 3D)
- [x] **Corte de performance no celular: decidido manter o 3D em tudo** (27/11/2026). Lighthouse mobile local (mediana de 3): antes 100; com a cena 3D 89 (bloqueio de ~450 ms). Se quiser reverter, o corte é mostrar a ilustração estática em telas de toque (`aparelhoFraco` em `hero-3d.tsx`).
- [ ] **Modelos melhores (opcional):** ver `ASSETS.md`.
- [ ] O monitor da cena mostra o logo (sigla do perfil) e o clique leva à seção Projetos; as capas dos projetos em destaque não são mais usadas no hero.
