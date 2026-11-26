import type { ComponentConfig } from "@puckeditor/core";
import { createElement } from "react";
import { styleField, typographyField } from "@/blocks/fields/groups";
import { sectionStyleSchema, typographySchema } from "@/blocks/style";
import { Faq } from "./Faq";
import { MAX_FAQ_ITEMS, type FaqProps } from "./schema";

type Props = Omit<FaqProps, "id">;

export const faqConfig: ComponentConfig<Props> = {
  label: "Questions fréquentes",
  fields: {
    title: { type: "text", label: "Titre", contentEditable: true },
    items: {
      type: "array",
      label: "Questions",
      max: MAX_FAQ_ITEMS,
      arrayFields: {
        question: { type: "text", label: "Question" },
        answer: { type: "textarea", label: "Réponse" },
      },
      defaultItemProps: { question: "Nouvelle question", answer: "" },
      getItemSummary: (item) => item.question || "Question",
    },
    typography: typographyField(),
    style: styleField(),
  },
  defaultProps: {
    title: "Questions fréquentes",
    items: [
      { question: "Quand vais-je recevoir ma commande ?", answer: "En 2 à 5 jours ouvrables selon votre wilaya. Nous vous appelons avant l'envoi pour confirmer." },
      { question: "Comment je paie ?", answer: "En espèces, à la livraison : vous payez seulement quand le colis est entre vos mains." },
      { question: "Et si l'article ne me va pas ?", answer: "Contactez-nous dans les 7 jours suivant la réception : nous organisons l'échange." },
    ],
    typography: typographySchema.parse(undefined),
    style: sectionStyleSchema.parse(undefined),
  },
  render: ({ puck: _puck, id: _id, ...props }) => createElement(Faq, props),
};
