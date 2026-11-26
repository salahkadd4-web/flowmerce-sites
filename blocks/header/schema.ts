import { z } from "zod";
import { mediaSchema, optionalHrefSchema, text } from "@/blocks/shared";
import { sectionStyleSchema, typographySchema } from "@/blocks/style";

export const MAX_HEADER_LINKS = 6;

export const headerLinkSchema = z.object({ label: text(30), href: optionalHrefSchema });

export const headerSchema = z.object({
  id: z.string(),
  shopName: text(60),
  logo: mediaSchema.nullable().default(null),
  links: z.array(headerLinkSchema).max(MAX_HEADER_LINKS),
  showCart: z.boolean().default(false),
  sticky: z.boolean().default(true),
  typography: typographySchema,
  style: sectionStyleSchema,
});

export type HeaderProps = z.infer<typeof headerSchema>;

export const HEADER_FIELD_LABELS: Record<keyof HeaderProps, string> = {
  id: "Identifiant",
  shopName: "Nom de la boutique",
  logo: "Logo",
  links: "Liens du menu",
  showCart: "Panier",
  sticky: "En-tête collé en haut",
  typography: "Texte",
  style: "Style",
};
