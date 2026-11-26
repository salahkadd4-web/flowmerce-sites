import { renderToStaticMarkup } from "react-dom/server";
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
