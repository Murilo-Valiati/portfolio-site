import { NextResponse } from "next/server";
import { ErroGuardaRoupa } from "@/lib/guarda-roupa/dados";

// Autenticação: tudo sob /api/admin passa pelo src/proxy.ts.
export const SEM_CACHE = { "Cache-Control": "private, no-store" };

export function erro(err: unknown): NextResponse {
  if (err instanceof ErroGuardaRoupa) {
    return NextResponse.json({ error: err.message }, { status: err.status, headers: SEM_CACHE });
  }
  throw err;
}

export async function corpo(req: Request): Promise<Record<string, unknown>> {
  const j = await req.json().catch(() => null);
  return j && typeof j === "object" && !Array.isArray(j) ? (j as Record<string, unknown>) : {};
}
