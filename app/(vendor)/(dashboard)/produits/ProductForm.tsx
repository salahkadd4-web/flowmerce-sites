"use client";

// Formulaire produit — même écriture que « Créer un site » (libellé, aide et
// erreur sous le champ, bouton principal avec état d'envoi).

import Link from "next/link";
import { useMemo, useState, useTransition } from "react";
import { AlertTriangle, Loader2, Plus, Trash2, X } from "lucide-react";
import { BTN_GHOST, BTN_PRIMARY, FIELD, FIELD_ERROR, HINT, LABEL, Notice } from "@/components/dashboard/ui";
import { ImageUploader } from "@/components/media/ImageUploader";
import type { MediaValue } from "@/blocks/shared";
import { MAX_PRODUCT_IMAGES, parseOptionValues } from "@/lib/product-input";
import { axesFromInitial, duplicateValues, stockRows, stocksForSubmit, stocksFromInitial, toSubmit, type EditableAxis } from "./option-editor";
import { saveProduct } from "./actions";

export type ProductFormValues = {
  name: string;
  description: string;
  price: number | null;
  comparePrice: number | null;
  images: MediaValue[];
  optionAxes: { name: string; values: string[] }[];
  stocks: Record<string, number>;
  active: boolean;
  categoryIds: string[];
};

/** Catégories du vendeur proposées dans le formulaire (lib/categories.ts). */
export type CategoryOption = { id: string; name: string; children: { id: string; name: string }[] };

const toNumber = (value: string) => (value.trim() === "" ? null : Number(value));

