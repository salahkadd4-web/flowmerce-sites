import type { ComponentConfig } from "@puckeditor/core";
import { createElement } from "react";
import { styleField, typographyField } from "@/blocks/fields/groups";
import { sectionStyleSchema, typographySchema } from "@/blocks/style";
import type { StorefrontMetadata } from "@/lib/storefront";
import { Catalogue } from "./Catalogue";
import { MAX_CHOSEN_PRODUCTS, type CatalogueProps } from "./schema";

type Props = Omit<CatalogueProps, "id">;

export const catalogueConfig: ComponentConfig<Props> = {
  label: "Catalogue",
  fields: {
    title: { type: "text", label: "Titre", contentEditable: true },
    selection: {
      type: "radio",
      label: "Produits affichés",
      options: [
        { label: "Tous mes produits", value: "all" },
        { label: "Une sélection", value: "chosen" },
      ],
    },
    chosen: {
      type: "array",
      label: "Produits choisis (« Une sélection »)",
      max: MAX_CHOSEN_PRODUCTS,
      // La liste des produits est ajoutée côté éditeur (editor-config.ts).
      arrayFields: { productId: { type: "select", label: "Produit", options: [{ label: "Choisir un produit", value: "" }] } },
      defaultItemProps: { productId: "" },
    },
    columns: {
      type: "radio",
      label: "Colonnes (ordinateur)",
      options: [
        { label: "2", value: "2" },
        { label: "3", value: "3" },
        { label: "4", value: "4" },
      ],
    },
    typography: typographyField(),
    style: styleField(),
  },
  defaultProps: {
    title: "Nos produits",
    selection: "all",
    chosen: [],
    columns: "3",
    typography: typographySchema.parse(undefined),
    style: sectionStyleSchema.parse(undefined),
  },
  render: ({ puck, id: _id, ...props }) => {
    const metadata = puck.metadata as Partial<StorefrontMetadata>;
    return createElement(Catalogue, { ...props, items: metadata.catalog ?? [], lang: metadata.lang ?? "fr", editing: puck.isEditing });
  },
};
