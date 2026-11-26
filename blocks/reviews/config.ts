import type { ComponentConfig } from "@puckeditor/core";
import { createElement } from "react";
import { styleField, typographyField } from "@/blocks/fields/groups";
import { sectionStyleSchema, typographySchema } from "@/blocks/style";
import type { StorefrontMetadata } from "@/lib/storefront";
import { Reviews } from "./Reviews";
import { MAX_REVIEWS, type ReviewsProps } from "./schema";

type Props = Omit<ReviewsProps, "id">;

const RATINGS = [5, 4, 3, 2, 1].map((value) => ({ label: `${value} étoile${value > 1 ? "s" : ""}`, value }));

export const reviewsConfig: ComponentConfig<Props> = {
  label: "Avis clients",
  fields: {
    title: { type: "text", label: "Titre", contentEditable: true },
    showAverage: {
      type: "radio",
      label: "Note moyenne",
      options: [
        { label: "Affichée", value: true },
        { label: "Masquée", value: false },
      ],
    },
    items: {
      type: "array",
      label: "Avis",
      max: MAX_REVIEWS,
      arrayFields: {
        name: { type: "text", label: "Prénom" },
        city: { type: "text", label: "Wilaya ou ville" },
        rating: { type: "select", label: "Note", options: RATINGS },
        text: { type: "textarea", label: "Avis" },
      },
      defaultItemProps: { name: "", city: "", rating: 5, text: "" },
      getItemSummary: (item) => item.name || "Avis",
    },
    typography: typographyField(),
    style: styleField(),
  },
  defaultProps: {
    title: "Ils ont commandé",
    showAverage: true,
    items: [
      { name: "Amina", city: "Oran", rating: 5, text: "Reçu en 3 jours, exactement comme sur les photos. Je recommande." },
      { name: "Karim", city: "Alger", rating: 5, text: "Le livreur a appelé avant de passer, et j'ai payé à la réception. Très sérieux." },
      { name: "Sara", city: "Constantine", rating: 4, text: "Belle qualité. La taille est juste, j'ai suivi le guide des tailles." },
    ],
    typography: typographySchema.parse(undefined),
    style: sectionStyleSchema.parse(undefined),
  },
  render: ({ puck, id: _id, ...props }) =>
    createElement(Reviews, { ...props, lang: (puck.metadata as Partial<StorefrontMetadata>).lang ?? "fr", editing: puck.isEditing }),
};
