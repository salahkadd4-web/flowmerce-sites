// Sections internes de la boutique (jamais posées par le vendeur, absentes de
// BLOCK_TYPES) : la page du catalogue et les produits similaires. Leurs données
// arrivent par la metadata de Puck (lib/storefront.ts).

import type { ComponentConfig } from "@puckeditor/core";
import { createElement } from "react";
import type { StorefrontMetadata } from "@/lib/storefront";
import { CatalogBrowser } from "./CatalogBrowser";
import { RelatedProducts } from "./RelatedProducts";

export const catalogBrowserConfig: ComponentConfig<Record<string, never>> = {
  label: "Catalogue (page)",
  fields: {},
  render: ({ puck }) => {
    const metadata = puck.metadata as Partial<StorefrontMetadata>;
    return metadata.browse ? createElement(CatalogBrowser, { browse: metadata.browse, lang: metadata.lang ?? "fr" }) : createElement("div");
  },
};

export const relatedProductsConfig: ComponentConfig<Record<string, never>> = {
  label: "Produits similaires",
  fields: {},
  render: ({ puck }) => {
    const metadata = puck.metadata as Partial<StorefrontMetadata>;
    return createElement(RelatedProducts, { items: metadata.related ?? [], lang: metadata.lang ?? "fr" });
  },
};
