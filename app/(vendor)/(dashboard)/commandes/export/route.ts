// GET /commandes/export — commandes filtrées au format CSV (Excel), hôte vendeur seulement.

import { auth } from "@/lib/auth";
import { isDashboardHost } from "@/lib/dashboard-host";
import { env } from "@/lib/env";
import { exportOrderBatches } from "@/lib/orders/manage";
import { algiersDay, CSV_BOM_AND_HEADER, csvLines } from "@/lib/orders/status";
import { parseOrderFilters } from "../filters";

export const runtime = "nodejs";

export async function GET(request: Request) {
  if (!isDashboardHost(request.headers.get("host"), env.DASHBOARD_HOST)) return new Response(null, { status: 404 });
  const session = await auth();
  if (!session?.user) return new Response(null, { status: 401 });

  const params = Object.fromEntries(new URL(request.url).searchParams);
  const batches = exportOrderBatches(session.user.id, parseOrderFilters(params));
  const day = algiersDay(new Date());

  // Envoi par lots : toutes les commandes, sans les charger d'un coup en mémoire.
  const encoder = new TextEncoder();
  const body = new ReadableStream<Uint8Array>({
    start(controller) {
      controller.enqueue(encoder.encode(CSV_BOM_AND_HEADER));
    },
    async pull(controller) {
      const next = await batches.next();
      if (next.done) controller.close();
      else controller.enqueue(encoder.encode(csvLines(next.value)));
    },
    async cancel() {
      await batches.return(undefined);
    },
  });

  return new Response(body, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="commandes-${day}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
