// lib/launch-checklist.ts — « Prêt à vendre » : ce qu'il manque à un site pour
// recevoir des commandes, avec l'endroit où le régler. Fonction pure (sans base).

import type { SiteStatus } from "@prisma/client";

export type ChecklistItem = { id: "product" | "catalog" | "pages" | "form" | "shipping" | "phone" | "published"; label: string; done: boolean; href: string };
export type LaunchChecklist = { items: ChecklistItem[]; done: number; total: number; ready: boolean };

type Block = { type?: unknown; props?: Record<string, unknown> };

function blocksOf(draft: unknown): Block[] {
  const content = (draft as { content?: unknown } | null)?.content;
  return Array.isArray(content) ? (content as Block[]) : [];
}

function productIdOf(draft: unknown): string | null {
  const id = (draft as { root?: { props?: { productId?: unknown } } } | null)?.root?.props?.productId;
  return typeof id === "string" && id !== "" ? id : null;
}

export function launchChecklist(input: {
  siteId: string;
  pageId: string | null;
  draft: unknown;
  activeProductIds: ReadonlySet<string>;
  shippingCount: number;
  status: SiteStatus;
  /** Boutique : un catalogue et un panier, au lieu du produit de la page et de son formulaire. */
  siteType?: "LANDING" | "STORE";
  /** Pages autres que l'accueil encore en brouillon : leurs liens du menu ne mènent nulle part. */
  draftPages?: number;
}): LaunchChecklist {
  const blocks = blocksOf(input.draft);
  const productId = productIdOf(input.draft);
  const editor = input.pageId ? `/edit/${input.pageId}` : "/";
  const phone = blocks.some((block) => block.type === "Footer" && typeof block.props?.phone === "string" && block.props.phone.trim() !== "");

  const store = input.siteType === "STORE";
  const items: ChecklistItem[] = [
    ...(store
      ? [{ id: "catalog" as const, label: "Ajouter vos produits", done: input.activeProductIds.size > 0, href: "/produits/new" }]
      : [
          { id: "product" as const, label: "Choisir le produit de la page", done: productId !== null && input.activeProductIds.has(productId), href: editor },
          { id: "form" as const, label: "Ajouter le formulaire de commande", done: blocks.some((block) => block.type === "OrderForm"), href: editor },
        ]),
    { id: "shipping", label: "Régler les prix de livraison", done: input.shippingCount > 0, href: `/sites/${input.siteId}/livraison` },
    { id: "phone", label: "Indiquer votre téléphone dans le pied de page", done: phone, href: editor },
    { id: "published", label: "Publier le site", done: input.status === "PUBLISHED", href: editor },
    ...(store
      ? [
          {
            id: "pages" as const,
            label: (input.draftPages ?? 0) > 0 ? `Publier les pages du site (${input.draftPages} en brouillon)` : "Publier les pages du site",
            done: (input.draftPages ?? 0) === 0,
            href: `/sites/${input.siteId}/pages`,
          },
        ]
      : []),
  ];
  const done = items.filter((item) => item.done).length;
  return { items, done, total: items.length, ready: done === items.length };
}
