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

export function productPageContent(home: PageContent, productId: string): PageContent {
  const lang: PageLang = home.root.props.lang ?? "fr";
  const text = TEXTS[lang];
  const find = (type: string) => home.content.find((block) => block.type === type);
  const homeProduct = find("Product")?.props ?? {};
  const homeForm = find("OrderForm")?.props ?? {};

  const product: PageBlock = {
    type: "Product",
    props: { ...productConfig.defaultProps, ...homeProduct, id: "produit", buttonLabel: text.button },
  };
  const form: PageBlock = {
    type: "OrderForm",
    props: { ...orderFormConfig.defaultProps, ...homeForm, id: "formulaire", title: text.title, submitLabel: text.submit },
  };

  return {
    root: { props: { ...home.root.props, productId, stickyOrder: true } },
    content: [...home.content.filter((b) => b.type === "Header"), product, form, ...home.content.filter((b) => b.type === "Footer")],
  };
}
