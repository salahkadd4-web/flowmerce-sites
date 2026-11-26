// lib/zod-fr.ts — messages zod en français pour les formulaires du vendeur.
// Les messages écrits dans un schéma (« Donnez un nom au produit ») restent
// prioritaires : zod ne consulte cette carte que pour les messages par défaut.
// Usage : schema.safeParse(input, { errorMap: frenchErrorMap }).

import { z } from "zod";

const NUMBER = new Intl.NumberFormat("fr-FR");
// Espace insécable fine (U+202F) de fr-FR remplacée par une espace : lisible partout.
const format = (value: number | bigint) => NUMBER.format(value).replace(/\s/g, " ");

export const frenchErrorMap: z.ZodErrorMap = (issue) => {
  switch (issue.code) {
    case z.ZodIssueCode.invalid_type:
      if (issue.expected === "integer") return { message: "Nombre entier attendu" };
      if (issue.expected === "number") return { message: "Nombre attendu" };
      if (issue.received === "undefined") return { message: "Champ obligatoire" };
      return { message: "Valeur invalide" };
    case z.ZodIssueCode.too_small:
      if (issue.type === "string") {
        return { message: Number(issue.minimum) <= 1 ? "Champ obligatoire" : `${format(issue.minimum)} caractères au moins` };
      }
      if (issue.type === "number" || issue.type === "bigint") return { message: `${format(issue.minimum)} au minimum` };
      if (issue.type === "array") return { message: `${format(issue.minimum)} au moins` };
      return { message: "Valeur invalide" };
    case z.ZodIssueCode.too_big:
      if (issue.type === "string") return { message: `${format(issue.maximum)} caractères au plus` };
      if (issue.type === "number" || issue.type === "bigint") return { message: `${format(issue.maximum)} au maximum` };
      if (issue.type === "array") return { message: `${format(issue.maximum)} au plus` };
      return { message: "Valeur invalide" };
    case z.ZodIssueCode.invalid_enum_value:
      return { message: "Choix invalide" };
    default:
      return { message: "Valeur invalide" };
  }
};
