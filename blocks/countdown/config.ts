import type { ComponentConfig } from "@puckeditor/core";
import { createElement } from "react";
import { dateTimeField } from "@/blocks/fields/editor-fields";
import { styleField, typographyField } from "@/blocks/fields/groups";
import { sectionStyleSchema, typographySchema } from "@/blocks/style";
import type { StorefrontMetadata } from "@/lib/storefront";
import { Countdown } from "./Countdown";
import type { CountdownProps } from "./schema";

type Props = Omit<CountdownProps, "id">;

export const countdownConfig: ComponentConfig<Props> = {
  label: "Offre limitée",
  fields: {
    title: { type: "text", label: "Titre", contentEditable: true },
    text: { type: "textarea", label: "Texte" },
    endsAt: dateTimeField("Fin de l'offre") as never,
    typography: typographyField(),
    style: styleField(),
  },
  defaultProps: {
    title: "Offre de lancement : -20 %",
    text: "Profitez du prix réduit avant la fin de l'offre. Livraison partout en Algérie, paiement à la livraison.",
    endsAt: "",
    typography: typographySchema.parse(undefined),
    style: sectionStyleSchema.parse(undefined),
  },
  render: ({ puck, id: _id, ...props }) =>
    createElement(Countdown, { ...props, lang: (puck.metadata as Partial<StorefrontMetadata>).lang ?? "fr", editing: puck.isEditing, now: Date.now() }),
};
