// lib/product-page.ts — contenu de la page d'un produit (/produit/<id>) : l'en-tête, le
// thème et le pied de page de l'accueil, la fiche du produit et le formulaire de
// commande. La fiche et le formulaire reprennent le style de ceux de l'accueil
// quand il en a, sinon les réglages par défaut. Fonction pure.

import { orderFormConfig } from "@/blocks/order-form/config";
import { productConfig } from "@/blocks/product/config";
import type { PageLang } from "@/blocks/i18n";
import type { PageBlock, PageContent } from "@/lib/page-content";

const TEXTS: Record<PageLang, { button: string; title: string; submit: string }> = {
  fr: { button: "Commander maintenant", title: "Commandez maintenant, payez à la livraison", submit: "Confirmer la commande" },
  ar: { button: "اطلب الآن", title: "اطلب الآن وادفع عند الاستلام", submit: "تأكيد الطلب" },
};

const chrome = (home: PageContent, type: "Header" | "Footer") => home.content.filter((block) => block.type === type);

/** Page du panier (boutique) : l'en-tête, le panier et son formulaire, le pied de page. */
export function cartPageContent(home: PageContent): PageContent {
  return {
    root: { props: { ...home.root.props, productId: undefined, stickyOrder: false } },
    content: [...chrome(home, "Header"), { type: "Cart", props: { id: "panier" } }, ...chrome(home, "Footer")],
  };
}

/** Page du catalogue (boutique) : l'en-tête, la recherche et la grille, le pied de page. */
export function cataloguePageContent(home: PageContent): PageContent {
  return {
    root: { props: { ...home.root.props, productId: undefined, stickyOrder: false } },
    content: [...chrome(home, "Header"), { type: "CatalogBrowser", props: { id: "catalogue-page" } }, ...chrome(home, "Footer")],
  };
}

/** store : boutique, le produit s'ajoute au panier au lieu d'être commandé sur la page. */
export function productPageContent(home: PageContent, productId: string, options: { store?: boolean } = {}): PageContent {
  const lang: PageLang = home.root.props.lang ?? "fr";
  const text = TEXTS[lang];
  const find = (type: string) => home.content.find((block) => block.type === type);
  const homeProduct = find("Product")?.props ?? {};
  const homeForm = find("OrderForm")?.props ?? {};

  const product: PageBlock = {
    type: "Product",
    // Boutique : pas de bouton vers le formulaire, « Ajouter au panier » suit la fiche.
    props: { ...productConfig.defaultProps, ...homeProduct, id: "produit", buttonLabel: options.store ? "" : text.button },
  };
  if (options.store) {
    return {
      root: { props: { ...home.root.props, productId, stickyOrder: false } },
      content: [
        ...chrome(home, "Header"),
        product,
        { type: "AddToCart", props: { id: "ajout", button: homeForm.button ?? homeProduct.button } },
        { type: "RelatedProducts", props: { id: "similaires" } },
        ...chrome(home, "Footer"),
      ],
    };
  }
  const form: PageBlock = {
    type: "OrderForm",
    props: { ...orderFormConfig.defaultProps, ...homeForm, id: "formulaire", title: text.title, submitLabel: text.submit },
  };

  return {
    root: { props: { ...home.root.props, productId, stickyOrder: true } },
    content: [...home.content.filter((b) => b.type === "Header"), product, form, ...home.content.filter((b) => b.type === "Footer")],
  };
}
