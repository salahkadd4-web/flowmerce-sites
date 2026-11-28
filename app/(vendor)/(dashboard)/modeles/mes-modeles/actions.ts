"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { setTemplateConsent } from "@/lib/ai/consent";
import { auth } from "@/lib/auth";
import { deleteCustomTemplate, duplicateCustomTemplate, updateCustomTemplate } from "@/lib/custom-templates";
import { assertDashboardHost } from "@/lib/dashboard-host";
import { env } from "@/lib/env";

export type MyTemplateResult = { ok: true } | { ok: false; error: string };

const SESSION_EXPIRED: MyTemplateResult = { ok: false, error: "Votre session a expiré. Reconnectez-vous." };

/** Garde commune : hôte vendeur (seconde barrière derrière proxy.ts) puis session. */
async function currentUser(): Promise<{ id: string; email: string } | null> {
  assertDashboardHost((await headers()).get("host"), env.DASHBOARD_HOST);
  const session = await auth();
  return session?.user?.id ? { id: session.user.id, email: session.user.email ?? session.user.id } : null;
}

function refresh() {
  revalidatePath("/modeles/mes-modeles");
  revalidatePath("/parametres/donnees-ia");
}

export async function updateMyTemplate(id: unknown, meta: { name?: unknown; category?: unknown; description?: unknown; siteType?: unknown }): Promise<MyTemplateResult> {
  const user = await currentUser();
  if (!user) return SESSION_EXPIRED;
  const result = await updateCustomTemplate(user.id, id, meta);
  if (!result.ok) return result;
  refresh();
  return { ok: true };
}

export async function duplicateMyTemplate(id: unknown): Promise<MyTemplateResult> {
  const user = await currentUser();
  if (!user) return SESSION_EXPIRED;
  const result = await duplicateCustomTemplate(user.id, id);
  if (!result.ok) return result;
  refresh();
  return { ok: true };
}

export async function deleteMyTemplate(id: unknown): Promise<MyTemplateResult> {
  const user = await currentUser();
  if (!user) return SESSION_EXPIRED;
  if (!(await deleteCustomTemplate(user.id, id))) return { ok: false, error: "Modèle introuvable" };
  refresh();
  return { ok: true };
}

/** granted : seul un vrai booléen est accepté (jamais une valeur par défaut). */
export async function setMyTemplateConsent(id: unknown, granted: unknown): Promise<MyTemplateResult> {
  const user = await currentUser();
  if (!user) return SESSION_EXPIRED;
  if (typeof id !== "string" || typeof granted !== "boolean") return { ok: false, error: "Demande invalide" };
  const result = await setTemplateConsent(user.id, id, granted, user.email);
  if (!result.ok) return result;
  refresh();
  return { ok: true };
}
