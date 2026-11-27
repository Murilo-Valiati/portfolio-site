import { temLink, urlExterna } from "@/lib/content";
import { podeEmbutir } from "@/lib/embed";
import type { Projeto } from "@/lib/projects";

/** O que a home e a página de case precisam saber para desenhar um projeto. */
export interface ProjetoView {
  projeto: Projeto;
  /** URL da demo pronta para uso (vídeo/iframe); vazia se não houver. */
  demoUrl: string;
  embutivel: boolean;
  /** Link "Abrir em nova aba": nunca para demo com dados fictícios. */
  linkExterno: string;
  codigoUrl: string;
}

export async function montarView(projeto: Projeto): Promise<ProjetoView> {
  const temDemo = temLink(projeto.demoUrl);
  // Vídeo pode vir do próprio site (/api/uploads/…); o resto é sempre externo.
  const demoUrl = !temDemo
    ? ""
    : projeto.demoUrl.trim().startsWith("/")
      ? projeto.demoUrl.trim()
      : urlExterna(projeto.demoUrl);

  const navegavel =
    temDemo &&
    !projeto.dadosFicticios &&
    (projeto.demoTipo === "iframe" || projeto.demoTipo === "link");

  return {
    projeto,
    demoUrl,
    embutivel:
      projeto.demoTipo === "iframe" && navegavel ? await podeEmbutir(demoUrl) : false,
    linkExterno: navegavel ? demoUrl : "",
    codigoUrl:
      !projeto.dadosFicticios && temLink(projeto.codigoUrl)
        ? urlExterna(projeto.codigoUrl)
        : "",
  };
}
