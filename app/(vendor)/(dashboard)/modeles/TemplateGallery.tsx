"use client";

// Galerie des modèles : type de site, secteur, recherche par nom ; chaque carte a son
// aperçu, sa description, « Aperçu » et « Choisir ».

import Link from "next/link";
import { useMemo, useState } from "react";
import { Eye, Search } from "lucide-react";
import { BTN_GHOST, BTN_PRIMARY, FIELD, FOCUS, LABEL } from "@/components/dashboard/ui";
import { TemplatePreview } from "@/components/templates/TemplatePreview";

export type GalleryCard = {
  id: string;
  name: string;
  siteType: "LANDING" | "STORE";
  sectorId: string;
  category: string;
  composition: string;
  description: string;
  cover: { image: string | null; color: string; title: string };
  /** Capture d'écran du modèle. */
  preview: string | null;
};

type Props = { cards: GalleryCard[]; sectors: { id: string; label: string }[]; initialType: "LANDING" | "STORE" };

const TYPES = [
  { value: "LANDING", label: "Landing pages", hint: "Un produit, commande sur la page" },
  { value: "STORE", label: "Boutiques", hint: "Catalogue, panier, plusieurs pages" },
] as const;

/** Recherche sans accents ni majuscules : « electro » trouve « Électroménager ». */
export const fold = (value: string) =>
  value
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase();

export function filterCards(cards: GalleryCard[], filters: { type: "LANDING" | "STORE"; sector: string; query: string }): GalleryCard[] {
  const q = fold(filters.query.trim());
  return cards.filter(
    (card) =>
      card.siteType === filters.type &&
      (filters.sector === "" || card.sectorId === filters.sector) &&
      (q === "" || fold(`${card.name} ${card.category} ${card.composition}`).includes(q)),
  );
}

export function TemplateGallery({ cards, sectors, initialType }: Props) {
  const [type, setType] = useState<"LANDING" | "STORE">(initialType);
  const [sector, setSector] = useState("");
  const [query, setQuery] = useState("");
  const shown = useMemo(() => filterCards(cards, { type, sector, query }), [cards, type, sector, query]);

  return (
    <div className="flex flex-col gap-6">
      <div role="tablist" aria-label="Type de site" className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        {TYPES.map((option) => (
          <button
            key={option.value}
            type="button"
            role="tab"
            aria-selected={type === option.value}
            onClick={() => setType(option.value)}
            className={`flex flex-col items-start gap-0.5 rounded-card border-2 p-4 text-start transition-colors ${FOCUS} ${
              type === option.value ? "border-brand bg-brand-soft" : "border-line bg-surface hover:border-brand/40"
            }`}
          >
            <span className="text-[15px] font-bold text-ink">{option.label}</span>
            <span className="text-[12px] text-body">{option.hint}</span>
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-[1fr_280px]">
        <div>
          <label htmlFor="gallery-search" className={LABEL}>
            Rechercher un modèle
          </label>
          <div className="relative">
            <Search size={16} aria-hidden className="pointer-events-none absolute start-3 top-1/2 -translate-y-1/2 text-faint" />
            <input id="gallery-search" type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Nom, secteur ou style" className={`${FIELD} ps-9`} />
          </div>
        </div>
        <div>
          <label htmlFor="gallery-sector" className={LABEL}>
            Secteur d&apos;activité
          </label>
          <select id="gallery-sector" value={sector} onChange={(e) => setSector(e.target.value)} className={FIELD}>
            <option value="">Tous les secteurs</option>
            {sectors.map((s) => (
              <option key={s.id} value={s.id}>
                {s.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      <p className="text-[13px] text-body" aria-live="polite">
        {shown.length} modèle{shown.length > 1 ? "s" : ""}
      </p>

      {shown.length === 0 ? (
        <p className="rounded-card border border-line bg-page p-8 text-center text-[14px] text-body">Aucun modèle ne correspond. Essayez un autre secteur ou un autre mot.</p>
      ) : (
        <ul className="m-0 grid list-none grid-cols-1 gap-4 p-0 sm:grid-cols-2 lg:grid-cols-3">
          {shown.map((card) => (
            <li key={card.id} className="flex flex-col overflow-hidden rounded-card border border-line bg-surface">
              <span className="relative block aspect-[4/3] overflow-hidden bg-page">
                <TemplatePreview preview={card.preview} cover={card.cover} />
              </span>
              <div className="flex flex-1 flex-col gap-1 p-4">
                <span className="text-[11px] font-bold tracking-wide text-brand-ink uppercase">
                  {card.category} · {card.siteType === "STORE" ? "Boutique" : "Landing page"}
                </span>
                <span className="text-[15px] font-bold text-ink">{card.name}</span>
                <span className="text-[12px] font-semibold text-body">Composition « {card.composition} »</span>
                <span className="text-[13px] leading-snug text-body">{card.description}</span>
                <div className="mt-auto flex flex-wrap gap-2 pt-3">
                  <Link href={`/modeles/${card.id}`} className={BTN_GHOST}>
                    <Eye size={15} aria-hidden />
                    Aperçu
                  </Link>
                  <Link href={`/sites/new?modele=${card.id}`} className={BTN_PRIMARY}>
                    Choisir
                  </Link>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
