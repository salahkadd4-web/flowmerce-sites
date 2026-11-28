// lib/orders/cart-check.ts — état à jour des articles d'un panier (prix, nom,
// disponibilité), relu avant la commande. Lecture seule : la commande elle-même
// revérifie tout (lib/orders/intake.ts).

import { z } from "zod";
import { MAX_CART_LINES } from "@/lib/orders/intake";
import { env } from "@/lib/env";
import { prisma } from "@/lib/prisma";
import { hitRateLimit } from "@/lib/ratelimit";
import { findPublishedSiteByHost } from "@/lib/tenant-queries";

const inputSchema = z.object({
  lines: z.array(z.object({ productId: z.string().min(1).max(40), variantId: z.string().min(1).max(40) })).min(1).max(MAX_CART_LINES),
});

export const CART_CHECK_LIMIT = { count: 60, windowSeconds: 600 };

export type CartLineState = { variantId: string; available: boolean; price?: number; name?: string };

export type CartCheckResult = { ok: true; lines: CartLineState[] } | { ok: false; status: 400 | 404 | 429; error: string };

export async function checkCart(ctx: { host: string; ip: string | null }, body: unknown): Promise<CartCheckResult> {
  const parsed = inputSchema.safeParse(body);
  if (!parsed.success) return { ok: false, status: 400, error: "Panier invalide" };
  const site = await findPublishedSiteByHost(ctx.host, env.SITES_ROOT_DOMAIN);
  if (!site) return { ok: false, status: 404, error: "Boutique introuvable" };
  if (!(await hitRateLimit(`cart:ip:${site.id}:${ctx.ip ?? "unknown"}`, CART_CHECK_LIMIT.count, CART_CHECK_LIMIT.windowSeconds))) {
    return { ok: false, status: 429, error: "Trop de demandes. Réessayez dans un instant." };
  }
  const variants = await prisma.variant.findMany({
    where: { id: { in: parsed.data.lines.map((l) => l.variantId) }, product: { tenantId: site.tenantId, active: true } },
    select: { id: true, productId: true, stock: true, product: { select: { name: true, price: true } } },
  });
  const byId = new Map(variants.map((v) => [v.id, v]));
  return {
    ok: true,
    lines: parsed.data.lines.map(({ productId, variantId }) => {
      const variant = byId.get(variantId);
      // Produit retiré, désactivé, d'un autre vendeur ou épuisé : indisponible, sans détail.
      if (!variant || variant.productId !== productId) return { variantId, available: false };
      return { variantId, available: variant.stock > 0, price: variant.product.price, name: variant.product.name };
    }),
  };
}
