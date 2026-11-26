import { z } from "zod";
import { text } from "@/blocks/shared";
import { sectionStyleSchema, typographySchema } from "@/blocks/style";

export const MAX_CHOSEN_PRODUCTS = 24;
export const CATALOGUE_COLUMNS = ["2", "3", "4"] as const;

export const catalogueSchema = z.object({
  id: z.string(),
  title: text(120),
  // Tous les produits actifs, ou ceux que le vendeur a choisis (dans son ordre).
  selection: z.enum(["all", "chosen"]).default("all"),
  chosen: z.array(z.object({ productId: z.string().max(40) })).max(MAX_CHOSEN_PRODUCTS).default([]),
  columns: z.enum(CATALOGUE_COLUMNS).default("3"),
  typography: typographySchema,
  style: sectionStyleSchema,
});

export type CatalogueProps = z.infer<typeof catalogueSchema>;

export const CATALOGUE_FIELD_LABELS: Record<keyof CatalogueProps, string> = {
  id: "Identifiant",
  title: "Titre",
  selection: "Produits affichés",
  chosen: "Produits choisis",
  columns: "Colonnes",
  typography: "Texte",
  style: "Style",
};
