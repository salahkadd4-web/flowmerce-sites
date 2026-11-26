import { addLine, cartCount, cartSubtotal, parseCart, removeLine, setLineQuantity, type CartLine } from "./cart-lines";

const robe: CartLine = { productId: "p1", variantId: "v1", quantity: 1, name: "Robe", price: 4900, options: { Taille: "M" }, image: null };

it("ajouter le même choix augmente la quantité, sans dépasser 10", () => {
  const once = addLine([], robe);
  expect(addLine(once, { ...robe, quantity: 2 })).toEqual([{ ...robe, quantity: 3 }]);
  expect(addLine([{ ...robe, quantity: 9 }], { ...robe, quantity: 5 })[0].quantity).toBe(10);
});

it("un autre choix du même produit est une autre ligne, 20 lignes au plus", () => {
  const two = addLine([robe], { ...robe, variantId: "v2", options: { Taille: "L" } });
  expect(two).toHaveLength(2);
  const full = Array.from({ length: 20 }, (_, i) => ({ ...robe, variantId: `v${i}` }));
  expect(addLine(full, { ...robe, variantId: "nouveau" })).toHaveLength(20);
});

it("quantité, retrait, total et nombre d'articles", () => {
  const lines = [robe, { ...robe, variantId: "v2", price: 1000, quantity: 2 }];
  expect(setLineQuantity(lines, "v2", 5)[1].quantity).toBe(5);
  expect(setLineQuantity(lines, "v2", 0)).toHaveLength(1);
  expect(removeLine(lines, "v1").map((l) => l.variantId)).toEqual(["v2"]);
  expect(cartSubtotal(lines)).toBe(4900 + 2000);
  expect(cartCount(lines)).toBe(3);
});

it("un panier illisible ou modifié à la main est ramené à ce qui est valable", () => {
  expect(parseCart("pas du json")).toEqual([]);
  expect(parseCart(JSON.stringify([{ productId: "p1" }, robe, { ...robe, variantId: "v9", quantity: 999 }]))).toEqual([robe, { ...robe, variantId: "v9", quantity: 10 }]);
});
