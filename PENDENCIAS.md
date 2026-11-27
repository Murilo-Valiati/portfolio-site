# Pendências (dependem do Murilo)

## Etapa 1
- [ ] **E-mail de contato correto.** Hoje está `murilo.valiat@gmail.com` (não foi alterado). Informar o certo.
- [ ] **Título do app da Apple ("Hoje").** O site instalado no iPhone abre direto em `/admin/hoje`, então parece proposital. Confirmar se fica.
- [ ] **Título do hero.** É dado do painel, não código: em `/admin/conteudo` → Perfil → Título, trocar "Analista de TI" por "Desenvolvedor Full Stack em formação · Analista de TI".
- [ ] **Botão "Código" do projeto atual.** Agora ele some quando não há URL. Para aparecer, preencher o repositório no painel (ex.: `github.com/Murilo-Valiati/portfolio-site`).
- [ ] **Níveis de idioma.** Os números antigos viraram texto automático (100 → "fluente", 5 e 20 → "básico"). Ajustar no painel para o texto desejado (ex.: "nativo", "básico, estudando").
- [ ] **Ícones PNG** (`src/app/apple-icon.png`, `public/icone-512.png`) ainda têm o verde antigo. Precisam ser refeitos com a paleta nova.
- [ ] **Descrição e tags do projeto "Portfólio"** ainda citam AWS; o site agora roda em VPS (Hostinger) com imagem no GHCR. A página `/servicos` também cita AWS na stack.

## Etapas 3 e 4 (adiantando)
- [ ] Vídeo do Pipeline de Notas e vídeo/screenshots do Portal AVF com dados fictícios.
- [ ] Textos finais dos cases (os iniciais entram como rascunho).

## Etapa 2
- [ ] **Revisar o projeto migrado** em `/admin/projetos`: o resumo e a solução ainda citam "AWS EC2" e a tag "AWS"; preencher problema, aprendizados e a URL do código.
- [ ] **Upload aceita só imagem** (JPG, PNG, WEBP, GIF até 5 MB). Vídeo de demo fica para a Etapa 3: decidir entre ampliar o upload ou hospedar o vídeo fora e colar a URL.
