// Réglages de la page (racine Puck) : titre de l'onglet, langue, polices, thème et
// bouton « Commander » collant. Le « Produit de la page » est ajouté côté éditeur
// (editor-config.ts).

import type { Config } from "@puckeditor/core";
import { createElement, type ReactNode } from "react";
import { colorField } from "@/blocks/fields/editor-fields";
import { FONT_IDS, FONT_LABELS, isFontId } from "@/blocks/fonts";
import { isPageLang } from "@/blocks/i18n";
import { HEX_COLOR, isCorners } from "@/blocks/theme";
import { PageRoot } from "./PageRoot";

const FONT_OPTIONS = FONT_IDS.map((id) => ({ label: FONT_LABELS[id], value: id }));

type RootRenderProps = {
  children?: ReactNode;
  lang?: unknown;
  headingFont?: unknown;
  bodyFont?: unknown;
  brandColor?: unknown;
  corners?: unknown;
  stickyOrder?: unknown;
  stickyLabel?: unknown;
};

export const rootConfig: NonNullable<Config["root"]> = {
  fields: {
    title: { type: "text", label: "Titre de la page (onglet du navigateur)" },
    description: { type: "textarea", label: "Description pour Google et les réseaux sociaux (160 caractères)" },
    lang: {
      type: "radio",
      label: "Langue de la page",
      options: [
        { label: "Français", value: "fr" },
        { label: "العربية", value: "ar" },
      ],
    },
    brandColor: colorField("Couleur principale (boutons et accents)", { auto: true }) as never,
    corners: {
      type: "radio",
      label: "Forme des coins",
      options: [
        { label: "Droits", value: "square" },
        { label: "Arrondis", value: "rounded" },
        { label: "Ronds", value: "pill" },
      ],
    },
    headingFont: { type: "select", label: "Police des titres", options: FONT_OPTIONS },
    bodyFont: { type: "select", label: "Police du texte", options: FONT_OPTIONS },
    stickyOrder: {
      type: "radio",
      label: "Bouton « Commander » collé en bas du téléphone",
      options: [
        { label: "Affiché", value: true },
        { label: "Masqué", value: false },
      ],
    },
    stickyLabel: { type: "text", label: "Texte du bouton collé (vide : « Commander »)" },
  },
  defaultProps: {
    title: "",
    description: "",
    lang: "fr",
    headingFont: "system",
    bodyFont: "system",
    brandColor: "auto",
    corners: "rounded",
    stickyOrder: false,
    stickyLabel: "",
  },
  render: ({ children, lang, headingFont, bodyFont, brandColor, corners, stickyOrder, stickyLabel }: RootRenderProps) =>
    createElement(
      PageRoot,
      {
        lang: isPageLang(lang) ? lang : "fr",
        headingFont: isFontId(headingFont) ? headingFont : "system",
        bodyFont: isFontId(bodyFont) ? bodyFont : "system",
        brandColor: typeof brandColor === "string" && HEX_COLOR.test(brandColor) ? brandColor : undefined,
        corners: isCorners(corners) ? corners : undefined,
        stickyOrder: stickyOrder === true,
        stickyLabel: typeof stickyLabel === "string" ? stickyLabel.slice(0, 30) : "",
      },
      children,
    ),
};
