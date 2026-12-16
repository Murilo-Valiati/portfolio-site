# Guarda-roupa: proposta de integração (15/12/2026)

> **Estado em 15/12/2026:** a fase 1a está implementada: perfil com histórico de medidas, acervo, ficha da peça, fotos privadas, compras agrupadas, importar, exportar e apagar. A IA (fase 1b em diante) ainda não está ligada. A decisão de motor está em `DECISAO-MOTOR.md` (substitui o que esta proposta diz sobre motores).

Proposta para o módulo Guarda-roupa com o Personal Shopper. Nada foi implementado ainda. As marcas [Certeza], [Provável] e [Chute] seguem a mesma regra pedida para o consultor.

## 0. Resumo das decisões

| Tema | Decisão proposta | Por quê |
|---|---|---|
| Onde fica | `/admin/guarda-roupa`, um cartão no Painel. Não entra no menu público. | Tudo em `/admin` já exige login no `proxy.ts`. O módulo fica privado sem código novo de segurança. |
| Dados | Arquivos JSON no volume `/data`, pelo `json-store` (trava + gravação atômica), como o resto do site | Algumas centenas de peças cabem com folga. Banco de dados agora seria tecnologia desnecessária. |
| Fotos | Pasta **privada** nova (`/data/guarda-roupa/fotos`), servida só com login | A rota atual `/api/uploads/*` é **pública** e com cache de 1 ano. Não pode ser reaproveitada. |
| Tratamento de foto | No próprio celular, antes de enviar: reduz o tamanho, converte para WebP e apaga os metadados (GPS) | O servidor não precisa de biblioteca de imagem. O upload pelo 4G fica leve. |
| Remoção de fundo | Fase 1b, também no navegador, opcional por foto | Não manda foto para terceiro e não tem custo. Há uma questão de licença (seção 4). |
| IA principal | Gemini, que o site já usa. Recomendado: **conta paga** do Gemini. | Um só provedor cobre foto, JSON, ferramentas e pesquisa na web com fontes citadas. |
| ChatGPT Plus | **Não viável agora** (seção 5.3). Fica uma porta pronta para entrar depois. | Programa em teste restrito, sem regra clara para um site pessoal hospedado. |
| Troca de provedor | Uma camada `lib/guarda-roupa/ia/` com interface única | Trocar de IA vira trocar um adaptador, não o sistema. |

## 1. Estrutura do módulo

```
src/app/admin/guarda-roupa/
  page.tsx                 Acervo (grade de fotos, filtros, busca)
  nova/page.tsx            Cadastro pela câmera (foto da peça + etiqueta)
  peca/[id]/page.tsx       Ficha da peça (edição, histórico de uso, custo por uso)
  looks/page.tsx           Looks salvos
  looks/montar/page.tsx    Montador visual
  consultor/page.tsx       Conversa com o consultor
  shopper/page.tsx         Personal Shopper (pesquisa, resultados, comparação)
  desejos/page.tsx         Lista de desejos e acompanhamento de preço
  orcamento/page.tsx       Orçamento, compras e gastos
  agenda/page.tsx          Ocasiões e looks usados (fase 4)
  perfil/page.tsx          Medidas (com histórico), preferências, fotos pessoais
  ajustes/page.tsx         IA: provedor, modelos, consumo, limites, ferramentas; exportar e apagar dados
src/app/api/admin/guarda-roupa/...   API (já protegida pelo proxy)
src/lib/guarda-roupa/
  dados.ts                 Leitura e gravação dos JSON
  fotos.ts                 Pasta privada, nomes aleatórios, validação
  ia/                      Interface + adaptadores (gemini, claude-assinatura, openai...)
  ferramentas.ts           As ferramentas que o consultor pode chamar
  lojas.ts                 Leitura de páginas oficiais de produto (dados estruturados)
```

**Navegação no iPhone:** barra inferior fixa com cinco itens: Acervo, Looks, Consultor, Shopper e Mais. Em "Mais" ficam Desejos, Orçamento, Agenda, Perfil e Ajustes. O cadastro abre direto pela câmera, num botão "+" no Acervo.

