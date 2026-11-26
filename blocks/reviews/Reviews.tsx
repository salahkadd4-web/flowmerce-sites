// Avis clients : prénom, wilaya, note et texte, avec la note moyenne en tête.
// Les étoiles sont décoratives ; la note est écrite pour les lecteurs d'écran.

import type { ReactNode } from "react";
import { Star } from "lucide-react";
import { BUYER_TEXT, fill, type PageLang } from "@/blocks/i18n";
import { hasPlainText, SECTION_HEADING } from "@/blocks/plain-text";
import { Section } from "@/blocks/Section";
import { colorProps, DEFAULT_SECTION_STYLE, DEFAULT_TYPOGRAPHY, SECTION_TITLE_SIZES, sectionTone, TEXT_AUTO, TEXT_SIZES } from "@/blocks/style";
import type { ReviewsProps } from "./schema";

/** Note moyenne au dixième, ou null sans avis. */
export function averageRating(items: readonly { rating: number }[]): number | null {
  if (items.length === 0) return null;
  return Math.round((items.reduce((sum, item) => sum + item.rating, 0) / items.length) * 10) / 10;
}

const CARD = { light: "border-line bg-white", dark: "border-white/15 bg-white/5" } as const;

function Stars({ rating, label }: { rating: number; label: string }) {
  return (
    <span className="inline-flex items-center gap-0.5" role="img" aria-label={label}>
      {[1, 2, 3, 4, 5].map((n) => (
        <Star key={n} size={16} aria-hidden className={n <= Math.round(rating) ? "fill-amber-400 text-amber-400" : "text-amber-400/40"} />
      ))}
    </span>
  );
}

type Props = Omit<ReviewsProps, "id" | "typography" | "style" | "showAverage" | "title"> & { title: ReactNode } &
  Partial<Pick<ReviewsProps, "typography" | "style" | "showAverage">> & { lang?: PageLang; editing?: boolean };

const DEFAULTS = { tone: "light" as const, className: "bg-page", padding: "py-10", width: "max-w-5xl" };

export function Reviews({ title, items, showAverage = true, lang = "fr", editing = false, typography = DEFAULT_TYPOGRAPHY, style = DEFAULT_SECTION_STYLE }: Props) {
  const shown = items.filter((item) => hasPlainText(item.text) || hasPlainText(item.name));
  if (shown.length === 0 && !hasPlainText(title)) return null;
  const t = BUYER_TEXT[lang];
  const locale = lang === "ar" ? "ar-DZ" : "fr-FR";
  const tone = sectionTone(style, DEFAULTS.tone);
  const titleColor = colorProps(typography.titleColor, TEXT_AUTO[tone].title);
  const textColor = colorProps(typography.textColor, TEXT_AUTO[tone].text);
  const average = averageRating(shown);
  const outOf = (n: number) => fill(t.ratingOutOf, { n: n.toLocaleString(locale) });

  return (
    <Section style={style} defaults={DEFAULTS} inner="flex flex-col gap-8">
      {(hasPlainText(title) || (showAverage && average !== null)) && (
        <div className="flex flex-col items-center gap-2 text-center">
          {hasPlainText(title) && (
            <h2 dir="auto" className={`${SECTION_HEADING} ${SECTION_TITLE_SIZES[typography.titleSize]} ${titleColor.className}`} style={titleColor.style}>
              {title}
            </h2>
          )}
          {showAverage && average !== null && (
            <p className={`flex flex-wrap items-center justify-center gap-2 font-semibold ${textColor.className}`} style={textColor.style}>
              <Stars rating={average} label={outOf(average)} />
              <span aria-hidden>{average.toLocaleString(locale)}</span>
              <span>· {fill(t.reviewsCount, { n: shown.length })}</span>
            </p>
          )}
        </div>
      )}
      {editing && (
        <p className="rounded-control border-2 border-dashed border-current px-4 py-2 text-center text-[13px] opacity-80">
          Affichez seulement de vrais avis de vos clients, avec leur accord : un faux avis fait perdre la confiance des acheteurs.
        </p>
      )}
      {shown.length > 0 && (
        <ul className="m-0 grid list-none grid-cols-1 gap-4 p-0 sm:grid-cols-2 lg:grid-cols-3">
          {shown.map((item, index) => (
            <li key={index} className={`flex flex-col gap-3 rounded-card border p-5 ${CARD[tone]}`}>
              <Stars rating={item.rating} label={outOf(item.rating)} />
              {hasPlainText(item.text) && (
                <p dir="auto" className={`leading-relaxed ${TEXT_SIZES[typography.textSize]} ${textColor.className}`} style={textColor.style}>
                  {item.text}
                </p>
              )}
              <p dir="auto" className={`mt-auto text-[14px] font-semibold ${titleColor.className}`} style={titleColor.style}>
                {item.name}
                {hasPlainText(item.city) && <span className="font-normal opacity-75"> — {item.city}</span>}
              </p>
            </li>
          ))}
        </ul>
      )}
    </Section>
  );
}
