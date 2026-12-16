# Decisão: motor de IA do Guarda-roupa

**Estado:** aprovada pelo Murilo em 15/12/2026 (proposta fechada por Claude Code e ChatGPT).
Este registro substitui as recomendações de motor em `PROPOSTA.md` e as conclusões provisórias de `MOTORES-IA.md` (os testes e as evidências continuam lá, seções 6 e 7).

## Decisão

| Funcionalidade | Motor |
|---|---|
| Cadastro por foto e leitura de etiqueta | Gemini Flash |
| Consultoria de estilo e montagem de looks | Gemini Flash |
| Avaliação de compra | Gemini Flash + dados comerciais verificados pelo backend |
| Descoberta de produtos (Personal Shopper) | Serviço de pesquisa independente que permita esse uso (a escolher) |
| Verificação de preço e estoque | Backend, na página da loja (JSON-LD e outros dados), respeitando as condições de acesso |
| Provador virtual | Provedor especializado, fase futura |
| Codex CLI | Só experimental, no PC. Não vai para o VPS |
| Sign in with ChatGPT | Desligado até a OpenAI confirmar elegibilidade |

## Por quê

- Na análise, Gemini e Codex empataram em qualidade e latência nos testes com dados fictícios. O Gemini usou de 4 a 15 vezes menos tokens de entrada, não tem ferramentas locais (não alcança arquivos, variáveis ou credenciais) e é usado por API, que é o caminho oficial.
- O Codex funcionou, mas exige isolamento de agente (shell, escrita, MCP, `auth.json`) e não tem autorização clara para servir de motor do site pela assinatura Plus.
- A pesquisa comercial é separada da análise para que a IA que vê dados pessoais nunca navegue na web, e para que preço e estoque venham da loja, não do texto do modelo.

## Condições antes de ligar

1. **Termos do Gemini (conferidos em 15/12/2026, versão vigente desde 23/03/2026):**
   - A API é "for developers building with Google AI models for professional or business purposes" e "not for consumer use". O texto não trata de quem constrói um app pessoal para uso próprio. O site já usa o Gemini para a agenda; o Guarda-roupa segue o mesmo enquadramento (desenvolvedor usando no próprio software). Ponto em aberto, não confirmado pelo Google.
   - Idade mínima de 18 anos.
   - "Grounding with Google Search": proibido coletar links por meios automáticos, montar índice ou base de dados e usar para crawling ou scraping. **Não será usado para o Personal Shopper.** Quando usado, os dados ficam 30 dias no Google.
2. **Fotos reais só no plano pago.** No gratuito, o Google usa o conteúdo para melhorar produtos e revisores humanos podem lê-lo. No pago (projeto do Cloud com faturamento ativo), não usa para melhorar produtos; guarda por tempo limitado só para detectar abuso, sem prazo informado. Faturamento só com autorização explícita do Murilo.
3. **Modelo fixado** (ex.: `gemini-3.8-flash`), não `gemini-flash-latest`, para que qualidade e custo não mudem sozinhos.
4. **Limite de gasto real na aplicação**, não só alerta. Sem troca automática para provedor pago.
5. **Coletor comercial protegido** contra SSRF, redirecionamentos, respostas grandes demais e instruções maliciosas nas páginas.
6. **Logs sem prompts completos nem fotos pessoais.**
7. **Provedor configurável por funcionalidade**, atrás de uma interface única.
