import { restoreVersion } from "./restore-version";

type Page = { root: { props: Record<string, unknown> }; content: { type: string; props: Record<string, unknown> }[] };

it("reprend la version publiée en gardant le titre d'onglet et le produit actuels", () => {
  const current: Page = { root: { props: { title: "Nouveau titre", productId: "p2", lang: "fr" } }, content: [] };
  const version: Page = {
    root: { props: { title: "Ancien", productId: "p1", lang: "ar" } },
    content: [
      { type: "Hero", props: { id: "h" } },
      { type: "Footer", props: { id: "f" } },
    ],
  };
  const next = restoreVersion(current, version) as Page;
  expect(next.content.map((b) => b.type)).toEqual(["Hero", "Footer"]);
  expect(next.root.props).toEqual({ title: "Nouveau titre", productId: "p2", lang: "ar" });
});

it("garde ceux de la version quand la page n'en a pas", () => {
  const next = restoreVersion({ root: { props: {} }, content: [] }, { root: { props: { title: "Ancien" } }, content: [] }) as Page;
  expect(next.root.props.title).toBe("Ancien");
});
