// Sections internes de la boutique, construites par le site et jamais posées par le
// vendeur (absentes de BLOCK_TYPES : un contenu enregistré qui les contiendrait
// serait refusé) : « Ajouter au panier » sur la page d'un produit, et le panier.

import type { ComponentConfig } from "@puckeditor/core";
import { createElement } from "react";
import { buttonProps, buttonStyleSchema, type ButtonStyle } from "@/blocks/style";
import type { StorefrontMetadata } from "@/lib/storefront";
import { AddToCart } from "./AddToCart";
import { CartView } from "./CartView";

export const addToCartConfig: ComponentConfig<{ button?: ButtonStyle }> = {
  label: "Ajouter au panier",
  fields: {},
  render: ({ puck, button }) => {
    const metadata = puck.metadata as Partial<StorefrontMetadata>;
    const product = (metadata.pageProductId && metadata.products?.[metadata.pageProductId]) || null;
    if (!product) return createElement("div");
    const style = buttonProps(buttonStyleSchema.parse(button ?? { size: "l" }), "light");
    return createElement(
      "section",
      { className: "px-4 pb-10" },
      createElement("div", { className: "mx-auto max-w-3xl" }, createElement(AddToCart, { product, lang: metadata.lang ?? "fr", buttonClass: style })),
    );
  },
};

export const cartConfig: ComponentConfig<Record<string, never>> = {
  label: "Panier",
  fields: {},
  render: ({ puck }) => {
    const metadata = puck.metadata as Partial<StorefrontMetadata>;
    return createElement(CartView, { shipping: metadata.shipping ?? [], lang: metadata.lang ?? "fr" });
  },
};
