import { demoHref } from "@/app/(vendor)/apercu-modele/[id]/[[...path]]/DemoLinks";
import { filterCards, type GalleryCard } from "./TemplateGallery";

const card = (id: string, siteType: "LANDING" | "STORE", sectorId: string, category: string, name: string): GalleryCard => ({
  id, name, siteType, sectorId, category, composition: "Classique", description: "", cover: { image: null, color: "#000000", title: "" }, preview: null,
});
const CARDS = [card("a", "LANDING", "electromenager", "Électroménager", "Cuisine Facile"), card("b", "STORE", "electromenager", "Électroménager", "Électro Plus"), card("c", "LANDING", "mode-femme", "Mode femme", "Grâce Moderne")];

it("filtre par type, secteur, et recherche sans accents", () => {
  expect(filterCards(CARDS, { type: "LANDING", sector: "", query: "" }).map((c) => c.id)).toEqual(["a", "c"]);
  expect(filterCards(CARDS, { type: "LANDING", sector: "mode-femme", query: "" }).map((c) => c.id)).toEqual(["c"]);
  expect(filterCards(CARDS, { type: "STORE", sector: "", query: "electro" }).map((c) => c.id)).toEqual(["b"]);
  expect(filterCards(CARDS, { type: "LANDING", sector: "", query: "grace" }).map((c) => c.id)).toEqual(["c"]);
});

it("la démonstration garde ses liens chez elle, pas les images ni les ancres", () => {
  const base = "/apercu-modele/bq-x-1";
  expect(demoHref("/", base)).toBe(base);
  expect(demoHref("/produit/demo-1", base)).toBe(`${base}/produit/demo-1`);
  expect(demoHref("/catalogue?tri=nom", base)).toBe(`${base}/catalogue?tri=nom`);
  expect(demoHref(`${base}/panier`, base)).toBe(`${base}/panier`);
  expect(demoHref("/media/x.webp", base)).toBe("/media/x.webp");
  expect(demoHref("#commande", base)).toBe("#commande");
  expect(demoHref("https://exemple.dz", base)).toBe("https://exemple.dz");
});
