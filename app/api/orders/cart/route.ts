// POST /api/orders/cart — prix et disponibilité à jour des articles du panier d'un
// site vendeur. Mêmes contrôles HTTP que la commande ; logique dans lib/orders/cart-check.ts.

import { NextResponse } from "next/server";
import { isDashboardHost } from "@/lib/dashboard-host";
import { env } from "@/lib/env";
import { readLimitedText } from "@/lib/http-body";
import { checkCart } from "@/lib/orders/cart-check";
import { checkOrderRequest } from "@/lib/orders/http";

export const runtime = "nodejs";

const MAX_BODY_BYTES = 5_000;

export async function POST(request: Request) {
  const host = request.headers.get("host");
  if (!host || isDashboardHost(host, env.DASHBOARD_HOST)) return new NextResponse(null, { status: 404 });
  const refused = checkOrderRequest({ host, origin: request.headers.get("origin"), contentType: request.headers.get("content-type") });
  if (refused) return NextResponse.json({ error: refused.error }, { status: refused.status });
  const read = await readLimitedText(request, MAX_BODY_BYTES);
  if (!read.ok) return NextResponse.json({ error: "Requête trop volumineuse" }, { status: 413 });
  let body: unknown;
  try {
    body = JSON.parse(read.text);
  } catch {
    return NextResponse.json({ error: "Requête invalide" }, { status: 400 });
  }
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || null;
  const result = await checkCart({ host, ip }, body);
  if (!result.ok) return NextResponse.json({ error: result.error }, { status: result.status });
  return NextResponse.json({ lines: result.lines }, { headers: { "Cache-Control": "no-store" } });
}
