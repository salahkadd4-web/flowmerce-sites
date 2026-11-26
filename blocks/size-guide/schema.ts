import { z } from "zod";
import { text } from "@/blocks/shared";
import { sectionStyleSchema, typographySchema } from "@/blocks/style";

export const SIZE_COLUMNS = ["c1", "c2", "c3", "c4", "c5"] as const;
export type SizeColumn = (typeof SIZE_COLUMNS)[number];
export const MAX_SIZE_ROWS = 12;

const cell = text(40).default("");
export const sizeRowSchema = z.object({ c1: cell, c2: cell, c3: cell, c4: cell, c5: cell });
export type SizeRow = z.infer<typeof sizeRowSchema>;

export const sizeGuideSchema = z.object({
  id: z.string(),
  title: text(120),
  headers: sizeRowSchema,
  rows: z.array(sizeRowSchema).max(MAX_SIZE_ROWS),
  note: text(300),
  typography: typographySchema,
  style: sectionStyleSchema,
});

export type SizeGuideProps = z.infer<typeof sizeGuideSchema>;

export const SIZE_GUIDE_FIELD_LABELS: Record<keyof SizeGuideProps, string> = {
  id: "Identifiant",
  title: "Titre",
  headers: "En-têtes des colonnes",
  rows: "Lignes",
  note: "Conseil",
  typography: "Texte",
  style: "Style",
};
