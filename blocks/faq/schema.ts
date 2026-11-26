import { z } from "zod";
import { text } from "@/blocks/shared";
import { sectionStyleSchema, typographySchema } from "@/blocks/style";

export const MAX_FAQ_ITEMS = 12;

export const faqItemSchema = z.object({ question: text(200), answer: text(1500) });

export const faqSchema = z.object({
  id: z.string(),
  title: text(120),
  items: z.array(faqItemSchema).max(MAX_FAQ_ITEMS),
  typography: typographySchema,
  style: sectionStyleSchema,
});

export type FaqProps = z.infer<typeof faqSchema>;

export const FAQ_FIELD_LABELS: Record<keyof FaqProps, string> = {
  id: "Identifiant",
  title: "Titre",
  items: "Questions",
  typography: "Texte",
  style: "Style",
};
