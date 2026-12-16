import { NextResponse } from "next/server";
import { estadoIA } from "@/lib/guarda-roupa/ia/motor";
import { SEM_CACHE } from "../../_resposta";

export async function GET() {
  return NextResponse.json(await estadoIA(), { headers: SEM_CACHE });
}