**Visual:** usa as cores e a fonte de títulos do site, nos dois temas, com a foto em primeiro plano. A grade não tem bordas e o espaço é generoso. Texto aparece só onde decide alguma coisa. O padrão é o de catálogo, não de painel administrativo: sem cartões com borda, sem gráficos enfeitando.

## 2. Páginas e funcionalidades por área

- **Acervo**
  - Grade de fotos (recortadas quando houver).
  - Filtros: categoria, cor, formalidade, ocasião, clima, favoritas e arquivadas.
  - Busca por texto.
  - Arquivar esconde a peça das sugestões, mas mantém o histórico.
- **Cadastro inteligente**
  1. Foto da peça e, opcionalmente, da etiqueta.
  2. A IA sugere os campos.
  3. Uma tela de revisão marca cada campo sugerido.
  4. Você confirma, edita ou apaga.
  5. Só então a peça é salva.
- **Montador de looks**
  - Encaixes: parte de cima, parte de baixo, calçado, cinto, relógio, sobreposição e acessórios.
  - Toque num encaixe para trocar a peça.
  - A composição fica num layout fixo de catálogo, com as fotos recortadas.
  - Peças ainda não compradas aparecem com o selo "não comprada" e nunca contam no inventário.
- **Consultor**
  - Conversa com acesso, por ferramentas (seção 5.4), a perfil, acervo, looks, orçamento, agenda e clima.
  - Fotos pessoais só entram se você marcar a foto como autorizada para a IA.
- **Personal Shopper:** pedido em linguagem natural. O fluxo:
  1. Lê o perfil e o acervo.
  2. Aponta lacunas e redundâncias.
  3. Pesquisa.
  4. Lê a página oficial de cada produto.
  5. Compara e recomenda com justificativa.
  O resultado vem em grade, e cada card mostra a data e a hora da última verificação.
- **Desejos e orçamento**
  - Prioridade e categoria de cada item: necessária, desejada ou redundante.
  - Orçamento por período ou objetivo (ex.: "guarda-roupa base", "casamento").
  - Gasto por categoria e por loja; custo por uso.
- **Agenda (fase 4):** ocasião, data, hora, local, formalidade e look planejado, mais o registro do que foi vestido de fato.
- **Ajustes:** provedor e modelo por tarefa, estado da conexão, consumo do mês, limite de gasto, histórico de pesquisas e ferramentas ligadas. Exportar tudo em ZIP e apagar tudo.

## 3. Modelo de dados

Arquivos em `/data/guarda-roupa/`. Todo campo que a IA pode inferir guarda a **origem**:

```ts
type Origem = "eu" | "etiqueta" | "ia" | "loja";   // "ia" = sugestão ainda não confirmada
interface Campo<T> { valor: T | null; origem: Origem; fonte?: string } // fonte: URL ou foto

interface Perfil {
  dados: { sexo; idade; alturaCm; pesoKg; cidade; estrutura; caimento: string };
  medidas: { data: string; peitoCm; cinturaUmbigoCm; quadrilCm; peCinturaCm;
             cinturaOmbroCm; peCm; calcado: string }[];   // histórico: cada alteração é uma entrada nova
  estilos: string[]; cores: string[]; evitar: string[];
  tamanhosPorMarca: { marca; modelagem; peca; tamanho; observacao }[]; // nunca universal
  fotos: { id; arquivo; autorizadaParaIA: boolean; data }[];
}

interface Peca {
  id; nome: Campo<string>; categoria: Campo<Categoria>; subcategoria: Campo<string>;
  marca: Campo<string>; modelo: Campo<string>; referencia: Campo<string>;
  corPrincipal: Campo<string>; corSecundaria: Campo<string>; tamanho: Campo<string>;
  medidasReais: Campo<Record<string, number>>; composicao: Campo<string>;
  modelagem: Campo<string>; formalidade: Campo<1|2|3|4|5>; ocasioes: Campo<string[]>;
  clima: Campo<"calor"|"meia-estacao"|"frio"|"qualquer">; conservacao: Campo<string>;
  cuidados: Campo<string>; observacaoCaimento: string; avaliacao: 1|2|3|4|5|null;
  fotos: { id; arquivo; recorte?: string; tipo: "peca"|"etiqueta" }[];
  compraId: string | null; precoProprio: number | null;   // null quando a compra foi agrupada
  favorita: boolean; arquivada: boolean; criadaEm; atualizadaEm;
}

interface Compra {             // resolve compras agrupadas sem ratear
  id; data; loja; total: number; link?: string;
  itens: string[];             // ids das peças; preço de cada uma só se você souber
}

interface Look { id; nome; pecas: { encaixe; pecaId?; candidatoId? }[]; estilo; ocasioes;
  favorito; origem: "eu"|"ia"; explicacao?: string; alertas?: string[]; criadoEm }

interface Uso { id; data; pecas: string[]; lookId?; eventoId? }        // base de frequência e custo por uso
interface Evento { id; data; hora?; local?; ocasiao; formalidade; observacoes; lookId? }
interface Orcamento { id; nome; inicio; fim?; valor; objetivo? }

interface Candidato {          // produto de loja: NUNCA vira peça sem você marcar "comprei"
  id; url; loja; vendedor?; nome; marca?; imagemUrl?: string;
  verificacoes: { em: string; precoOriginal?; precoPromocional?; disponivel?: boolean|null;
                  tamanhos?: Record<string, boolean|null>; nota?; avaliacoes?; fonte: "json-ld"|"api"|"pagina" }[];
  composicao?: Campo<string>; prioridade?; status: "pesquisado"|"desejado"|"descartado"|"comprado";
}

interface ConsultaIA { id; em; tarefa; provedor; modelo; tokensEntrada; tokensSaida;
  pesquisas: number; custoEstimadoUSD: number | null }
```

