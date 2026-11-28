import type { ComponentConfig } from "@puckeditor/core";
import { createElement } from "react";
import { linkField } from "@/blocks/fields/editor-fields";
import { styleField, typographyField } from "@/blocks/fields/groups";
import { RICH_TEXT_OPTIONS } from "@/blocks/rich-text";
import { sectionStyleSchema, typographySchema } from "@/blocks/style";
import type { StorefrontMetadata } from "@/lib/storefront";
import { Footer } from "./Footer";
import type { FooterProps } from "./schema";

type Props = Omit<FooterProps, "id">;

export const footerConfig: ComponentConfig<Props> = {
  label: "Pied de page",
  fields: {
    shopName: { type: "text", label: "Nom de la boutique", contentEditable: true },
    phone: { type: "text", label: "Téléphone" },
    email: { type: "text", label: "Email" },
    facebook: { type: "text", label: "Lien Facebook (ex. facebook.com/maboutique)" },
    instagram: { type: "text", label: "Lien Instagram (ex. instagram.com/maboutique)" },
    tiktok: { type: "text", label: "Lien TikTok (ex. tiktok.com/@maboutique)" },
    returnPolicy: { type: "richtext", label: "Politique de retour", contentEditable: true, options: RICH_TEXT_OPTIONS },
    links: {
      type: "array",
      label: "Liens du pied de page (conditions, confidentialité…)",
      max: 8,
      arrayFields: { label: { type: "text", label: "Texte du lien" }, href: linkField("Page ou adresse") as never },
      defaultItemProps: { label: "Nouveau lien", href: "/" },
      getItemSummary: (item) => item.label || "Lien",
    },
    typography: typographyField(),
    style: styleField(),
  },
  defaultProps: {
    shopName: "Ma boutique",
    phone: "",
    email: "",
    facebook: "",
    instagram: "",
    tiktok: "",
    returnPolicy: "Échange ou remboursement sous 7 jours après la livraison, produit non utilisé.",
    links: [],
    typography: typographySchema.parse(undefined),
    style: sectionStyleSchema.parse(undefined),
  },
  render: ({ puck, id: _id, ...props }) =>
    createElement(Footer, { ...props, lang: (puck.metadata as Partial<StorefrontMetadata>).lang ?? "fr" }),
};
