import { renderToStaticMarkup } from "react-dom/server";
import type { Data } from "@puckeditor/core";
import { Render } from "@puckeditor/core/rsc";
import { puckConfig } from "@/blocks/puck.config";
import { PUBLIC_FIELD_TRANSFORMS } from "@/blocks/render-transforms";
import { LIBRARY } from "@/templates/library";
import { demoPage } from "./template-demo";

const landing = LIBRARY.find((t) => t.siteType === "LANDING")!;
const store = LIBRARY.find((t) => t.siteType === "STORE")!;
const render = (page: NonNullable<ReturnType<typeof demoPage>>) =>
  renderToStaticMarkup(<Render config={puckConfig} fieldTransforms={PUBLIC_FIELD_TRANSFORMS} data={page.content as unknown as Data} metadata={page.metadata} />);

it("une landing page : son produit de démonstration et le formulaire, en mode démonstration", () => {
  const page = demoPage(landing, [])!;
  expect(page.metadata).toMatchObject({ demo: true, pageProductId: "demo-1" });
  const html = render(page);
  expect(html).toContain(landing.demo.products[0].name);
  expect(html).toContain('id="commande"');
});

it("une boutique : accueil avec catalogue, page catalogue, catégorie, fiche produit, panier et pages légales", () => {
  expect(render(demoPage(store, [])!)).toContain(store.demo.products[0].name);
  const catalogue = demoPage(store, ["catalogue"])!;
  expect(catalogue.metadata.browse?.items).toHaveLength(store.demo.products.length);
  const slug = catalogue.metadata.browse!.categories[0].slug;
  expect(demoPage(store, ["categorie", slug])?.metadata.browse?.current?.slug).toBe(slug);
  const product = demoPage(store, ["produit", "demo-2"])!;
  expect(product.content.content.map((b) => b.type)).toContain("AddToCart");
  expect(product.metadata.related?.map((i) => i.id)).not.toContain("demo-2");
  expect(demoPage(store, ["panier"])?.content.content.map((b) => b.type)).toContain("Cart");
  for (const slug of ["a-propos", "contact", "faq", "conditions-de-vente", "confidentialite", "retours"]) expect(demoPage(store, [slug]), slug).not.toBeNull();
});

it("une adresse inconnue n'existe pas dans la démonstration", () => {
  expect(demoPage(store, ["inconnue"])).toBeNull();
  expect(demoPage(store, ["produit", "vrai-produit"])).toBeNull();
  expect(demoPage(landing, ["catalogue"])).toBeNull();
});

it("le compte à rebours de la démonstration a une date de fin", () => {
  const withCountdown = LIBRARY.find((t) => t.build("fr").content.some((b) => b.type === "Countdown"))!;
  const block = demoPage(withCountdown, [])!.content.content.find((b) => b.type === "Countdown")!;
  expect(Date.parse(String(block.props.endsAt))).toBeGreaterThan(Date.now());
});

it("en arabe aussi", () => {
  const page = demoPage(store, ["catalogue"], "ar")!;
  expect(page.content.root.props.lang).toBe("ar");
  expect(page.metadata.browse?.items[0].name).toBe(store.demo.productNamesAr[0]);
});
