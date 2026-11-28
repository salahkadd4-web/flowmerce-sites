// blocks/puck.config.ts — configuration Puck unique.
// Partagée par l'éditeur (<Puck>, client) et le rendu public (Render de
// @puckeditor/core/rsc, serveur) : chaque bloc est écrit une seule fois.

import type { Config } from "@puckeditor/core";
import { footerConfig } from "@/blocks/footer/config";
import { heroConfig } from "@/blocks/hero/config";
import { imageConfig } from "@/blocks/image/config";
import { imageTextConfig } from "@/blocks/image-text/config";
import { orderFormConfig } from "@/blocks/order-form/config";
import { productConfig } from "@/blocks/product/config";
import { rootConfig } from "@/blocks/root/config";
import { textConfig } from "@/blocks/text/config";
import { countdownConfig } from "@/blocks/countdown/config";
import { addToCartConfig, cartConfig } from "@/blocks/cart/config";
import { catalogueConfig } from "@/blocks/catalogue/config";
import { catalogBrowserConfig, relatedProductsConfig } from "@/blocks/catalogue/internal-config";
import { faqConfig } from "@/blocks/faq/config";
import { headerConfig } from "@/blocks/header/config";
import { featuresConfig } from "@/blocks/features/config";
import { reviewsConfig } from "@/blocks/reviews/config";
import { sizeGuideConfig } from "@/blocks/size-guide/config";

export const puckConfig: Config = {
  components: {
    Header: headerConfig,
    Hero: heroConfig,
    Product: productConfig,
    Catalogue: catalogueConfig,
    Text: textConfig,
    OrderForm: orderFormConfig,
    Image: imageConfig,
    ImageText: imageTextConfig,
    Footer: footerConfig,
    Features: featuresConfig,
    Reviews: reviewsConfig,
    Faq: faqConfig,
    Countdown: countdownConfig,
    SizeGuide: sizeGuideConfig,
    // Internes à la boutique (page produit, panier) : jamais dans la liste du vendeur.
    AddToCart: addToCartConfig,
    Cart: cartConfig,
    CatalogBrowser: catalogBrowserConfig,
    RelatedProducts: relatedProductsConfig,
  } as Config["components"],
  root: rootConfig,
};
