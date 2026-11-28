"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { setSiteConsent } from "@/lib/ai/consent";
import { auth } from "@/lib/auth";
import { assertDashboardHost } from "@/lib/dashboard-host";
import { env } from "@/lib/env";

/** « Mes sites » : retirer l'accord IA donné à la création d'un site. */
export async function withdrawSiteAiConsent(siteId: unknown): Promise<{ ok: true } | { ok: false; error: string }> {
  // Seconde barrière derrière proxy.ts : jamais d'action vendeur depuis un site.
  assertDashboardHost((await headers()).get("host"), env.DASHBOARD_HOST);
  const session = await auth();
  if (!session?.user) return { ok: false, error: "Votre session a expiré. Reconnectez-vous." };
  if (typeof siteId !== "string") return { ok: false, error: "Site introuvable" };
  const result = await setSiteConsent(session.user.id, siteId, false, { actor: session.user.email ?? session.user.id, presentation: "retrait" });
  if (!result.ok) return result;
  revalidatePath("/");
  return { ok: true };
}
