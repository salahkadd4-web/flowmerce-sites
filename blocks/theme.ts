// blocks/theme.ts — thème d'une page : couleur principale et forme des coins.
//
// Appliqué par variables CSS sur la racine de la page (blocks/root/PageRoot.tsx) :
// les classes du thème (bg-brand, text-on-brand, rounded-control…) les lisent.
// Seules des valeurs validées (#rrggbb, liste fermée) deviennent des variables (§7).

import { isDarkColor, luminance } from "@/blocks/style";

export const CORNERS = ["square", "rounded", "pill"] as const;
export type Corners = (typeof CORNERS)[number];

export function isCorners(value: unknown): value is Corners {
  return typeof value === "string" && (CORNERS as readonly string[]).includes(value);
}

export const HEX_COLOR = /^#[0-9a-f]{6}$/i;

export type PageTheme = { brandColor?: string; corners?: Corners };

const INK = "#0f1a3d";
const WHITE = "#ffffff";

function mix(hex: string, target: number, amount: number): string {
  const n = Number.parseInt(hex.slice(1), 16);
  const channels = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((c) => Math.round(c + (target - c) * amount));
  return `#${channels.map((c) => c.toString(16).padStart(2, "0")).join("")}`;
}

// Texte de couleur principale sur fond blanc : lisible (4,5:1) sous cette luminance.
const READABLE_ON_WHITE = 0.18;

const RADII: Record<Exclude<Corners, "rounded">, Record<string, string>> = {
  square: { "--radius-control": "0.125rem", "--radius-card": "0.25rem", "--radius-block": "0.375rem" },
  pill: { "--radius-control": "9999px", "--radius-card": "1.5rem", "--radius-block": "2rem" },
};

/** Variables CSS du thème ; vide quand la page garde le thème par défaut. */
export function themeVariables(theme: PageTheme): Record<string, string> {
  const vars: Record<string, string> = {};
  if (theme.brandColor && HEX_COLOR.test(theme.brandColor)) {
    const brand = theme.brandColor.toLowerCase();
    const dark = mix(brand, 0, 0.15);
    vars["--color-brand"] = brand;
    vars["--color-brand-dark"] = dark;
    vars["--color-brand-ink"] = luminance(dark) < READABLE_ON_WHITE ? dark : INK;
    vars["--color-brand-soft"] = mix(brand, 255, 0.9);
    vars["--color-on-brand"] = isDarkColor(brand) ? WHITE : INK;
  }
  if (theme.corners && theme.corners !== "rounded" && RADII[theme.corners]) Object.assign(vars, RADII[theme.corners]);
  return vars;
}
