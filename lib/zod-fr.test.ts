import { z } from "zod";
import { frenchErrorMap } from "@/lib/zod-fr";

const messageOf = (schema: z.ZodTypeAny, value: unknown) => {
  const result = schema.safeParse(value, { errorMap: frenchErrorMap });
  return result.success ? null : result.error.issues[0]?.message;
};

it("traduit les longueurs de texte", () => {
  expect(messageOf(z.string().max(30), "x".repeat(31))).toBe("30 caractères au plus");
  expect(messageOf(z.string().min(1), "")).toBe("Champ obligatoire");
  expect(messageOf(z.string().min(5), "abc")).toBe("5 caractères au moins");
});

it("traduit les bornes des nombres, avec l'espace des milliers", () => {
  expect(messageOf(z.number().max(100_000), 100_001)).toBe("100 000 au maximum");
  expect(messageOf(z.number().min(0), -1)).toBe("0 au minimum");
  expect(messageOf(z.number().int(), 1.5)).toBe("Nombre entier attendu");
  expect(messageOf(z.number(), "12")).toBe("Nombre attendu");
});

it("garde les messages écrits dans le schéma", () => {
  expect(messageOf(z.string().min(1, "Donnez un nom au produit"), "")).toBe("Donnez un nom au produit");
});
