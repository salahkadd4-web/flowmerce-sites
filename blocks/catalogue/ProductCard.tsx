// Carte d'un produit : photo, nom, prix, prix barré, « Rupture de stock ». Partagée par
// le bloc Catalogue, la page du catalogue et les produits similaires.

import Image from "next/image";
import { ImageOff } from "lucide-react";
import type { CSSProperties } from "react";
import { BUYER_TEXT, type PageLang } from "@/blocks/i18n";
import type { CatalogItem } from "@/lib/catalog";
import { formatDA } from "@/lib/money";

type Colors = { className: string; style?: CSSProperties };

type Props = {
  item: CatalogItem;
  lang: PageLang;
  tone?: "light" | "dark";
  nameClass?: string;
  titleColor?: Colors;
  textColor?: Colors;
};

const CARD = { light: "border-line bg-white", dark: "border-white/15 bg-white/5" } as const;

export function ProductCard({ item, lang, tone = "light", nameClass = "text-base", titleColor = { className: "text-ink" }, textColor = { className: "text-body" } }: Props) {
  const t = BUYER_TEXT[lang];
  return (
    <a
      href={`/produit/${item.id}`}
      className={`group flex h-full flex-col overflow-hidden rounded-card border transition-shadow hover:shadow-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-current ${CARD[tone]}`}
    >
      <span className="relative block aspect-square overflow-hidden bg-page">
        {item.image ? (
          <Image
            src={item.image.url}
            alt=""
            width={item.image.width}
            height={item.image.height}
            sizes="(max-width: 640px) 50vw, 300px"
            loading="lazy"
            className="size-full object-cover transition-transform duration-300 group-hover:scale-105"
          />
        ) : (
          <span className="flex size-full items-center justify-center text-faint">
            <ImageOff size={28} aria-hidden />
          </span>
        )}
        {!item.inStock && <span className="absolute start-2 top-2 rounded-full bg-ink/85 px-2.5 py-1 text-[11px] font-semibold text-white">{t.soldOut}</span>}
        {item.inStock && item.comparePrice && item.comparePrice > item.price && (
          <span className="absolute end-2 top-2 rounded-full bg-brand px-2.5 py-1 text-[11px] font-bold text-on-brand">
            −{Math.round((1 - item.price / item.comparePrice) * 100)} %
          </span>
        )}
      </span>
      <span className="flex flex-1 flex-col gap-1 p-3">
        <span dir="auto" className={`line-clamp-2 font-semibold ${nameClass} ${titleColor.className}`} style={titleColor.style}>
          {item.name}
        </span>
        <span className="mt-auto flex flex-wrap items-baseline gap-x-2">
          <span className={`font-extrabold ${titleColor.className}`} style={titleColor.style}>
            {formatDA(item.price, lang)}
          </span>
          {item.comparePrice && (
            <s className={`text-[13px] ${textColor.className}`} style={textColor.style}>
              {formatDA(item.comparePrice, lang)}
            </s>
          )}
        </span>
      </span>
    </a>
  );
}