export function ProductForm({ productId, initial, categories = [] }: { productId: string | null; initial: ProductFormValues; categories?: CategoryOption[] }) {
  const [categoryIds, setCategoryIds] = useState<string[]>(initial.categoryIds);
  const [name, setName] = useState(initial.name);
  const [description, setDescription] = useState(initial.description);
  const [price, setPrice] = useState(initial.price?.toString() ?? "");
  const [comparePrice, setComparePrice] = useState(initial.comparePrice?.toString() ?? "");
  const [images, setImages] = useState(initial.images);
  const [axes, setAxes] = useState<EditableAxis[]>(() => axesFromInitial(initial.optionAxes));
  // Stocks rangés par identité de valeur (jamais par libellé) : retaper une valeur ne
  // prend pas le stock d'une autre au passage.
  const [stocks, setStocks] = useState<Record<string, string>>(() => stocksFromInitial(initial.stocks, axes));
  const [active, setActive] = useState(initial.active);
  const [error, setError] = useState<{ field?: string; message: string } | null>(null);
  const [pending, startTransition] = useTransition();

  const submitted = useMemo(() => toSubmit(axes), [axes]);
  const rows = useMemo(() => stockRows(axes), [axes]);
  const updateAxis = (axisKey: string, change: (axis: EditableAxis) => EditableAxis) =>
    setAxes((list) => list.map((axis) => (axis.key === axisKey ? change(axis) : axis)));
  /** « 38, 39, 40 » tapé ou collé dans la case d'ajout : une valeur par élément. */
  const addValues = (axisKey: string, input: string) => {
    const texts = parseOptionValues(input);
    if (texts.length === 0) return;
    updateAxis(axisKey, (axis) => ({
      ...axis,
      values: [...axis.values, ...texts.map((text) => ({ key: crypto.randomUUID(), from: null, text }))],
    }));
  };

  function submit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    // Deux valeurs identiques dans une option : on ne devine pas laquelle garder.
    const duplicates = duplicateValues(axes);
    if (duplicates.length > 0) {
      setError({ field: "optionAxes", message: `Valeurs en double : ${duplicates.join(", ")}` });
      return;
    }
    const input = {
      name,
      description,
      price: toNumber(price) ?? 0,
      comparePrice: toNumber(comparePrice),
      images,
      optionAxes: submitted.optionAxes,
      // Valeurs ou options retapées : leurs variantes gardent stock et commandes.
      ...(productId ? { renames: submitted.renames } : {}),
      stocks: stocksForSubmit(stocks, axes),
      // Stock affiché à l'ouverture : seul l'écart est appliqué, les confirmations
      // faites pendant l'édition ne sont pas effacées.
      ...(productId ? { stocksLoaded: initial.stocks } : {}),
      active,
      categoryIds,
    };
    startTransition(async () => {
      const result = await saveProduct(productId, input);
      if (result?.error) setError({ field: result.field, message: result.error });
    });
  }

  const errorFor = (field: string) =>
    error?.field === field ? (
      <p id={`product-${field}-error`} role="alert" className={FIELD_ERROR}>
        {error.message}
      </p>
    ) : null;

  return (
    <form onSubmit={submit} className="flex flex-col gap-6" noValidate>
      {error && !error.field && (
        <Notice tone="danger" icon={AlertTriangle} title="Enregistrement impossible">
          {error.message}
        </Notice>
      )}

      <div>
        <label htmlFor="product-name" className={LABEL}>Nom du produit</label>
        <input id="product-name" className={FIELD} value={name} maxLength={120} disabled={pending} onChange={(e) => setName(e.target.value)} aria-invalid={error?.field === "name" || undefined} />
        {errorFor("name")}
      </div>

      <div>
        <label htmlFor="product-description" className={LABEL}>Description</label>
        <textarea id="product-description" className={`${FIELD} min-h-32`} value={description} maxLength={3000} disabled={pending} onChange={(e) => setDescription(e.target.value)} aria-describedby="product-description-hint" />
        <p id="product-description-hint" className={HINT}>Une ligne vide sépare deux paragraphes.</p>
        {errorFor("description")}
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="product-price" className={LABEL}>Prix (DA)</label>
          <input id="product-price" className={FIELD} inputMode="numeric" value={price} disabled={pending} onChange={(e) => setPrice(e.target.value.replace(/[^\d]/g, ""))} aria-invalid={error?.field === "price" || undefined} />
          {errorFor("price")}
        </div>
        <div>
          <label htmlFor="product-compare" className={LABEL}>Prix barré (DA, facultatif)</label>
          <input id="product-compare" className={FIELD} inputMode="numeric" value={comparePrice} disabled={pending} onChange={(e) => setComparePrice(e.target.value.replace(/[^\d]/g, ""))} aria-describedby="product-compare-hint" aria-invalid={error?.field === "comparePrice" || undefined} />
          <p id="product-compare-hint" className={HINT}>Ancien prix affiché barré, supérieur au prix.</p>
          {errorFor("comparePrice")}
        </div>
      </div>

      <div>
        <p className={LABEL}>Photos</p>
        <p id="product-images-hint" className={HINT}>La première photo est l&apos;image principale ; 5 autres au plus.</p>
        <ImageUploader id="product-images" value={images} onChange={setImages} max={MAX_PRODUCT_IMAGES} disabled={pending} />
        {errorFor("images")}
      </div>

      <fieldset className="flex flex-col gap-3">
        <legend className={LABEL}>Options (taille, couleur…)</legend>
        {axes.map((axis, index) => (
          <div key={axis.key} className="flex flex-col gap-2 rounded-control border border-line p-3">
            <div className="flex items-start gap-2">
              <input
                aria-label={`Nom de l'option ${index + 1}`}
                placeholder="Taille"
                className={`${FIELD} sm:w-56`}
                value={axis.name}
                maxLength={30}
                disabled={pending}
                onChange={(e) => updateAxis(axis.key, (a) => ({ ...a, name: e.target.value }))}
              />
              <button type="button" className={BTN_GHOST} disabled={pending} onClick={() => setAxes((list) => list.filter((a) => a.key !== axis.key))}>
                <Trash2 size={15} aria-hidden />
                Retirer l&apos;option
              </button>
            </div>
            <ul aria-label={`Valeurs de l'option ${index + 1}`} className="m-0 flex list-none flex-wrap items-center gap-2 p-0">
              {axis.values.map((value, valueIndex) => (
                <li key={value.key} className="flex items-center rounded-control border border-line bg-white">
                  <input
                    aria-label={`Valeur ${valueIndex + 1} de l'option ${index + 1}`}
                    className="w-24 rounded-s-control bg-transparent px-2.5 py-1.5 text-[14px] text-ink outline-none focus-visible:ring-2 focus-visible:ring-brand"
                    value={value.text}
                    maxLength={30}
                    disabled={pending}
                    onChange={(e) =>
                      updateAxis(axis.key, (a) => ({ ...a, values: a.values.map((v) => (v.key === value.key ? { ...v, text: e.target.value } : v)) }))
                    }
                  />
                  <button
                    type="button"
                    aria-label={`Retirer la valeur ${value.text.trim() || valueIndex + 1}`}
                    className="rounded-e-control px-1.5 py-1.5 text-body hover:text-ink focus-visible:outline-2 focus-visible:outline-brand"
                    disabled={pending}
                    onClick={() => updateAxis(axis.key, (a) => ({ ...a, values: a.values.filter((v) => v.key !== value.key) }))}
                  >
                    <X size={14} aria-hidden />
                  </button>
                </li>
              ))}
              <li>
                <input
                  aria-label={`Ajouter une valeur à l'option ${index + 1}`}
                  placeholder="Ajouter une valeur"
                  className={`${FIELD} w-40`}
                  maxLength={300}
                  disabled={pending}
                  onKeyDown={(e) => {
                    if (e.key !== "Enter" && e.key !== ",") return;
                    e.preventDefault();
                    addValues(axis.key, e.currentTarget.value);
                    e.currentTarget.value = "";
                  }}
                  onChange={(e) => {
                    // Collage de « 38, 39, 40 » : chaque valeur devient une case.
                    if (!e.target.value.includes(",")) return;
                    addValues(axis.key, e.target.value);
                    e.target.value = "";
                  }}
                  onBlur={(e) => {
                    addValues(axis.key, e.target.value);
                    e.target.value = "";
                  }}
                />
              </li>
            </ul>
          </div>
        ))}
        {axes.length < 2 && (
          <div>
            <button type="button" className={BTN_GHOST} disabled={pending} onClick={() => setAxes((list) => [...list, { key: crypto.randomUUID(), from: null, name: "", values: [] }])}>
              <Plus size={15} aria-hidden />
              Ajouter une option
            </button>
          </div>
        )}
        <p className={HINT}>Deux options au plus. Entrée ou virgule pour ajouter une valeur ; retaper une valeur la renomme sans perdre son stock.</p>
        {errorFor("optionAxes")}
      </fieldset>

      <div>
        <p className={LABEL}>Stock</p>
        <ul className="m-0 flex list-none flex-col divide-y divide-line rounded-control border border-line p-0">
          {rows.map((row, index) => (
            <li key={row.id} className="flex items-center justify-between gap-4 px-3 py-2">
              <label htmlFor={`stock-${index}`} className="text-[14px] text-ink">{row.label}</label>
              <input
                id={`stock-${index}`}
                aria-label={`Stock : ${row.label}`}
                className={`${FIELD} w-28`}
                inputMode="numeric"
                value={stocks[row.id] ?? "0"}
                disabled={pending}
                onChange={(e) => setStocks((s) => ({ ...s, [row.id]: e.target.value.replace(/[^\d]/g, "") }))}
              />
            </li>
          ))}
        </ul>
        <p className={HINT}>Le stock baisse quand vous confirmez une commande, pas quand l&apos;acheteur commande.</p>
        {errorFor("stocks")}
      </div>

      <fieldset className="flex flex-col gap-2">
        <legend className={LABEL}>Catégories</legend>
        {categories.length === 0 ? (
          <p className={`${HINT} mt-0`}>
            Aucune catégorie pour l&apos;instant.{" "}
            <Link href="/produits/categories" className="font-semibold text-brand-ink hover:underline">
              Créer des catégories
            </Link>{" "}
            pour ranger le catalogue de votre boutique.
          </p>
        ) : (
          <div className="flex flex-col gap-2 rounded-control border border-line p-3">
            {categories.map((category) => (
              <div key={category.id} className="flex flex-col gap-1.5">
                <CategoryCheck id={category.id} name={category.name} checked={categoryIds} onChange={setCategoryIds} disabled={pending} />
                {category.children.map((child) => (
                  <div key={child.id} className="ps-6">
                    <CategoryCheck id={child.id} name={child.name} checked={categoryIds} onChange={setCategoryIds} disabled={pending} />
                  </div>
                ))}
              </div>
            ))}
          </div>
        )}
        {errorFor("categoryIds")}
      </fieldset>

      <label className="flex items-center gap-2.5 text-[14px] text-ink">
        <input type="checkbox" checked={active} disabled={pending} onChange={(e) => setActive(e.target.checked)} className="size-4 accent-brand" />
        Produit actif (visible sur les pages qui l&apos;utilisent)
      </label>

      <div>
        <button type="submit" disabled={pending} className={BTN_PRIMARY}>
          {pending && <Loader2 size={15} className="animate-spin" aria-hidden />}
          {pending ? "Enregistrement" : "Enregistrer le produit"}
        </button>
      </div>
    </form>
  );
}

function CategoryCheck({
  id,
  name,
  checked,
  onChange,
  disabled,
}: {
  id: string;
  name: string;
  checked: string[];
  onChange: (ids: string[]) => void;
  disabled: boolean;
}) {
  return (
    <label className="flex items-center gap-2.5 text-[14px] text-ink">
      <input
        type="checkbox"
        checked={checked.includes(id)}
        disabled={disabled}
        onChange={(e) => onChange(e.target.checked ? [...checked, id] : checked.filter((value) => value !== id))}
        className="size-4 accent-brand"
      />
      {name}
    </label>
  );
}
