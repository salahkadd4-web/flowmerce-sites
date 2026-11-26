import { renderToStaticMarkup } from "react-dom/server";
import { PageRoot } from "@/blocks/root/PageRoot";
import { StickyOrderButton } from "@/blocks/root/StickyOrderButton";
import { themeVariables } from "@/blocks/theme";
import { validatePageContent } from "@/lib/page-content";

describe("thème de la page", () => {
  it("sans réglage, aucune variable : le thème par défaut s'applique", () => {
    expect(themeVariables({})).toEqual({});
  });

  it("une couleur principale claire donne un texte encre sur les boutons, une foncée un texte blanc", () => {
    expect(themeVariables({ brandColor: "#f5c518" })).toMatchObject({ "--color-brand": "#f5c518", "--color-on-brand": "#0f1a3d" });
    expect(themeVariables({ brandColor: "#7a1f3d" })).toMatchObject({ "--color-brand": "#7a1f3d", "--color-on-brand": "#ffffff" });
  });

  it("la teinte foncée et la teinte douce dérivent de la couleur principale", () => {
    const vars = themeVariables({ brandColor: "#808080" });
    expect(vars["--color-brand-dark"]).toBe("#6d6d6d");
    expect(vars["--color-brand-soft"]).toBe("#f2f2f2");
  });

  it("les coins : droits, arrondis (défaut), ronds", () => {
    expect(themeVariables({ corners: "square" })).toMatchObject({ "--radius-control": "0.125rem", "--radius-card": "0.25rem" });
    expect(themeVariables({ corners: "rounded" })).toEqual({});
    expect(themeVariables({ corners: "pill" })).toMatchObject({ "--radius-control": "9999px" });
  });

  it("la racine porte les variables du thème", () => {
    const html = renderToStaticMarkup(<PageRoot brandColor="#7a1f3d">x</PageRoot>);
    expect(html).toContain("--color-brand:#7a1f3d");
  });
});

describe("réglages de la page enregistrés", () => {
  it("accepte couleur, coins et bouton collant valides", () => {
    const result = validatePageContent({
      root: { props: { brandColor: "#7a1f3d", corners: "pill", stickyOrder: true, stickyLabel: "Je commande" } },
      content: [],
    });
    expect(result).toMatchObject({ ok: true, content: { root: { props: { brandColor: "#7a1f3d", corners: "pill", stickyOrder: true, stickyLabel: "Je commande" } } } });
  });

  it("refuse une couleur qui n'est pas #rrggbb, des coins inconnus, un texte trop long", () => {
    expect(validatePageContent({ root: { props: { brandColor: "red;background:url(x)" } }, content: [] }).ok).toBe(false);
    expect(validatePageContent({ root: { props: { corners: "blob" } }, content: [] }).ok).toBe(false);
    expect(validatePageContent({ root: { props: { stickyLabel: "x".repeat(31) } }, content: [] }).ok).toBe(false);
  });

  it("« auto » pour la couleur vaut le thème par défaut", () => {
    const result = validatePageContent({ root: { props: { brandColor: "auto" } }, content: [] });
    expect(result.ok && result.content.root.props.brandColor).toBeUndefined();
  });
});

describe("bouton Commander collant", () => {
  it("mène au formulaire de commande, caché à partir de la largeur tablette", () => {
    const html = renderToStaticMarkup(<StickyOrderButton label="Je commande" lang="fr" />);
    expect(html).toContain('href="#commande"');
    expect(html).toContain("Je commande");
    expect(html).toContain("sm:hidden");
  });

  it("sans texte du vendeur, le texte par défaut dans la langue de la page", () => {
    expect(renderToStaticMarkup(<StickyOrderButton label="" lang="ar" />)).toContain("اطلب الآن");
  });

  it("la racine l'affiche seulement quand il est activé", () => {
    expect(renderToStaticMarkup(<PageRoot stickyOrder>x</PageRoot>)).toContain('href="#commande"');
    expect(renderToStaticMarkup(<PageRoot>x</PageRoot>)).not.toContain('href="#commande"');
  });
});