**Custo por uso:** é o preço pago dividido pelos usos. Peça de compra agrupada sem preço individual mostra "preço desconhecido", sem rateio. A estatística soma só o que é conhecido e diz quanto ficou de fora.

**Inventário inicial e perfil:** não ficam no código nem neste repositório, que é público. Ficam num arquivo local, fora do Git (`murilovaliati/guarda-roupa-privado/cadastro-inicial.json`), e são importados pela tela Ajustes → Importar. As peças entram como rascunho "a confirmar". Compras agrupadas (vários itens, um total só) entram como uma **Compra**, sem ratear o valor entre as peças.

## 4. Fotos: armazenamento e processamento

- **Upload:** `<input type="file" accept="image/*" capture="environment">` abre a câmera do iPhone. Um canvas no navegador faz três coisas antes do envio:
  - reduz o lado maior para 1600 px;
  - converte para WebP;
  - re-codifica a imagem, o que **apaga o EXIF**, inclusive a localização GPS.
  Uma foto de 3 a 5 MB vira algo como 200 a 400 KB [Provável].
- **Servidor:**
  - Valida o tipo e o tamanho (limite de 5 MB, igual ao upload atual).
  - Grava com um nome aleatório na pasta privada.
  - Serve só com sessão válida e `Cache-Control: private, no-store`.
  - Fotos pessoais ficam numa subpasta separada, para a exportação e a exclusão serem fáceis.
- **Remoção de fundo:** a candidata é a biblioteca `@imgly/background-removal`, que roda no navegador.
  - Baixa um modelo de dezenas de MB no primeiro uso [Provável], depois fica em cache.
  - Custo zero e privacidade total.
  - **Licença AGPL** [Certeza sobre a licença; o impacto exato é com você]. Como o repositório do site já é público, a obrigação de abrir o código praticamente já está cumprida. Mesmo assim, é uma decisão sua.
  - Alternativa sem AGPL: a mesma ideia com um modelo de segmentação de licença permissiva, com mais trabalho e a qualidade a testar.
  - Alternativa paga: uma API de recorte, que manda a foto para terceiro. Não recomendo.
  - O original sempre fica guardado; o recorte é uma cópia.
- **Espaço:** 300 peças × 3 fotos × cerca de 0,5 MB, somando os recortes em PNG, dá menos de 0,5 GB [Provável].
- **Backup:** o volume `/data` precisa de backup no VPS. Na EC2 havia um cron diário. **Não sei se existe no VPS.** Isso deve ser conferido pela sessão da AVF antes da fase 1 ir para produção.

## 5. Estratégia de IA

### 5.1 Uma interface, vários provedores

