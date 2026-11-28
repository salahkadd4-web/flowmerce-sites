// lib/ai/generator-contract.ts — contrat du futur générateur de sites (non développé).
//
// Le générateur recevra une demande (texte du vendeur, type de site, secteur, langue)
// et rendra des PAGES au format de l'éditeur. Il ne rend jamais de code : chaque page
// passe par validateGeneratedSite, les mêmes règles que l'enregistrement d'une page
// (blocs connus, liens sûrs, couleurs #rrggbb…). Ce qui n'y passe pas est refusé.

import { RESERVED_PAGE_SLUGS, validatePageContent, type PageContent } from "@/lib/page-content";
import { isBlockType } from "@/blocks/schemas";

export const GENERATOR_CONTRACT_VERSION = 1;

export type GenerationRequest = {
  contractVersion: typeof GENERATOR_CONTRACT_VERSION;
  /** « Crée une boutique moderne de parfumerie… » */
  prompt: string;
  siteType: "LANDING" | "STORE";
  sector?: string;
  lang: "fr" | "ar";
  style?: { tone?: "light" | "dark"; brandColor?: string; corners?: "square" | "rounded" | "pill" };
};

export type GeneratedPage = { slug: string; title: string; content: unknown };
export type GenerationResult = { contractVersion: number; pages: GeneratedPage[] };

const SLUG = /^(?:|[a-z0-9]+(?:-[a-z0-9]+)*)$/;
export const MAX_GENERATED_PAGES = 12;

/** Site rendu par le générateur, validé page par page ; jamais affiché sans cette étape. */
export function validateGeneratedSite(
  result: unknown,
): { ok: true; pages: { slug: string; title: string; content: PageContent }[] } | { ok: false; errors: string[] } {
  const errors: string[] = [];
  const data = result as Partial<GenerationResult> | null;
  if (!data || data.contractVersion !== GENERATOR_CONTRACT_VERSION) return { ok: false, errors: ["Version du contrat inconnue"] };
  if (!Array.isArray(data.pages) || data.pages.length === 0) return { ok: false, errors: ["Aucune page"] };
  if (data.pages.length > MAX_GENERATED_PAGES) return { ok: false, errors: [`${MAX_GENERATED_PAGES} pages au plus`] };

  const pages: { slug: string; title: string; content: PageContent }[] = [];
  const slugs = new Set<string>();
  for (const [index, page] of data.pages.entries()) {
    const label = `Page ${index + 1}`;
    if (typeof page?.slug !== "string" || !SLUG.test(page.slug) || RESERVED_PAGE_SLUGS.includes(page.slug)) {
      errors.push(`${label} : adresse invalide`);
      continue;
    }
    if (slugs.has(page.slug)) {
      errors.push(`${label} : adresse en double`);
      continue;
    }
    slugs.add(page.slug);
    const title = typeof page.title === "string" ? page.title.trim().slice(0, 80) : "";
    if (!title) errors.push(`${label} : titre manquant`);
    // Seuls les blocs que le vendeur peut poser : jamais les sections internes (panier…).
    const blocks = (page.content as { content?: { type?: unknown }[] } | null)?.content;
    if (Array.isArray(blocks)) {
      for (const block of blocks) if (!isBlockType(block?.type)) errors.push(`${label} : section inconnue (${String(block?.type)})`);
    }
    const valid = validatePageContent(page.content);
    if (!valid.ok) errors.push(`${label} : ${valid.error}`);
    else if (title) pages.push({ slug: page.slug, title, content: valid.content });
  }
  if (!slugs.has("")) errors.push("Accueil manquant (adresse vide)");
  return errors.length ? { ok: false, errors } : { ok: true, pages };
}
