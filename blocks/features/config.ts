import type { ComponentConfig } from "@puckeditor/core";
import { createElement } from "react";
import { styleField, typographyField } from "@/blocks/fields/groups";
import { sectionStyleSchema, typographySchema } from "@/blocks/style";
import { Features } from "./Features";
import { FEATURE_ICON_LABELS, FEATURE_ICONS, MAX_FEATURES, type FeaturesProps } from "./schema";

type Props = Omit<FeaturesProps, "id">;

export const featuresConfig: ComponentConfig<Props> = {
  label: "Avantages",
  fields: {
    title: { type: "text", label: "Titre", contentEditable: true },
    items: {
      type: "array",
      label: "Avantages",
      max: MAX_FEATURES,
      arrayFields: {
        icon: { type: "select", label: "Icône", options: FEATURE_ICONS.map((value) => ({ label: FEATURE_ICON_LABELS[value], value })) },
        title: { type: "text", label: "Titre" },
        text: { type: "textarea", label: "Texte" },
      },
      defaultItemProps: { icon: "badge", title: "Nouvel avantage", text: "" },
      getItemSummary: (item) => item.title || "Avantage",
    },
    typography: typographyField(),
    style: styleField(),
  },
  defaultProps: {
    title: "Pourquoi commander chez nous",
    items: [
      { icon: "truck", title: "Livraison 69 wilayas", text: "À domicile ou au bureau de livraison le plus proche." },
      { icon: "banknote", title: "Paiement à la livraison", text: "Vous payez en espèces, une fois le colis reçu." },
      { icon: "rotate", title: "Échange facile", text: "Taille ou couleur à changer ? Nous organisons l'échange." },
    ],
    typography: typographySchema.parse(undefined),
    style: sectionStyleSchema.parse(undefined),
  },
  render: ({ puck: _puck, id: _id, ...props }) => createElement(Features, props),
};