```ts
interface ProvedorIA {
  classificarFoto(fotos, contexto): Promise<SugestaoPeca>;          // JSON com esquema fixo
  conversar(mensagens, ferramentas, opcoes): AsyncIterable<Evento>;  // streaming + chamadas de ferramenta
  pesquisarWeb?(pedido): Promise<{ texto; fontes: { url; titulo }[] }>;
  gerarImagem?(...): Promise<...>;                                   // só na fase 5
}
```

Cada tarefa escolhe provedor e modelo em `ajustes`. Exemplo: classificação no modelo mais barato; consultor e shopper no mais capaz.

### 5.2 Provedores avaliados

| Provedor | Situação | Fotos | Pesquisa na web | Custo | Observação |
|---|---|---|---|---|---|
| **Gemini API** (já no site) | Pronto | Sim | Sim, com fontes citadas ("grounding") | Por uso (5.5) | **Recomendado.** Conferir se a chave atual é gratuita ou paga: no plano gratuito, o Google pode usar o conteúdo enviado para melhorar produtos [Provável; confirmar na página de preços]. Para fotos do seu corpo, use o plano pago. |
| **Claude pela sua assinatura** (já no site, só no Assistente) | Pronto para texto | A testar | A testar | Já incluído na assinatura | Bom reserva para a conversa do consultor. Uso pessoal. Não recomendo para fotos antes de testar. |
| **ChatGPT Plus (Sign in with ChatGPT)** | Indisponível agora | — | — | — | Ver 5.3 |
| **OpenAI API** | Exige conta paga separada da assinatura Plus | Sim | Sim (US$ 10 por mil chamadas + tokens) [Certeza, página de preços] | Por uso | Alternativa oficial se quiser modelos OpenAI |
| **OpenRouter** | Uma chave para vários modelos | Depende do modelo | Depende | Por uso + taxa da plataforma | A privacidade depende do provedor por trás. Só faz sentido se quiser alternar muito de modelo. |

### 5.3 ChatGPT Plus: resultado da verificação

Li a documentação oficial em 15/12/2026: `developers.openai.com/siwc/` (visão geral, quickstart, pedido de client ID, uso do plano, limitações da prévia, login, modelos).

- **Login com a conta ChatGPT ≠ usar a franquia do Plus.** [Certeza]
  - O login só identifica a pessoa e não dá acesso a conversas nem à API.
  - O uso do plano é uma permissão **à parte**, pedida no consentimento (`resource.invoke chatgpt.tokens.use.direct`). Só funciona pela Responses API.
- **Elegibilidade:**
  - O login está "disponível a parceiros comerciais selecionados, em teste limitado", com lista de espera. [Certeza]
  - O uso do plano é documentado para apps **de código aberto e hospedados localmente**. Para app "pago ou hospedado remotamente", a orientação é preencher o formulário de interesse. [Certeza]
  - Um site pessoal num VPS é hospedado remotamente. A documentação não trata do caso de um site de uma pessoa só. [Provável que não seja aceito sem aprovação]
- **Status:** prévia. Não achei declaração de disponibilidade geral. [Certeza]
- **O que funciona pelo plano:**
  - texto e imagem de entrada, quando o modelo aceita;
  - pesquisa na web, "sujeita à política do modelo e da conta".
- **O que não funciona:** geração de imagem, arquivos, Code Interpreter, conectores. [Certeza]
- **Limites de uso e de taxa:** **não documentados** nas páginas lidas.
- **Conclusão:** **não dá para integrar agora** por um caminho oficial. O que fazer:
  1. Se quiser, preencha o formulário de interesse da OpenAI.
  2. A interface 5.1 já deixa a porta para um adaptador "chatgpt" com o fluxo oficial (PKCE, consentimento, tokens guardados com permissão restrita).
  3. Nada de cookies, senhas, tokens copiados ou automação da interface do ChatGPT.

### 5.4 Ferramentas do consultor (chamadas de função, com permissão mínima)

