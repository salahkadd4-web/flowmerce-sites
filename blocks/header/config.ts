import type { ComponentConfig } from "@puckeditor/core";
import { createElement } from "react";
import { imageField, linkField } from "@/blocks/fields/editor-fields";
import { styleField, typographyField } from "@/blocks/fields/groups";
import { sectionStyleSchema, typographySchema } from "@/blocks/style";
import type { StorefrontMetadata } from "@/lib/storefront";
import { Header } from "./Header";
import { MAX_HEADER_LINKS, type HeaderProps } from "./schema";

type Props = Omit<HeaderProps, "id">;

export const headerConfig: ComponentConfig<Props> = {
  label: "En-tête",
  fields: {
    shopName: { type: "text", label: "Nom de la boutique", contentEditable: true },
    logo: imageField("Logo (facultatif)") as never,
    links: {
      type: "array",
      label: "Liens du menu",
      max: MAX_HEADER_LINKS,
      arrayFields: {
        label: { type: "text", label: "Texte du lien" },
        href: linkField("Page ou adresse") as never,
      },
      defaultItemProps: { label: "Nouveau lien", href: "/" },
      getItemSummary: (item) => item.label || "Lien",
    },
    showCart: {
      type: "radio",
      label: "Icône du panier",
      options: [
        { label: "Affichée", value: true },
        { label: "Masquée", value: false },
      ],
    },
    sticky: {
      type: "radio",
      label: "En-tête collé en haut de l'écran",
      options: [
        { label: "Oui", value: true },
        { label: "Non", value: false },
      ],
    },
    typography: typographyField(),
    style: styleField(),
  },
  defaultProps: {
    shopName: "Ma boutique",
    logo: null,
    links: [
      { label: "Accueil", href: "/" },
      { label: "Commander", href: "#commande" },
    ],
    showCart: false,
    sticky: true,
    typography: typographySchema.parse({ titleSize: "m", textSize: "m" }),
    style: sectionStyleSchema.parse(undefined),
  },
  render: ({ puck, id: _id, ...props }) => {
    const metadata = puck.metadata as Partial<StorefrontMetadata>;
    return createElement(Header, { ...props, lang: metadata.lang ?? "fr" });
  },
};
