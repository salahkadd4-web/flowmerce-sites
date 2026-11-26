import { z } from "zod";
import { text } from "@/blocks/shared";
import { sectionStyleSchema, typographySchema } from "@/blocks/style";

export const MAX_FEATURES = 6;

/** Icônes proposées : une liste fermée, rien d'autre n'est enregistré. */
export const FEATURE_ICONS = ["truck", "banknote", "shield", "rotate", "star", "gift", "clock", "phone", "leaf", "sparkles", "badge", "heart"] as const;
export type FeatureIcon = (typeof FEATURE_ICONS)[number];

export const FEATURE_ICON_LABELS: Record<FeatureIcon, string> = {
  truck: "Livraison",
  banknote: "Paiement",
  shield: "Garantie",
  rotate: "Échange",
  star: "Étoile",
  gift: "Cadeau",
  clock: "Rapidité",
  phone: "Téléphone",
  leaf: "Naturel",
  sparkles: "Éclat",
  badge: "Qualité",
  heart: "Cœur",
};

export const featureSchema = z.object({ icon: z.enum(FEATURE_ICONS), title: text(80), text: text(300) });

export const featuresSchema = z.object({
  id: z.string(),
  title: text(120),
  items: z.array(featureSchema).max(MAX_FEATURES),
  typography: typographySchema,
  style: sectionStyleSchema,
});

export type FeaturesProps = z.infer<typeof featuresSchema>;

export const FEATURES_FIELD_LABELS: Record<keyof FeaturesProps, string> = {
  id: "Identifiant",
  title: "Titre",
  items: "Avantages",
  typography: "Texte",
  style: "Style",
};
