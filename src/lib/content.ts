import { promises as fs } from "fs";
import path from "path";

export interface Project {
  id: string;
  title: string;
  description: string;
  tags: string[];
  link: string;
  repo: string;
}

export interface Language {
  name: string;
  /** Nível em texto livre (ex.: "básico, estudando"). Dados antigos guardavam 0–100. */
  level: string;
}

export interface Experience {
  id: string;
  role: string;
  place: string;
  period: string;
  description: string;
}

export interface SiteContent {
  profile: {
    name: string;
    shortName: string;
    title: string;
    statusPill: string;
    bio: string;
    location: string;
    avatarInitials: string;
    avatarUrl: string | null;
  };
  skills: string[];
  experience: Experience[];
  projects: Project[];
  languages: Language[];
  contact: {
    email: string;
    linkedin: string;
    github: string;
    whatsapp: string;
  };
}

export const DEFAULT_CONTENT: SiteContent = {
  profile: {
    name: "Murilo Valiati",
    shortName: "MBV",
    title: "Desenvolvedor de Software",
    statusPill: "Aberto a novas oportunidades",
    bio: "Apaixonado por tecnologia e por transformar ideias em produtos digitais. Atuo com desenvolvimento web, sempre buscando aprender novas ferramentas e boas práticas para entregar soluções simples e eficientes.",
    location: "Brasil",
    avatarInitials: "MV",
    avatarUrl: null,
  },
  skills: [
    "JavaScript",
    "TypeScript",
    "React",
    "Next.js",
    "Node.js",
    "AWS",
    "Docker",
    "SQL",
  ],
  experience: [
    {
      id: "experiencia-1",
      role: "Cargo/função",
      place: "Empresa ou contexto",
      period: "0000 - Atual",
      description:
        "Descreva aqui suas principais responsabilidades e conquistas nessa posição.",
    },
  ],
  projects: [
    {
      id: "projeto-1",
      title: "Projeto Exemplo 1",
      description:
        "Descreva aqui o problema que o projeto resolve, as tecnologias usadas e seu papel no desenvolvimento.",
      tags: ["Next.js", "TypeScript"],
      link: "#",
      repo: "#",
    },
    {
      id: "projeto-2",
      title: "Projeto Exemplo 2",
      description:
        "Descreva aqui o problema que o projeto resolve, as tecnologias usadas e seu papel no desenvolvimento.",
      tags: ["React", "Node.js"],
      link: "#",
      repo: "#",
    },
    {
      id: "projeto-3",
      title: "Projeto Exemplo 3",
      description:
        "Descreva aqui o problema que o projeto resolve, as tecnologias usadas e seu papel no desenvolvimento.",
      tags: ["AWS", "Docker"],
      link: "#",
      repo: "#",
    },
  ],
  languages: [
    { name: "Português", level: "nativo" },
    { name: "Inglês", level: "básico, estudando" },
    { name: "Espanhol", level: "básico" },
  ],
  contact: {
    email: "murilo.valiat@gmail.com",
    linkedin: "https://www.linkedin.com/in/SEU-USUARIO",
    github: "https://github.com/Murilo-Valiati",
    whatsapp: "https://wa.me/55SEUNUMERO",
  },
};

const DATA_DIR = process.env.CONTENT_DATA_DIR || path.join(process.cwd(), ".data");
const CONTENT_FILE = path.join(DATA_DIR, "content.json");

async function ensureDataDir() {
  await fs.mkdir(DATA_DIR, { recursive: true });
}

const AJUSTE_2026_11 = "revamp-2026-11";

/**
 * Ajustes pedidos pelo dono que caem nos dados do painel, aplicados uma única
 * vez (marcados em `ajustes` no próprio arquivo). Cada um só age se o valor
 * ainda for o antigo, então nunca sobrescreve uma edição feita no painel.
 */
