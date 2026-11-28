import type { ComponentConfig } from "@puckeditor/core";
import { createElement } from "react";
import { imageField } from "@/blocks/fields/editor-fields";
import { buttonField, styleField, typographyField } from "@/blocks/fields/groups";
import { RICH_TEXT_OPTIONS } from "@/blocks/rich-text";
import { buttonStyleSchema, sectionStyleSchema, typographySchema } from "@/blocks/style";
import { ImageText } from "./ImageText";
import type { ImageTextProps } from "./schema";

type Props = Omit<ImageTextProps, "id">;

export const imageTextConfig: ComponentConfig<Props> = {
  label: "Image et texte",
  fields: {
    image: imageField("Image"),
    alt: { type: "text", label: "Description de l'image (pour les lecteurs d'écran)" },
    imageSide: {
      type: "radio",
      label: "Côté de l'image",
      options: [
        { label: "Au début", value: "start" },
        { label: "À la fin", value: "end" },
      ],
    },
    title: { type: "richtext", label: "Titre", contentEditable: true, options: RICH_TEXT_OPTIONS },
    body: { type: "richtext", label: "Texte", contentEditable: true, options: RICH_TEXT_OPTIONS },
    buttonLabel: { type: "text", label: "Texte du bouton", contentEditable: true },
    buttonHref: { type: "text", label: "Lien du bouton" },
    rounded: {
      type: "radio",
      label: "Coins arrondis",
      options: [
        { label: "Aucun", value: "none" },
        { label: "Légers", value: "soft" },
        { label: "Prononcés", value: "strong" },
      ],
    },
    typography: typographyField(),
    button: buttonField(),
    style: styleField(),
  },
  defaultProps: {
    image: null,
    alt: "",
    imageSide: "start",
    title: "Ce qui rend votre produit unique",
    body: "<p>Racontez son histoire : la matière, le savoir-faire, le petit détail qui fait la différence.</p>",
    buttonLabel: "Commander maintenant",
    buttonHref: "#commande",
    rounded: "soft",
    typography: typographySchema.parse(undefined),
    button: buttonStyleSchema.parse(undefined),
    style: sectionStyleSchema.parse(undefined),
  },
  render: ({ puck, id: _id, ...props }) => createElement(ImageText, { ...props, editing: puck.isEditing }),
};