| Ferramenta | Faz | Grava algo? |
|---|---|---|
| `ler_perfil` | Medidas atuais, preferências, tamanhos por marca | Não |
| `buscar_pecas` | Busca no acervo com filtros | Não |
| `pecas_semelhantes` | Peças com a mesma função (categoria, cor, formalidade) | Não |
| `montar_look` | Propõe um look com peças do acervo e explica | Não, só propõe |
| `salvar_look` | Salva um look proposto | Sim, **só após o seu toque em "Salvar"** |
| `ler_orcamento` | Gasto e saldo do período | Não |
| `pesquisar_produtos` | Pesquisa web com fontes | Não |
| `verificar_produto` | Lê a página oficial (dados estruturados) e devolve preço, estoque e data | Não |
| `comparar_produtos` | Tabela comparativa a partir das verificações | Não |
| `adicionar_desejo` | Coloca um candidato na lista de desejos | Sim, com confirmação |
| `registrar_compra` | Transforma um candidato em peça + compra | Sim, **sempre com confirmação na tela** |
| `ler_agenda_clima` | Eventos do módulo + previsão de Palmas (Open-Meteo, que o site já usa) | Não |

As ferramentas que gravam nunca executam direto: devolvem uma proposta, e a tela pede a confirmação. Nenhuma ferramenta faz pagamento ou compra.

**Regras do consultor no prompt de sistema:**
- Começar pelo ponto fraco.
- Não elogiar por reflexo.
- Não mudar de posição sem informação nova.
- Classificar as conclusões como [Certeza], [Provável] ou [Chute].
- Preferência sua não é regra de moda.
- Considerar o calor de Palmas.
- Não recomendar compra desnecessária.
- Dizer quando a foto não permite avaliar.

Duas regras são garantidas em **código**, não só no prompt:
- Preço, estoque e composição de loja só aparecem se vierem de `verificar_produto`, com URL e horário. O texto livre da IA não preenche esses campos.
- Campo de peça com origem "ia" aparece marcado até você confirmar.

### 5.5 Personal Shopper: como pesquisar de forma legítima

1. **Descoberta:** pesquisa na web do provedor (grounding do Gemini). Ela devolve as URLs de origem, e só produtos com URL real seguem adiante.
2. **Verificação:**
   - O servidor abre a **página oficial** do produto e lê os dados estruturados que a loja publica para buscadores (schema.org `Product`/`Offer`: nome, imagem, preço, disponibilidade).
   - Respeita o `robots.txt`, com poucas requisições e identificação honesta.
   - Hering, Renner e Riachuelo provavelmente publicam esses dados [Provável; testar uma por uma].
   - A Zara costuma bloquear acesso automatizado [Provável]. Nesse caso, o card mostra só o link e "não verificado". Não há tentativa de contornar o bloqueio.
3. **Marketplaces:**
   - A **Shopee Brasil** tem uma API oficial de afiliados, que exige cadastro e aprovação [Provável, segundo fontes de terceiros]. Ela devolve título, imagem e preço, mas não a descrição completa.
   - Para o **AliExpress**, não achei uma API pública atual de busca para quem não é afiliado [Provável].
   - Sem API aprovada, esses produtos ficam como "encontrado pela pesquisa, não verificado".
4. **Lojas físicas de Palmas:** não há fonte confiável de estoque. A IA pode listar lojas e endereços com fonte, mas **nunca afirmar disponibilidade**.
5. **Imagens:** só a imagem oficial publicada pela loja. Sem imagem: "imagem não disponível". Nunca imagem gerada.
6. **Cupons:** só com fonte verificável (página da loja). Do contrário, não aparecem.
7. **Acompanhamento de preço (fase 3+):** verificação diária dos itens da lista de desejos, no mesmo esquema de `setInterval` da agenda, com limite de requisições. Aviso pelo Pushover que o site já tem, em queda de preço ou volta do tamanho.

## 6. Custos operacionais

Estimativas [Provável]. Os preços são da página oficial do Gemini consultada em 15/12/2026 e mudam com frequência.

| Item | Referência | Estimativa |
|---|---|---|
| Gemini 3.8 Flash | US$ 0,75 / US$ 3,75 por milhão de tokens (entrada / saída) até 31/12/2026; **US$ 1,50 / US$ 7,50 a partir de 01/01/2027** | — |
| Pesquisa com Google (grounding, Gemini 3+) | 5.000 pesquisas grátis por mês; depois, US$ 14 por mil | Uso pessoal fica na faixa grátis |
| Classificar 1 peça (foto + etiqueta) | ~3 mil tokens de entrada + ~600 de saída | ~US$ 0,01 → 300 peças ≈ US$ 3, uma vez |
| 1 mensagem do consultor (com resumo do acervo) | ~15 mil + ~1 mil tokens | ~US$ 0,03 → 150 por mês ≈ US$ 4,50 |
| 1 pesquisa do shopper | 3 a 5 pesquisas + ~30 mil tokens | ~US$ 0,05 → 40 por mês ≈ US$ 2 |
| Remoção de fundo no navegador | — | US$ 0 |
| Armazenamento | Disco do VPS | US$ 0 adicional |

