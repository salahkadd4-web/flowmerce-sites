// templates/index.ts — modèles proposés à la création d'un site.
//
// Chaque modèle est un contenu de page Puck complet, validé par les schémas des
// blocs (templates.test.ts). Leurs photos sont des fichiers du site
// (public/templates/<modèle>/), libres d'usage commercial (public/templates/CREDITS.md).

import beaute from "./beaute.json";
import boutique from "./boutique.json";
import chaussures from "./chaussures.json";
import landingFr from "./landing-fr.json";
import maison from "./maison.json";
import mode from "./mode.json";
import montres from "./montres.json";
import type { PageLang } from "@/blocks/i18n";
import { ARABIC, arabicVersion } from "./arabic";
import { LIBRARY, type LibraryTemplate } from "./library";

export type TemplateInfo = {
  id: string;
  name: string;
  /** Catégorie de produits pour laquelle le modèle est pensé. */
  category: string;
  description: string;
  /** Aperçu du modèle (capture), ou null pour le modèle simple. */
  preview: string | null;
  data: unknown;
  /** Landing page ou boutique. */
  siteType?: "LANDING" | "STORE";
  /** Modèle de la bibliothèque : construit dans la langue voulue. */
  build?: LibraryTemplate["build"];
  /** Miniature dessinée (modèles sans capture). */
  cover?: { image: string | null; color: string; title: string };
  sectorId?: string;
};

export const TEMPLATES: readonly TemplateInfo[] = [
  {
    id: "landing-fr",
    name: "Modèle simple",
    category: "Tous produits",
    description: "Bannière, fiche produit, avantages, formulaire de commande et pied de page, à compléter.",
    preview: null,
    data: landingFr,
  },
  {
    id: "mode",
    name: "Mode intemporelle",
    category: "Vêtements",
    description: "Ivoire et noir, titres Playfair : une vitrine sobre pour une collection de vêtements.",
    preview: "/templates/mode/apercu.webp",
    data: mode,
  },
  {
    id: "chaussures",
    name: "Cuir & caractère",
    category: "Chaussures",
    description: "Anthracite et camel : met en valeur le cuir, la pointure et le confort.",
    preview: "/templates/chaussures/apercu.webp",
    data: chaussures,
  },
  {
    id: "beaute",
    name: "Beauté naturelle",
    category: "Cosmétique",
    description: "Rose poudré, titres Cormorant : douceur et routine de soin en trois gestes.",
    preview: "/templates/beaute/apercu.webp",
    data: beaute,
  },
  {
    id: "montres",
    name: "Heure d'or",
    category: "Montres & accessoires",
    description: "Bleu nuit et or : l'écrin d'une montre ou d'un bijou à offrir.",
    preview: "/templates/montres/apercu.webp",
    data: montres,
  },
  {
    id: "maison",
    name: "Art de la table",
    category: "Maison & cuisine",
    description: "Lin et olive : vaisselle, ustensiles et objets de la maison.",
    preview: "/templates/maison/apercu.webp",
    data: maison,
  },
  {
    id: "boutique",
    name: "Boutique",
    category: "Plusieurs produits",
    description: "En-tête avec menu et panier, catalogue de vos produits, garanties, avis et FAQ.",
    preview: null,
    data: boutique,
  },
];

/** Les 100 modèles de la bibliothèque, sous la même forme que les modèles d'origine. */
export const LIBRARY_TEMPLATES: readonly TemplateInfo[] = LIBRARY.map((t) => ({
  id: t.id,
  name: t.name,
  category: t.category,
  description: t.description,
  preview: t.preview,
  data: t.build("fr"),
  siteType: t.siteType,
  build: t.build,
  cover: t.cover,
  sectorId: t.sectorId,
}));

/** Tous les modèles Flowmerce : ceux d'origine, puis la bibliothèque. */
export const ALL_TEMPLATES: readonly TemplateInfo[] = [...TEMPLATES, ...LIBRARY_TEMPLATES];

export function templateById(id: string): TemplateInfo | undefined {
  return ALL_TEMPLATES.find((template) => template.id === id);
}

export function siteTypeOf(template: TemplateInfo): "LANDING" | "STORE" {
  return template.siteType ?? (template.id === "boutique" ? "STORE" : "LANDING");
}

/**
 * Page d'un nouveau site à partir d'un modèle : l'en-tête et le pied de page portent le nom du
 * site plutôt que la marque d'exemple du modèle. Le modèle lui-même n'est pas modifié.
 */
export function pageFromTemplate(template: TemplateInfo, siteName: string, lang: PageLang = "fr"): unknown {
  return pageFromData(templateData(template, lang), siteName);
}

/** Contenu du modèle dans la langue voulue : la version arabe, ou le modèle tel quel. */
export function templateData(template: TemplateInfo, lang: PageLang): unknown {
  if (template.build) return template.build(lang);
  const arabic = lang === "ar" ? ARABIC[template.id] : undefined;
  return arabic ? arabicVersion(template.data, arabic) : template.data;
}

/** Même chose à partir d'un contenu de page (modèle personnel du vendeur). */
export function pageFromData(source: unknown, siteName: string): unknown {
  const data = structuredClone(source) as { content?: { type: string; props: Record<string, unknown> }[] };
  for (const block of data.content ?? []) {
    if (block.type === "Footer" || block.type === "Header") block.props.shopName = siteName;
  }
  return data;
}
