import { z } from "zod";
import { IMAGE_ROUNDED } from "@/blocks/image/schema";
import { richTextSchema } from "@/blocks/rich-text";
import { mediaSchema, optionalHrefSchema, text } from "@/blocks/shared";
import { buttonStyleSchema, sectionStyleSchema, typographySchema } from "@/blocks/style";

// Côté de la photo, dans le sens de lecture : « start » à gauche en français, à droite en arabe.
export const IMAGE_SIDES = ["start", "end"] as const;

export const imageTextSchema = z.object({
  id: z.string(),
  image: mediaSchema.nullable(),
  alt: text(150).default(""),
  imageSide: z.enum(IMAGE_SIDES),
  title: richTextSchema(120),
  body: richTextSchema(1500),
  buttonLabel: text(40),
  buttonHref: optionalHrefSchema,
  rounded: z.enum(IMAGE_ROUNDED).default("soft"),
  typography: typographySchema,
  button: buttonStyleSchema,
  style: sectionStyleSchema,
});

export type ImageTextProps = z.infer<typeof imageTextSchema>;

export const IMAGE_TEXT_FIELD_LABELS: Record<keyof ImageTextProps, string> = {
  id: "Identifiant",
  image: "Image",
  alt: "Description de l'image",
  imageSide: "Côté de l'image",
  title: "Titre",
  body: "Texte",
  buttonLabel: "Texte du bouton",
  buttonHref: "Lien du bouton",
  rounded: "Coins arrondis",
  typography: "Texte",
  button: "Bouton",
  style: "Style",
};
