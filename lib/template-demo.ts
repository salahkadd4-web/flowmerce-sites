// lib/template-demo.ts — démonstration d'un modèle de la bibliothèque : ses pages
// (accueil, catalogue, fiche produit, panier, pages légales) remplies de produits de
// démonstration. Rien n'est lu ni écrit en base : ces produits n'existent que dans
// l'aperçu et ne sont jamais copiés dans le catalogue d'un vendeur.

import type { PageLang } from "@/blocks/i18n";
import { toCatalogItem, type CatalogItem } from "@/lib/catalog";
import type { CategoryNode } from "@/lib/categories";
import { WILAYAS } from "@/lib/algeria/wilayas";
import { chromeOf, INHERITED_ROOT_PROPS, kindBlocks, withChrome, type PageKind } from "@/lib/page-kinds";
import type { PageContent } from "@/lib/page-content";
import type { PublicProduct } from "@/lib/product-input";
import { cartPageContent, cataloguePageContent, productPageContent } from "@/lib/product-page";
import type { StorefrontMetadata } from "@/lib/storefront";
import { slugifySubdomain } from "@/lib/subdomain";
import { libraryTemplate, type LibraryTemplate } from "@/templates/library";
import { PRODUCT_PHOTOS, sectorPhoto, type PhotoName } from "@/templates/library/photos";

const PAGES: Record<string, PageKind> = {
  "a-propos": "about",
  contact: "contact",
  faq: "faq",
  "conditions-de-vente": "terms",
  confidentialite: "privacy",
  retours: "returns",
};

export function demoProducts(template: LibraryTemplate, lang: PageLang): PublicProduct[] {
  return template.demo.products.map((product, index) => ({
    id: `demo-${index + 1}`,
    name: lang === "ar" ? template.demo.productNamesAr[index] : product.name,
    description: lang === "ar" ? "" : product.description,
    price: product.price,
    comparePrice: product.compare,
    // Une photo libre du secteur par produit (public/templates/lib-<secteur>/).
    images: [sectorPhoto(template.sectorId, `produit-${(index % PRODUCT_PHOTOS) + 1}` as PhotoName)],
    optionAxes: [],
    variants: [{ id: `demo-${index + 1}-v`, options: {}, inStock: true }],
  }));
}

function demoCategories(template: LibraryTemplate): CategoryNode[] {
  return template.demo.categories.map((name, index) => ({ id: `demo-cat-${index + 1}`, name, slug: slugifySubdomain(name), children: [] }));
}

/** Compte à rebours de la démonstration : une fin d'offre dans trois jours. */
function withDemoOffer(content: PageContent): PageContent {
  const endsAt = new Date(Date.now() + 3 * 86400_000).toISOString();
  return { ...content, content: content.content.map((block) => (block.type === "Countdown" ? { ...block, props: { ...block.props, endsAt } } : block)) };
}

export type DemoPage = { content: PageContent; metadata: StorefrontMetadata };

/**
 * Modèle personnel présenté comme un modèle de la bibliothèque : son propre contenu
 * (dans sa langue), avec les produits de démonstration génériques.
 */
export function personalDemoTemplate(row: { id: string; name: string; siteType: "LANDING" | "STORE"; content: unknown }): LibraryTemplate {
  const generic = libraryTemplate(row.siteType === "STORE" ? "bq-generaliste-1" : "lp-generaliste-1")!;
  const content = row.content as ReturnType<LibraryTemplate["build"]>;
  return { ...generic, id: `perso-${row.id}`, name: row.name, siteType: row.siteType, build: () => content, photo: null };
}

/** Page de la démonstration à l'adresse `path` ("" : accueil), ou null si elle n'existe pas. */
export function demoPage(template: LibraryTemplate, path: string[], lang: PageLang = "fr"): DemoPage | null {
  const store = template.siteType === "STORE";
  const products = demoProducts(template, lang);
  const items: CatalogItem[] = products.map(toCatalogItem);
  const categories = demoCategories(template);
  const home = withDemoOffer(template.build(lang) as unknown as PageContent);
  const metadata: StorefrontMetadata = {
    products: Object.fromEntries(products.map((product) => [product.id, product])),
    catalog: items,
    shipping: WILAYAS.map((w) => ({ wilayaCode: w.code, name: w.fr, nameAr: w.ar, home: 600, office: 400 })),
    lang,
    demo: true,
  };
  const [first, second] = path;

  if (!first) {
    const landingHome = store ? home : { ...home, root: { props: { ...home.root.props, productId: products[0].id } } };
    return { content: landingHome, metadata: { ...metadata, ...(store ? {} : { pageProductId: products[0].id }) } };
  }
  if (store && (first === "catalogue" || (first === "categorie" && second))) {
    const current = first === "categorie" ? categories.find((c) => c.slug === second) : null;
    if (current === undefined) return null;
    const index = current ? categories.indexOf(current) : -1;
    // Démonstration : les produits sont répartis entre les catégories, à tour de rôle.
    const shown = current ? items.filter((_, i) => i % categories.length === index) : items;
    return {
      content: cataloguePageContent(home),
      metadata: {
        ...metadata,
        browse: { items: shown, total: shown.length, page: 1, pageCount: 1, categories, current: current ? { name: current.name, slug: current.slug } : null, query: { q: "", category: current?.slug ?? null, sort: "recent", page: 1 } },
      },
    };
  }
  if (first === "produit" && second && metadata.products[second]) {
    return {
      content: productPageContent(home, second, { store }),
      metadata: { ...metadata, pageProductId: second, related: items.filter((item) => item.id !== second).slice(0, 4) },
    };
  }
  if (store && first === "panier") return { content: cartPageContent(home), metadata };
  const kind = PAGES[first];
  if (store && kind && !second) {
    const root: Record<string, unknown> = { title: "" };
    for (const key of INHERITED_ROOT_PROPS) if (home.root.props[key] !== undefined) root[key] = home.root.props[key];
    const page = withChrome({ root: { props: root }, content: kindBlocks(kind, lang, "") }, chromeOf(home)) as PageContent;
    return { content: page, metadata };
  }
  return null;
}
