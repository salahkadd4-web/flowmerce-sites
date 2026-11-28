// Catalogue : grille de produits (tous les produits actifs, ou une sélection), photo,
// nom, prix et prix barré. Chaque carte mène à la page du produit (/produit/<id>).
// Composant serveur, sans JavaScript.

import type { ReactNode } from "react";
import type { PageLang } from "@/blocks/i18n";
import { hasPlainText, SECTION_HEADING } from "@/blocks/plain-text";
import { Section } from "@/blocks/Section";
import { colorProps, DEFAULT_SECTION_STYLE, DEFAULT_TYPOGRAPHY, SECTION_TITLE_SIZES, sectionTone, TEXT_AUTO, TEXT_SIZES } from "@/blocks/style";
import type { CatalogItem } from "@/lib/catalog";
import { ProductCard } from "./ProductCard";
import type { CatalogueProps } from "./schema";

type Props = Omit<CatalogueProps, "id" | "title" | "typography" | "style" | "selection" | "chosen" | "columns"> &
  Partial<Pick<CatalogueProps, "typography" | "style" | "selection" | "chosen" | "columns">> & {
    title: ReactNode;
    items: CatalogItem[];
    lang?: PageLang;
    editing?: boolean;
  };

const DEFAULTS = { tone: "light" as const, className: "", padding: "py-10", width: "max-w-5xl" };

const GRID: Record<CatalogueProps["columns"], string> = {
  "2": "grid-cols-2",
  "3": "grid-cols-2 lg:grid-cols-3",
  "4": "grid-cols-2 sm:grid-cols-3 lg:grid-cols-4",
};

/** Produits à montrer : tous, ou la sélection dans son ordre (sans produit disparu ni doublon). */
export function catalogueItems(items: CatalogItem[], selection: CatalogueProps["selection"], chosen: CatalogueProps["chosen"]): CatalogItem[] {
  if (selection === "all") return items;
  const byId = new Map(items.map((item) => [item.id, item]));
  const seen = new Set<string>();
  return chosen.flatMap(({ productId }) => {
    const item = byId.get(productId);
    if (!item || seen.has(productId)) return [];
    seen.add(productId);
    return [item];
  });
}

export function Catalogue({
  title,
  items,
  selection = "all",
  chosen = [],
  columns = "3",
  lang = "fr",
  editing = false,
  typography = DEFAULT_TYPOGRAPHY,
  style = DEFAULT_SECTION_STYLE,
}: Props) {
  const shown = catalogueItems(items, selection, chosen);
  if (shown.length === 0 && !editing && !hasPlainText(title)) return null;
  if (shown.length === 0 && !editing) return null;
  const tone = sectionTone(style, DEFAULTS.tone);
  const titleColor = colorProps(typography.titleColor, TEXT_AUTO[tone].title);
  const textColor = colorProps(typography.textColor, TEXT_AUTO[tone].text);

  return (
    <Section id="catalogue" style={style} defaults={DEFAULTS} inner="flex flex-col gap-6">
      {hasPlainText(title) && (
        <h2 dir="auto" className={`${SECTION_HEADING} text-center ${SECTION_TITLE_SIZES[typography.titleSize]} ${titleColor.className}`} style={titleColor.style}>
          {title}
        </h2>
      )}
      {shown.length === 0 ? (
        <p className="rounded-control border-2 border-dashed border-current px-4 py-6 text-center text-[14px] opacity-80">
          Aucun produit à montrer : ajoutez vos produits dans Produits (espace vendeur), ou choisissez-les dans les réglages de la section.
        </p>
      ) : (
        <ul className={`m-0 grid list-none gap-4 p-0 ${GRID[columns]}`}>
          {shown.map((item) => (
            <li key={item.id}>
              <ProductCard item={item} lang={lang} tone={tone} nameClass={TEXT_SIZES[typography.textSize]} titleColor={titleColor} textColor={textColor} />
            </li>
          ))}
        </ul>
      )}
    </Section>
  );
}
