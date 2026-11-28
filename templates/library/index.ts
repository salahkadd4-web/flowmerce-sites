// templates/library/index.ts — bibliothèque des 100 modèles Flowmerce : 50 landing
// pages et 50 boutiques, répartis par secteur. Chaque modèle est construit à la
// demande (dans la langue voulue) et validé par les schémas des blocs (tests).

import type { FontId } from "@/blocks/fonts";
import type { PageLang } from "@/blocks/i18n";
import { LANDING_COMPOSITIONS, STORE_COMPOSITIONS, type Composition } from "./compositions";
import type { Block } from "./sections";
import { MAISON_SECTORS } from "./sectors-maison";
import { MODE_SECTORS } from "./sectors-mode";
import { AUTRES_SECTORS } from "./sectors-autres";
import { GENERALISTE_SECTOR } from "./sectors-generaliste";
import type { DemoProduct, Sector } from "./types";

export const SECTORS: Sector[] = [...MODE_SECTORS, ...MAISON_SECTORS, ...AUTRES_SECTORS, GENERALISTE_SECTOR];

export type LibraryTemplate = {
  id: string;
  name: string;
  siteType: "LANDING" | "STORE";
  sectorId: string;
  category: string;
  composition: { id: string; label: string };
  description: string;
  style: { headingFont: FontId; bodyFont: FontId; brandColor: string; corners: string };
  cover: { image: string | null; color: string; title: string };
  /** Capture d'écran de la page d'accueil (640 × 800), pour les cartes des modèles. */
  preview: string;
  /** Photo de la bannière (dimensions comprises), reprise par les produits de démonstration. */
  photo: { url: string; width: number; height: number } | null;
  /** Contenu de la page d'accueil dans la langue voulue. */
  build: (lang: PageLang) => { root: { props: Record<string, unknown> }; content: Block[] };
  /** Produits de démonstration : seulement pour l'aperçu, jamais copiés chez le vendeur. */
  demo: { products: DemoProduct[]; productNamesAr: string[]; categories: string[] };
};

/** Sans fiche produit sur la page, le bouton de la bannière mène au formulaire. */
function withHeroTarget(content: Block[]): Block[] {
  if (content.some((block) => block.type === "Product")) return content;
  return content.map((block) =>
    block.type === "Hero" && String(block.props.buttonHref).startsWith("#produit-") ? { ...block, props: { ...block.props, buttonHref: "#commande" } } : block,
  );
}

function make(sector: Sector, kind: "LANDING" | "STORE", index: number, sectorIndex: number): LibraryTemplate {
  const compositions: Composition[] = kind === "LANDING" ? LANDING_COMPOSITIONS : STORE_COMPOSITIONS;
  // Décalage par secteur : deux secteurs voisins n'ouvrent pas sur la même composition,
  // et deux modèles d'un même secteur n'ont jamais la même.
  const composition = compositions[(sectorIndex * 3 + index) % compositions.length];
  const palette = sector.palettes[index % sector.palettes.length];
  const fonts = sector.fonts[index % sector.fonts.length];
  const corners = sector.corners[index % sector.corners.length];
  const name = (kind === "LANDING" ? sector.names.landing : sector.names.store)[index];
  const store = kind === "STORE";
  const uid = `${sector.id}-${index + 1}`;
  const id = `${store ? "bq" : "lp"}-${uid}`;

  const build = (lang: PageLang) => {
    const ctx = { sector, palette, lang, store, uid };
    const shopName = lang === "ar" ? "متجري" : name;
    return {
      root: {
        props: {
          title: "",
          lang,
          headingFont: lang === "ar" ? (fonts.heading === "playfair" || fonts.heading === "cormorant" ? "amiri" : "cairo") : fonts.heading,
          bodyFont: lang === "ar" ? "tajawal" : fonts.body,
          brandColor: palette.brand,
          corners,
          stickyOrder: !store,
          stickyLabel: "",
        },
      },
      content: withHeroTarget(composition.build(ctx, shopName).filter((block): block is Block => block !== null)),
    };
  };
  const first = build("fr").content.find((block) => block.type === "Hero");
  const heroStyle = (first?.props.style ?? {}) as { backgroundImage?: { url: string; width: number; height: number } | null };
  const heroPhoto = heroStyle.backgroundImage ?? (first?.props.image as { url: string; width: number; height: number } | null | undefined) ?? null;

  return {
    id,
    name,
    siteType: kind,
    sectorId: sector.id,
    category: sector.label,
    composition: { id: composition.id, label: composition.label },
    description: composition.strategy,
    style: { headingFont: fonts.heading, bodyFont: fonts.body, brandColor: palette.brand, corners },
    cover: { image: heroPhoto?.url ?? null, color: palette.dark, title: first ? String(first.props.title) : name },
    photo: heroPhoto,
    preview: `/templates/apercus/${id}.webp`,
    build,
    demo: { products: sector.products, productNamesAr: sector.ar.products, categories: sector.categories },
  };
}

export const LIBRARY: readonly LibraryTemplate[] = SECTORS.flatMap((sector, sectorIndex) => [
  ...Array.from({ length: sector.landingCount }, (_, i) => make(sector, "LANDING", i, sectorIndex)),
  ...Array.from({ length: sector.storeCount }, (_, i) => make(sector, "STORE", i, sectorIndex)),
]);

export function libraryTemplate(id: string): LibraryTemplate | undefined {
  return LIBRARY.find((template) => template.id === id);
}
