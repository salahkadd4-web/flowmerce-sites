import { validatePageContent, type PageContent } from "@/lib/page-content";
import { cartPageContent, productPageContent } from "@/lib/product-page";
import { templateById } from "@/templates";

const home = (validatePageContent(templateById("mode")!.data) as { ok: true; content: PageContent }).content;
const withHeader: PageContent = {
  ...home,
  content: [{ type: "Header", props: { id: "entete", shopName: "Maison Lina", logo: null, links: [], showCart: false, sticky: true } }, ...home.content],
};

it("la page d'un produit : en-tête, fiche produit, formulaire, pied de page de l'accueil", () => {
  const page = productPageContent(withHeader, "p1");
  expect(page.content.map((block) => block.type)).toEqual(["Header", "Product", "OrderForm", "Footer"]);
  expect(page.root.props).toMatchObject({ productId: "p1", lang: "fr", headingFont: "playfair", brandColor: "#111111", stickyOrder: true });
  expect(validatePageContent(page).ok).toBe(true);
});

it("le style de la fiche et du formulaire de l'accueil est repris", () => {
  const page = productPageContent(home, "p1");
  const homeForm = home.content.find((block) => block.type === "OrderForm")!;
  expect(page.content.find((block) => block.type === "OrderForm")?.props.style).toEqual(homeForm.props.style);
});

it("sur un site en arabe, les textes de la page sont en arabe", () => {
  const arabic = { ...home, root: { props: { ...home.root.props, lang: "ar" as const } }, content: home.content.filter((b) => b.type !== "Product" && b.type !== "OrderForm") };
  const page = productPageContent(arabic, "p1");
  expect(page.content.find((block) => block.type === "OrderForm")?.props.submitLabel).toBe("تأكيد الطلب");
});

it("sur une boutique : « Ajouter au panier » à la place du formulaire, sans bouton collé", () => {
  const page = productPageContent(withHeader, "p1", { store: true });
  expect(page.content.map((block) => block.type)).toEqual(["Header", "Product", "AddToCart", "RelatedProducts", "Footer"]);
  expect(page.content[1].props.buttonLabel).toBe("");
  expect(page.root.props.stickyOrder).toBe(false);
});

it("la page du panier : en-tête, panier, pied de page", () => {
  const page = cartPageContent(withHeader);
  expect(page.content.map((block) => block.type)).toEqual(["Header", "Cart", "Footer"]);
  expect(page.root.props).toMatchObject({ lang: "fr", stickyOrder: false });
});
