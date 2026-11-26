import { renderToStaticMarkup } from "react-dom/server";
import { catalogueConfig } from "@/blocks/catalogue/config";
import { Catalogue } from "@/blocks/catalogue/Catalogue";
import { headerConfig } from "@/blocks/header/config";
import { Header } from "@/blocks/header/Header";
import { BLOCK_SCHEMAS, BLOCK_TYPES } from "@/blocks/schemas";

describe("En-tête", () => {
  const props = { ...headerConfig.defaultProps!, shopName: "Maison Lina", links: [{ label: "À propos", href: "/a-propos" }, { label: "Contact", href: "/contact" }] };

  it("réglages par défaut valides et enregistrés", () => {
    expect(BLOCK_TYPES).toContain("Header");
    expect(BLOCK_SCHEMAS.Header.safeParse({ id: "x", ...headerConfig.defaultProps }).success).toBe(true);
  });

  it("le nom de la boutique mène à l'accueil, les liens aux pages", () => {
    const html = renderToStaticMarkup(<Header {...props} />);
    expect(html).toContain("<header");
    expect(html).toMatch(/<a[^>]*href="\/"[^>]*><span[^>]*>Maison Lina<\/span><\/a>/);
    expect(html).toContain('href="/a-propos"');
    expect(html).toContain("<nav");
  });

  it("sur téléphone, le menu se replie sans JavaScript", () => {
    const html = renderToStaticMarkup(<Header {...props} />);
    expect(html).toContain("<details");
    expect(html).toContain("Menu");
  });

  it("n'affiche jamais un lien dangereux ni un lien sans texte", () => {
    const html = renderToStaticMarkup(<Header {...props} links={[{ label: "Piège", href: "javascript:alert(1)" }, { label: "", href: "/contact" }]} />);
    expect(html).not.toContain("javascript");
    expect(html).not.toContain("Piège");
    expect(html).not.toContain("<nav");
  });

  it("le panier : une icône vers /panier, libellé dans la langue de la page", () => {
    const html = renderToStaticMarkup(<Header {...props} showCart lang="ar" />);
    expect(html).toContain('href="/panier"');
    expect(html).toContain("السلة");
    expect(renderToStaticMarkup(<Header {...props} showCart={false} />)).not.toContain('href="/panier"');
  });

  it("collé en haut de l'écran quand c'est demandé", () => {
    expect(renderToStaticMarkup(<Header {...props} sticky />)).toContain("sticky");
    expect(renderToStaticMarkup(<Header {...props} sticky={false} />)).not.toContain("sticky top-0");
  });
});

describe("Catalogue", () => {
  const ITEMS = [
    { id: "p1", name: "Robe lin", price: 4900, comparePrice: 6900, image: { url: "/media/" + "a".repeat(32) + ".webp", width: 800, height: 1000 }, inStock: true },
    { id: "p2", name: "Chemise", price: 3200, comparePrice: null, image: null, inStock: false },
    { id: "p3", name: "Pantalon", price: 4100, comparePrice: null, image: null, inStock: true },
  ];

  it("réglages par défaut valides et enregistrés", () => {
    expect(BLOCK_TYPES).toContain("Catalogue");
    expect(BLOCK_SCHEMAS.Catalogue.safeParse({ id: "x", ...catalogueConfig.defaultProps }).success).toBe(true);
  });

  it("tous les produits : une carte par produit, vers sa page, avec prix et prix barré", () => {
    const html = renderToStaticMarkup(<Catalogue {...catalogueConfig.defaultProps!} items={ITEMS} />);
    expect(html.match(/href="\/produit\//g)).toHaveLength(3);
    expect(html).toContain('href="/produit/p1"');
    expect(html).toContain("4\u00a0900\u00a0DA");
    expect(html).toContain("<s");
    expect(html).toContain("Rupture de stock");
  });

  it("une sélection : dans l'ordre choisi, sans produit disparu", () => {
    const html = renderToStaticMarkup(
      <Catalogue {...catalogueConfig.defaultProps!} selection="chosen" chosen={[{ productId: "p3" }, { productId: "inconnu" }, { productId: "p1" }]} items={ITEMS} />,
    );
    expect([...html.matchAll(/href="\/produit\/(\w+)"/g)].map((m) => m[1])).toEqual(["p3", "p1"]);
  });

  it("sans produit : rien sur le site, un rappel dans l'éditeur", () => {
    expect(renderToStaticMarkup(<Catalogue {...catalogueConfig.defaultProps!} title="" items={[]} />)).toBe("");
    expect(renderToStaticMarkup(<Catalogue {...catalogueConfig.defaultProps!} items={[]} editing />)).toContain("Produits");
  });

  it("en arabe, prix en د.ج", () => {
    expect(renderToStaticMarkup(<Catalogue {...catalogueConfig.defaultProps!} items={ITEMS} lang="ar" />)).toContain("د.ج");
  });
});
