import { LIBRARY } from "@/templates/library";
import { GENERATOR_CONTRACT_VERSION, validateGeneratedSite } from "./generator-contract";

const home = LIBRARY.find((t) => t.siteType === "STORE")!.build("fr");

it("un site valide (accueil + page) passe, au format de l'éditeur", () => {
  const result = validateGeneratedSite({
    contractVersion: GENERATOR_CONTRACT_VERSION,
    pages: [
      { slug: "", title: "Accueil", content: home },
      { slug: "a-propos", title: "À propos", content: { root: { props: {} }, content: [] } },
    ],
  });
  expect(result.ok).toBe(true);
});

it("refuse du code, une section interne, un lien dangereux, une adresse réservée ou un accueil manquant", () => {
  const evil = structuredClone(home);
  evil.content[0].props.links = [{ label: "x", href: "javascript:alert(1)" }];
  const result = validateGeneratedSite({
    contractVersion: GENERATOR_CONTRACT_VERSION,
    pages: [
      { slug: "panier", title: "Panier", content: { root: { props: {} }, content: [] } },
      { slug: "promo", title: "Promo", content: { root: { props: {} }, content: [{ type: "Cart", props: { id: "x" } }] } },
      { slug: "x", title: "X", content: evil },
      { slug: "script", title: "S", content: "<script>alert(1)</script>" },
    ],
  });
  expect(result.ok).toBe(false);
  if (result.ok) return;
  const text = result.errors.join(" | ");
  for (const part of ["adresse invalide", "section inconnue (Cart)", "Lien", "Accueil manquant"]) expect(text).toContain(part);
});

it("refuse une version de contrat inconnue", () => {
  expect(validateGeneratedSite({ contractVersion: 99, pages: [] })).toEqual({ ok: false, errors: ["Version du contrat inconnue"] });
});
