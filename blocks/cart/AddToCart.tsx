"use client";

// « Ajouter au panier » sur la page d'un produit (boutique) : choix des options,
// quantité, puis ajout au panier du navigateur, avec un lien vers le panier.

import { Check, ShoppingBag } from "lucide-react";
import { useId, useMemo, useState, type CSSProperties } from "react";
import { BUYER_TEXT, type PageLang } from "@/blocks/i18n";
import { MAX_QUANTITY, stepQuantity } from "@/blocks/order-form/totals";
import type { PublicProduct } from "@/lib/product-input";
import { addLine } from "./cart-lines";
import { useCart } from "./cart-store";

type Props = { product: PublicProduct; lang?: PageLang; buttonClass?: { className: string; style?: CSSProperties } };

const LABEL = "mb-1.5 block text-[15px] font-semibold text-ink";
const INPUT =
  "w-full rounded-control border border-line bg-white px-3.5 py-3 text-base text-ink focus-visible:border-brand focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-brand";
const STEP =
  "flex size-11 items-center justify-center rounded-control border border-line bg-white text-xl font-bold text-ink hover:bg-page focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand disabled:cursor-not-allowed disabled:opacity-40";
const DEFAULT_BUTTON = { className: "bg-brand px-6 py-4 text-lg text-on-brand hover:bg-brand-dark" };

export function AddToCart({ product, lang = "fr", buttonClass = DEFAULT_BUTTON }: Props) {
  const t = BUYER_TEXT[lang];
  const uid = "panier-" + useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const [, updateCart] = useCart();
  const [selection, setSelection] = useState<Record<string, string>>(() => ({ ...((product.variants.find((v) => v.inStock) ?? product.variants[0])?.options ?? {}) }));
  const [quantity, setQuantity] = useState(1);
  const [added, setAdded] = useState(false);

  const variant = product.variants.find((v) => product.optionAxes.every((axis) => v.options[axis.name] === selection[axis.name]));
  const available = useMemo(
    () => Object.fromEntries(product.optionAxes.map((axis) => [axis.name, new Set(product.variants.filter((v) => v.inStock).map((v) => v.options[axis.name]))])),
    [product],
  );
  const soldOut = product.variants.every((v) => !v.inStock);

  if (soldOut) return <p className="rounded-card bg-white p-5 text-center text-[15px] font-semibold text-red-800">{t.soldOutForm}</p>;

  const add = () => {
    if (!variant?.inStock) return;
    updateCart((lines) =>
      addLine(lines, { productId: product.id, variantId: variant.id, quantity, name: product.name, price: product.price, options: variant.options, image: product.images[0] ?? null }),
    );
    setAdded(true);
  };

  return (
    <div className="flex flex-col gap-5 rounded-card bg-white p-5 shadow-sm shadow-ink/5 sm:p-7">
      {product.optionAxes.map((axis, index) => (
        <div key={axis.name}>
          <label htmlFor={`${uid}-option-${index}`} className={LABEL}>
            {axis.name}
          </label>
          <select
            id={`${uid}-option-${index}`}
            value={selection[axis.name] ?? ""}
            onChange={(e) => {
              setAdded(false);
              setSelection((s) => ({ ...s, [axis.name]: e.target.value }));
            }}
            className={INPUT}
          >
            {axis.values.map((value) => (
              <option key={value} value={value} disabled={!available[axis.name]?.has(value)}>
                {available[axis.name]?.has(value) ? value : `${value} (${t.unavailable})`}
              </option>
            ))}
          </select>
        </div>
      ))}
      {variant && !variant.inStock && <p className="text-[14px] font-medium text-red-700">{t.errors.variantId}</p>}

      <div role="group" aria-labelledby={`${uid}-quantity`}>
        <span id={`${uid}-quantity`} className={LABEL}>
          {t.quantity}
        </span>
        <div className="flex items-center gap-3" dir="ltr">
          <button type="button" className={STEP} aria-label={t.decrease} disabled={quantity <= 1} onClick={() => setQuantity((q) => stepQuantity(q, -1))}>
            <span aria-hidden="true">−</span>
          </button>
          <output aria-live="polite" className="min-w-10 text-center text-xl font-bold text-ink">
            {quantity}
          </output>
          <button type="button" className={STEP} aria-label={t.increase} disabled={quantity >= MAX_QUANTITY} onClick={() => setQuantity((q) => stepQuantity(q, 1))}>
            <span aria-hidden="true">+</span>
          </button>
        </div>
      </div>

      <button
        type="button"
        onClick={add}
        disabled={!variant?.inStock}
        className={`inline-flex w-full items-center justify-center gap-2 rounded-control font-bold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-current disabled:cursor-not-allowed disabled:opacity-50 ${buttonClass.className}`}
        style={buttonClass.style}
      >
        <ShoppingBag size={20} aria-hidden />
        {t.addToCart}
      </button>

      {added && (
        <p role="status" className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-[15px] font-semibold text-green-800">
          <span className="inline-flex items-center gap-1.5">
            <Check size={16} aria-hidden />
            {t.addedToCart}
          </span>
          <a href="/panier" className="text-brand-ink underline">
            {t.viewCart}
          </a>
        </p>
      )}
    </div>
  );
}
