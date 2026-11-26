import { launchChecklist } from "./launch-checklist";

const READY_PAGE = {
  root: { props: { productId: "p1" } },
  content: [
    { type: "OrderForm", props: { id: "f" } },
    { type: "Footer", props: { id: "pied", phone: "0555 12 34 56" } },
  ],
};

const base = { siteId: "s1", pageId: "pg1", draft: READY_PAGE, activeProductIds: new Set(["p1"]), shippingCount: 58, status: "PUBLISHED" as const };

it("un site complet et publié est prêt à vendre", () => {
  const list = launchChecklist(base);
  expect(list.items.every((item) => item.done)).toBe(true);
  expect(list).toMatchObject({ done: 5, total: 5, ready: true });
});

it("chaque point manquant mène à l'endroit où le régler", () => {
  const list = launchChecklist({
    ...base,
    draft: { root: { props: {} }, content: [{ type: "Footer", props: { id: "pied", phone: "" } }] },
    shippingCount: 0,
    status: "DRAFT",
  });
  expect(list.ready).toBe(false);
  expect(list.items.filter((item) => !item.done).map((item) => [item.id, item.href])).toEqual([
    ["product", "/edit/pg1"],
    ["form", "/edit/pg1"],
    ["shipping", "/sites/s1/livraison"],
    ["phone", "/edit/pg1"],
    ["published", "/edit/pg1"],
  ]);
});

it("un produit désactivé ou supprimé ne compte pas", () => {
  const list = launchChecklist({ ...base, activeProductIds: new Set() });
  expect(list.items.find((item) => item.id === "product")?.done).toBe(false);
});

it("un brouillon illisible ne fait pas planter la liste", () => {
  expect(launchChecklist({ ...base, draft: "n'importe quoi" }).done).toBe(2);
});

it("boutique : au moins un produit actif, pas de produit de la page ni de formulaire", () => {
  const store = { ...base, siteType: "STORE" as const, draft: { root: { props: {} }, content: [{ type: "Footer", props: { id: "pied", phone: "05" } }] } };
  const list = launchChecklist(store);
  expect(list.items.map((item) => item.id)).toEqual(["catalog", "shipping", "phone", "published", "pages"]);
  expect(list.ready).toBe(true);
  const empty = launchChecklist({ ...store, activeProductIds: new Set() });
  expect(empty.items[0]).toMatchObject({ id: "catalog", done: false, href: "/produits/new" });
});

it("boutique : les autres pages du menu doivent être publiées", () => {
  const store = { ...base, siteType: "STORE" as const, draftPages: 2 };
  const list = launchChecklist(store);
  expect(list.items.find((item) => item.id === "pages")).toMatchObject({ done: false, href: "/sites/s1/pages", label: "Publier les pages du site (2 en brouillon)" });
  expect(launchChecklist({ ...store, draftPages: 0 }).items.find((item) => item.id === "pages")?.done).toBe(true);
});
