// Étapes de l'assistant « Créer un site » et champ → étape, pour revenir à l'étape
// d'une erreur renvoyée par le serveur.

import type { CreateSiteField } from "@/lib/site-create";

export const STEPS = [
  { id: "boutique", label: "Boutique" },
  { id: "modele", label: "Modèle" },
  { id: "produit", label: "Produit" },
  { id: "livraison", label: "Livraison" },
] as const;

export const LAST_STEP = STEPS.length - 1;

const FIELD_STEPS: Record<CreateSiteField, number> = {
  name: 0,
  subdomain: 0,
  phone: 0,
  template: 1,
  productName: 2,
  price: 2,
  comparePrice: 2,
  stock: 2,
  shippingHome: 3,
  shippingOffice: 3,
};

/** Étape où se trouve le champ en erreur (la dernière si le champ est inconnu). */
export function stepOfField(field: CreateSiteField | undefined): number {
  return field ? FIELD_STEPS[field] ?? LAST_STEP : LAST_STEP;
}

/** Ce qui manque pour quitter une étape ; null si on peut continuer. */
export function stepBlocker(step: number, values: { name: string; subdomain: string }): string | null {
  if (step === 0 && !values.name.trim()) return "Donnez un nom à votre site";
  if (step === 0 && !values.subdomain.trim()) return "Choisissez l'adresse du site";
  return null;
}
