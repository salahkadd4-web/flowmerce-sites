// lib/ai/classify.ts — métadonnées d'un exemple du dataset : de quoi filtrer et
// équilibrer les exemples (secteur, type de site, objectif, style, structure,
// composants, complexité), indépendamment du futur modèle.

import { isDarkColor } from "@/blocks/style";
import type { Snapshot } from "./sanitize";

export const METADATA_SCHEMA_VERSION = 1;

export type ExampleMetadata = {
  schemaVersion: number;
  siteType: "LANDING" | "STORE";
  sector: string;
  lang: string;
  goal: "conversion" | "catalogue";
  structure: string[];
  components: string[];
  style: { headingFont: string; bodyFont: string; brandColor: string | null; corners: string; tone: "light" | "dark" };
  complexity: "simple" | "moyenne" | "riche";
  sectionCount: number;
};

export function classifyTemplate(snapshot: Snapshot, source: { siteType: "LANDING" | "STORE"; sector: string }): ExampleMetadata {
  const root = snapshot.root.props;
  const structure = snapshot.content.map((block) => block.type);
  const brandColor = typeof root.brandColor === "string" ? root.brandColor : null;
  const items = snapshot.content.reduce((sum, block) => sum + (Array.isArray(block.props.items) ? block.props.items.length : 0), 0);
  const weight = structure.length + Math.floor(items / 3);
  return {
    schemaVersion: METADATA_SCHEMA_VERSION,
    siteType: source.siteType,
    sector: source.sector,
    lang: typeof root.lang === "string" ? root.lang : "fr",
    goal: source.siteType === "STORE" ? "catalogue" : "conversion",
    structure,
    components: [...new Set(structure)].sort(),
    style: {
      headingFont: typeof root.headingFont === "string" ? root.headingFont : "system",
      bodyFont: typeof root.bodyFont === "string" ? root.bodyFont : "system",
      brandColor,
      corners: typeof root.corners === "string" ? root.corners : "rounded",
      tone: brandColor && !isDarkColor(brandColor) ? "light" : "dark",
    },
    complexity: weight <= 4 ? "simple" : weight <= 8 ? "moyenne" : "riche",
    sectionCount: structure.length,
  };
}
