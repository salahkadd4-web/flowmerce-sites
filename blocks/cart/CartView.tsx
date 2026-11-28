"use client";

// Page /panier : les articles (quantité, retrait), puis le formulaire de commande à
// la livraison pour tout le panier. Le panier est vidé une fois la commande reçue.

import Image from "next/image";
import { AlertTriangle, ImageOff, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";
import { BUYER_TEXT, type PageLang } from "@/blocks/i18n";
import { OrderForm } from "@/blocks/order-form/OrderForm";
import { MAX_QUANTITY } from "@/blocks/order-form/totals";
import { formatDA } from "@/lib/money";
import type { ShippingOption } from "@/lib/shipping";
import { setLineQuantity, removeLine } from "./cart-lines";
import { useCart } from "./cart-store";

type Props = { shipping: ShippingOption[]; lang?: PageLang };

const STEP =
  "flex size-9 items-center justify-center rounded-control border border-line bg-white text-lg font-bold text-ink hover:bg-page focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand disabled:cursor-not-allowed disabled:opacity-40";

export function CartView({ shipping, lang = "fr" }: Props) {
  const t = BUYER_TEXT[lang];
  const [lines, updateCart] = useCart();
  // Articles retirés ou épuisés depuis leur ajout, d'après le serveur (prix et noms mis à jour).
  const [unavailable, setUnavailable] = useState<Set<string>>(new Set());
  const key = lines.map((line) => line.variantId).join(",");

  useEffect(() => {
    if (key === "") return;
    let cancelled = false;
    const wanted = key.split(",");
    fetch("/api/orders/cart", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ lines: lines.filter((l) => wanted.includes(l.variantId)).map(({ productId, variantId }) => ({ productId, variantId })) }),
    })
      .then((response) => (response.ok ? response.json() : null))
      .then((json: { lines?: { variantId: string; available: boolean; price?: number; name?: string }[] } | null) => {
        if (cancelled || !json?.lines) return;
        const states = new Map(json.lines.map((line) => [line.variantId, line]));
        setUnavailable(new Set(json.lines.filter((line) => !line.available).map((line) => line.variantId)));
        updateCart((current) =>
          current.map((line) => {
            const state = states.get(line.variantId);
            return state?.price !== undefined && (state.price !== line.price || state.name !== line.name) ? { ...line, price: state.price, name: state.name ?? line.name } : line;
          }),
        );
      })
      .catch(() => {
        // Réseau coupé : la commande revérifiera tout.
      });
    return () => {
      cancelled = true;
    };
    // Seulement quand les articles changent (pas les quantités).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  return (
    <section className="px-4 py-10">
      <div className="mx-auto flex max-w-3xl flex-col gap-6">
        <h1 className="text-3xl font-extrabold text-ink">{t.cartTitle}</h1>
        {lines.length === 0 ? (
          <div className="flex flex-col items-center gap-4 rounded-card border border-line bg-page p-8 text-center">
            <p className="text-[16px] text-body">{t.cartEmpty}</p>
            {/* Lien simple : le site du vendeur n'est pas une application Next côté navigation. */}
            {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
            <a href="/" className="rounded-control bg-brand px-5 py-3 font-semibold text-on-brand hover:bg-brand-dark">
              {t.continueShopping}
            </a>
          </div>
        ) : (
          <>
            <ul className="m-0 flex list-none flex-col divide-y divide-line rounded-card border border-line bg-white p-0">
              {lines.map((line) => (
                <li key={line.variantId} className="flex gap-4 p-4">
                  <span className="relative size-20 shrink-0 overflow-hidden rounded-control bg-page">
                    {line.image ? (
                      <Image src={line.image.url} alt="" width={line.image.width} height={line.image.height} sizes="80px" className="size-full object-cover" />
                    ) : (
                      <span className="flex size-full items-center justify-center text-faint">
                        <ImageOff size={20} aria-hidden />
                      </span>
                    )}
                  </span>
                  <div className="flex min-w-0 flex-1 flex-col gap-2">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <a href={`/produit/${line.productId}`} dir="auto" className="font-semibold text-ink hover:underline">
                          {line.name}
                        </a>
                        {Object.keys(line.options).length > 0 && (
                          <p className="text-[13px] text-body" dir="auto">
                            {Object.entries(line.options)
                              .map(([axis, value]) => `${axis} : ${value}`)
                              .join(" · ")}
                          </p>
                        )}
                      </div>
                      <p className="shrink-0 font-bold text-ink">{formatDA(line.price * line.quantity, lang)}</p>
                    </div>
                    {unavailable.has(line.variantId) && (
                      <p role="alert" className="flex items-center gap-1.5 text-[13px] font-semibold text-red-700">
                        <AlertTriangle size={14} aria-hidden />
                        {t.noLongerAvailable}
                      </p>
                    )}
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2" dir="ltr">
                        <button type="button" className={STEP} aria-label={`${t.decrease} : ${line.name}`} onClick={() => updateCart((l) => setLineQuantity(l, line.variantId, line.quantity - 1))}>
                          <span aria-hidden="true">−</span>
                        </button>
                        <output aria-live="polite" className="min-w-8 text-center font-bold text-ink">
                          {line.quantity}
                        </output>
                        <button
                          type="button"
                          className={STEP}
                          aria-label={`${t.increase} : ${line.name}`}
                          disabled={line.quantity >= MAX_QUANTITY}
                          onClick={() => updateCart((l) => setLineQuantity(l, line.variantId, line.quantity + 1))}
                        >
                          <span aria-hidden="true">+</span>
                        </button>
                      </div>
                      <button
                        type="button"
                        className="inline-flex items-center gap-1.5 rounded-control px-2 py-1 text-[13px] font-semibold text-red-700 hover:underline focus-visible:outline-2 focus-visible:outline-brand"
                        onClick={() => updateCart((l) => removeLine(l, line.variantId))}
                      >
                        <Trash2 size={14} aria-hidden />
                        {t.remove}
                      </button>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
            <div id="commande" className="scroll-mt-4">
              {lines.some((line) => unavailable.has(line.variantId)) ? (
                // Pas de commande partielle à l'insu de l'acheteur : il retire d'abord l'article.
                <p role="alert" className="rounded-card border border-red-200 bg-red-50 p-5 text-center text-[15px] font-semibold text-red-800">
                  {t.noLongerAvailable}
                </p>
              ) : (
                <OrderForm lines={lines} onOrdered={() => updateCart(() => [])} shipping={shipping} title={t.checkoutTitle} submitLabel={t.orderNow} lang={lang} />
              )}
            </div>
          </>
        )}
      </div>
    </section>
  );
}
