// templates/library/types.ts — un secteur d'activité de la bibliothèque de modèles.
//
// Un modèle = un secteur (textes, palette, polices, photos, produits de
// démonstration) × une composition (blocks.ts). Les produits de démonstration ne
// servent qu'à l'aperçu : ils ne sont jamais copiés dans le catalogue d'un vendeur.

import type { FeatureIcon } from "@/blocks/features/schema";
import type { FontId } from "@/blocks/fonts";

export type Palette = {
  /** Couleur principale (boutons, accents). */
  brand: string;
  /** Fond des sections sombres (bannière sans photo, garanties, pied de page). */
  dark: string;
  /** Fond des sections claires en alternance. */
  soft: string;
};

export type DemoProduct = { name: string; price: number; compare: number | null; description: string };

export type SectorArabic = {
  hero: { title: string; subtitle: string };
  heroAlt: { title: string; subtitle: string };
  story: { title: string; body: string };
  products: string[];
  categories: string[];
  offer: string;
};

export type Sector = {
  id: string;
  /** Catégorie affichée et comptée (répartition de la mission). */
  label: string;
  landingCount: number;
  storeCount: number;
  /** Dossier de photos libres dans public/templates (CREDITS.md), ou null : fonds de couleur. */
  photos: string | null;
  fonts: { heading: FontId; body: FontId }[];
  palettes: Palette[];
  corners: ("square" | "rounded" | "pill")[];
  names: { landing: string[]; store: string[] };
  hero: { title: string; subtitle: string; button: string };
  heroAlt: { title: string; subtitle: string };
  features: { icon: FeatureIcon; title: string; text: string }[];
  faq: { question: string; answer: string }[];
  reviews: [string, string, string][];
  story: { title: string; body: string };
  offer: string;
  products: DemoProduct[];
  categories: string[];
  /** Tableau de mesures ou de caractéristiques (guide des tailles, fiche technique). */
  table?: { title: string; headers: string[]; rows: string[][]; note: string };
  ar: SectorArabic;
};
