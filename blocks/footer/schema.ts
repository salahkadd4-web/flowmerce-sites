import { z } from "zod";
import { richTextSchema } from "@/blocks/rich-text";
import { optionalHrefSchema, phoneSchema, text } from "@/blocks/shared";
import { sectionStyleSchema, typographySchema } from "@/blocks/style";

export const footerSchema = z.object({
  id: z.string(),
  shopName: text(80),
  phone: phoneSchema,
  email: z.union([z.literal(""), z.string().trim().email().max(120)]),
  facebook: optionalHrefSchema,
  instagram: optionalHrefSchema,
  tiktok: optionalHrefSchema,
  returnPolicy: richTextSchema(1000),
  // Liens du bas de page (conditions, confidentialité, retours…) : pages du site ou adresses.
  links: z.array(z.object({ label: text(40), href: optionalHrefSchema })).max(8).default([]),
  typography: typographySchema,
  style: sectionStyleSchema,
});

export type FooterProps = z.infer<typeof footerSchema>;

export const FOOTER_FIELD_LABELS: Record<keyof FooterProps, string> = {
  id: "Identifiant",
  shopName: "Nom de la boutique",
  phone: "Téléphone",
  email: "Email",
  facebook: "Facebook",
  instagram: "Instagram",
  tiktok: "TikTok",
  returnPolicy: "Politique de retour",
  links: "Liens du pied de page",
  typography: "Texte",
  style: "Style",
};
