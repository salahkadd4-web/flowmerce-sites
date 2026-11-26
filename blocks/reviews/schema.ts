import { z } from "zod";
import { text } from "@/blocks/shared";
import { sectionStyleSchema, typographySchema } from "@/blocks/style";

export const MAX_REVIEWS = 12;

export const reviewSchema = z.object({
  name: text(60),
  city: text(60),
  rating: z.number().int().min(1).max(5),
  text: text(600),
});

export const reviewsSchema = z.object({
  id: z.string(),
  title: text(120),
  showAverage: z.boolean().default(true),
  items: z.array(reviewSchema).max(MAX_REVIEWS),
  typography: typographySchema,
  style: sectionStyleSchema,
});

export type ReviewsProps = z.infer<typeof reviewsSchema>;

export const REVIEWS_FIELD_LABELS: Record<keyof ReviewsProps, string> = {
  id: "Identifiant",
  title: "Titre",
  showAverage: "Note moyenne",
  items: "Avis",
  typography: "Texte",
  style: "Style",
};
