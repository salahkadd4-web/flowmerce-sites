import { LAST_STEP, stepBlocker, stepOfField, STEPS } from "./wizard-steps";

it("quatre étapes : boutique, modèle, produit, livraison", () => {
  expect(STEPS.map((step) => step.label)).toEqual(["Boutique", "Modèle", "Produit", "Livraison"]);
});

it("une erreur du serveur ramène à l'étape de son champ", () => {
  expect(stepOfField("subdomain")).toBe(0);
  expect(stepOfField("template")).toBe(1);
  expect(stepOfField("comparePrice")).toBe(2);
  expect(stepOfField("shippingOffice")).toBe(3);
  expect(stepOfField(undefined)).toBe(LAST_STEP);
});

it("la première étape demande un nom et une adresse ; les autres sont facultatives", () => {
  expect(stepBlocker(0, { name: " ", subdomain: "x" })).toBe("Donnez un nom à votre site");
  expect(stepBlocker(0, { name: "Boutique", subdomain: "" })).toBe("Choisissez l'adresse du site");
  expect(stepBlocker(0, { name: "Boutique", subdomain: "boutique" })).toBeNull();
  expect(stepBlocker(2, { name: "", subdomain: "" })).toBeNull();
});
