import type { ComponentConfig } from "@puckeditor/core";
import { createElement } from "react";
import { styleField, typographyField } from "@/blocks/fields/groups";
import { sectionStyleSchema, typographySchema } from "@/blocks/style";
import { MAX_SIZE_ROWS, SIZE_COLUMNS, type SizeGuideProps } from "./schema";
import { SizeGuide } from "./SizeGuide";

type Props = Omit<SizeGuideProps, "id">;

const cells = Object.fromEntries(SIZE_COLUMNS.map((column, index) => [column, { type: "text" as const, label: `Colonne ${index + 1}` }]));

const row = (c1: string, c2: string, c3: string, c4: string) => ({ c1, c2, c3, c4, c5: "" });

export const sizeGuideConfig: ComponentConfig<Props> = {
  label: "Guide des tailles",
  fields: {
    title: { type: "text", label: "Titre", contentEditable: true },
    headers: { type: "object", label: "En-têtes des colonnes", objectFields: cells as never },
    rows: {
      type: "array",
      label: "Lignes",
      max: MAX_SIZE_ROWS,
      arrayFields: cells as never,
      defaultItemProps: row("", "", "", ""),
      getItemSummary: (item) => item.c1 || "Ligne",
    },
    note: { type: "textarea", label: "Conseil" },
    typography: typographyField(),
    style: styleField(),
  },
  defaultProps: {
    title: "Guide des tailles",
    headers: row("Taille", "Tour de poitrine (cm)", "Tour de taille (cm)", "Tour de hanches (cm)"),
    rows: [row("S", "84-88", "66-70", "90-94"), row("M", "88-92", "70-74", "94-98"), row("L", "92-98", "74-80", "98-104"), row("XL", "98-104", "80-86", "104-110")],
    note: "Entre deux tailles ? Prenez la taille au-dessus. Un doute : appelez-nous avant de commander.",
    typography: typographySchema.parse(undefined),
    style: sectionStyleSchema.parse(undefined),
  },
  render: ({ puck: _puck, id: _id, ...props }) => createElement(SizeGuide, props),
};
