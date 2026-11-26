import { z } from "zod";
import { text } from "@/blocks/shared";
import { sectionStyleSchema, typographySchema } from "@/blocks/style";

// L'Algérie est à UTC+1 toute l'année (pas d'heure d'été) : le vendeur saisit l'heure
// d'Alger, la date est enregistrée en ISO (UTC).
const ALGIERS_OFFSET_MS = 60 * 60 * 1000;
const LOCAL_INPUT = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/;

/** « 2026-12-31T23:59 » (heure d'Alger, champ datetime-local) → ISO, ou "" si invalide. */
export function algiersInputToIso(input: string): string {
  const match = LOCAL_INPUT.exec(input);
  if (!match) return "";
  const [, y, m, d, h, min] = match.map(Number);
  const time = Date.UTC(y, m - 1, d, h, min) - ALGIERS_OFFSET_MS;
  return Number.isNaN(time) ? "" : new Date(time).toISOString();
}

/** ISO → valeur d'un champ datetime-local à l'heure d'Alger, ou "" si invalide. */
export function isoToAlgiersInput(iso: string): string {
  const time = Date.parse(iso);
  return Number.isNaN(time) ? "" : new Date(time + ALGIERS_OFFSET_MS).toISOString().slice(0, 16);
}

export const countdownSchema = z.object({
  id: z.string(),
  title: text(120),
  text: text(300),
  // "" : pas encore de date (la section n'est pas affichée sur le site).
  endsAt: z.union([z.literal(""), z.string().datetime()]),
  typography: typographySchema,
  style: sectionStyleSchema,
});

export type CountdownProps = z.infer<typeof countdownSchema>;

export const COUNTDOWN_FIELD_LABELS: Record<keyof CountdownProps, string> = {
  id: "Identifiant",
  title: "Titre",
  text: "Texte",
  endsAt: "Fin de l'offre",
  typography: "Texte",
  style: "Style",
};