function aplicarAjustes(dados: Record<string, unknown>): boolean {
  const feitos = Array.isArray(dados.ajustes) ? (dados.ajustes as string[]) : [];
  if (feitos.includes(AJUSTE_2026_11)) return false;

  const perfil = dados.profile as { title?: string } | undefined;
  if (perfil && perfil.title?.trim() === "Analista de TI") {
    perfil.title = "Desenvolvedor Full Stack em formação · Analista de TI";
  }
  // O nível do português veio da antiga barra (100 → "fluente", automático).
  const idiomas = Array.isArray(dados.languages)
    ? (dados.languages as { name?: string; level?: unknown }[])
    : [];
  for (const idioma of idiomas) {
    const antigo = typeof idioma.level === "number" || idioma.level === "fluente";
    if (/portugu/i.test(idioma.name || "") && antigo) {
      idioma.level = "nativo";
    }
  }

  dados.ajustes = [...feitos, AJUSTE_2026_11];
  return true;
}

export async function getContent(): Promise<SiteContent> {
  try {
    const raw = await fs.readFile(CONTENT_FILE, "utf-8");
    const parsed = JSON.parse(raw);
    if (aplicarAjustes(parsed)) {
      await fs.writeFile(CONTENT_FILE, JSON.stringify(parsed, null, 2));
    }
    delete parsed.ajustes;
    const merged: SiteContent = {
      ...DEFAULT_CONTENT,
      ...parsed,
      profile: { ...DEFAULT_CONTENT.profile, ...parsed.profile },
      contact: { ...DEFAULT_CONTENT.contact, ...parsed.contact },
    };
    merged.languages = (merged.languages || []).map((l) => ({
      name: l.name,
      level: nivelIdioma(l.level),
    }));
    return merged;
  } catch {
    await ensureDataDir();
    await fs.writeFile(CONTENT_FILE, JSON.stringify(DEFAULT_CONTENT, null, 2));
    return DEFAULT_CONTENT;
  }
}

export async function saveContent(content: SiteContent): Promise<void> {
  await ensureDataDir();
  // O painel não conhece `ajustes`; preservá-lo evita reaplicar os ajustes.
  let ajustes: unknown;
  try {
    ajustes = JSON.parse(await fs.readFile(CONTENT_FILE, "utf-8")).ajustes;
  } catch {
    ajustes = undefined;
  }
  await fs.writeFile(
    CONTENT_FILE,
    JSON.stringify(Array.isArray(ajustes) ? { ...content, ajustes } : content, null, 2)
  );
}

/**
 * O nível de idioma já foi um número de 0 a 100 (barra de progresso). Agora é
 * texto livre; números antigos viram o rótulo equivalente na leitura, e o
 * painel passa a salvar texto.
 */
export function nivelIdioma(valor: unknown): string {
  if (typeof valor === "string") return valor;
  if (typeof valor !== "number" || Number.isNaN(valor)) return "";
  if (valor >= 95) return "fluente";
  if (valor >= 70) return "avançado";
  if (valor >= 40) return "intermediário";
  return "básico";
}

/** Link de projeto só existe se foi preenchido de verdade ("#" era o placeholder). */
export function temLink(valor: string | undefined | null): boolean {
  const limpo = (valor || "").trim();
  return limpo !== "" && limpo !== "#";
}

/**
 * Garante que um link digitado no painel vire URL absoluta.
 *
 * Sem isso, "www.linkedin.com/in/fulano" é tratado como caminho relativo e o
 * navegador cola no próprio domínio — virando murilovaliati.com.br/www.linkedin
 * .com/in/fulano. O painel aceita texto livre, então normalizar aqui é mais
 * confiável do que confiar em quem digita.
 */
export function urlExterna(valor: string): string {
  const limpo = valor.trim();
  if (!limpo) return "";
  if (/^(https?:|mailto:|tel:)/i.test(limpo)) return limpo;
  return `https://${limpo.replace(/^\/+/, "")}`;
}