**Total típico: US$ 5 a 10 por mês** depois do cadastro inicial [Provável]. Os Ajustes terão um **teto mensal**: ao chegar nele, a IA para e avisa. O alias atual `gemini-flash-latest` pode mudar de modelo e de preço sozinho; o módulo usará um modelo fixo, trocado de propósito.

O provador virtual (fase 5) usa um modelo de geração de imagem, com custo bem maior por imagem. Será orçado quando chegar a vez dele.

## 7. Riscos

**Privacidade**
- Fotos do corpo vão para o provedor de IA. Por isso as fotos pessoais têm uma chave "autorizada para IA" por foto, e o plano gratuito do Gemini fica fora. A retenção no plano pago segue os termos do Google, a confirmar na página de termos antes da fase 2.
- **Repositório público:** nenhum dado do módulo vai para o Git, porque tudo fica em `/data`. A exportação gera um ZIP baixado por você.
- Os metadados GPS das fotos do iPhone são apagados no celular, antes do envio.
- A rota pública `/api/uploads` não será usada pelo módulo.

**Técnicos**
- **IA inventando dados comerciais:** bloqueado em código (5.4).
- **Lojas mudando o site ou bloqueando:** o card cai para "não verificado". Não há contorno.
- **Bajulação ou mudança de opinião por insistência:** prompt + exemplos de teste fixos, rodados quando o prompt mudar.
- **Custo descontrolado:** teto mensal e registro de cada consulta (`ConsultaIA`).
- **Backup do `/data` no VPS:** a confirmar (seção 4).
- **Peso das páginas:** o modelo de recorte é carregado só na tela de cadastro e só quando você pedir.
- **Licença AGPL** da biblioteca de recorte (seção 4).

## 8. Plano por etapas

| Fase | Entrega | Pronto quando |
|---|---|---|
| **1a** | Perfil com histórico de medidas; acervo com filtros, busca, favoritas e arquivamento; ficha da peça; upload privado pela câmera; compras agrupadas; inventário inicial como rascunho; exportar e apagar; cartão no Painel | Você cadastra as 6 peças com fotos pelo iPhone |
| **1b** | Cadastro inteligente (foto + etiqueta → sugestões marcadas → revisão); remoção de fundo opcional; camada `ia/` com o adaptador Gemini; Ajustes com consumo e teto | Uma etiqueta real é lida e nenhum campo que ela não mostra é preenchido |
| **2** | Montador de looks; looks salvos; consultor com ferramentas de leitura; avaliação de foto | O consultor monta looks só com peças reais e explica os problemas |
| **3** | Personal Shopper (pesquisa → verificação → catálogo → compatibilidade → comparação); desejos; orçamento; redundâncias e lacunas; peça candidata no montador | Uma pesquisa real devolve só produtos verificados ou marcados como não verificados |
| **4** | Agenda de ocasiões; registro de uso; estatísticas úteis; sugestão por ocasião e clima; acompanhamento de preço com Pushover | O custo por uso e as peças paradas aparecem com dados reais |
| **5** | Provador virtual (simulação rotulada); integrações extras (ChatGPT, se aprovado; Shopee, se aprovada) | — |

## 9. Decisões que dependem de você

1. **Conta paga do Gemini:** a chave atual está no plano gratuito ou no pago? Para mandar fotos suas, recomendo o pago (cobrança por uso, na ordem de US$ 5 a 10 por mês).
2. **Remoção de fundo com biblioteca AGPL:** aceitar, buscar outra ou deixar sem recorte.
3. **ChatGPT:** quer preencher o formulário de interesse da OpenAI? Não bloqueia nada.
4. **Shopee afiliados:** quer pedir acesso à API? Também não bloqueia.
5. **Começar pela fase 1a?**
