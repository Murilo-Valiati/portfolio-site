# Decisão: motor de IA do Guarda-roupa

**Estado:** proposta fechada por Claude Code e ChatGPT em 15/12/2026. **Aguarda aprovação do Murilo.**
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

1. **Termos do Gemini (apontados pelo ChatGPT, não verificados por mim):** (a) os resultados e links do "Grounding with Google Search" têm restrições para coleta automatizada e para alimentar crawler, então ele não serve como descobridor de URLs do Personal Shopper; (b) há uma cláusula sobre a API ser para desenvolvedores que constroem aplicações. Conferir os dois antes de declarar conformidade.
2. **Fotos reais só no plano pago.** No gratuito, o Google pode usar os dados para melhorar o produto. No pago, não usa para treino, mas pode reter por um tempo para segurança. Faturamento só com autorização explícita do Murilo.
3. **Modelo fixado** (ex.: `gemini-3.8-flash`), não `gemini-flash-latest`, para que qualidade e custo não mudem sozinhos.
4. **Limite de gasto real na aplicação**, não só alerta. Sem troca automática para provedor pago.
5. **Coletor comercial protegido** contra SSRF, redirecionamentos, respostas grandes demais e instruções maliciosas nas páginas.
6. **Logs sem prompts completos nem fotos pessoais.**
7. **Provedor configurável por funcionalidade**, atrás de uma interface única.
