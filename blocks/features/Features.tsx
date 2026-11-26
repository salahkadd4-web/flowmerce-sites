// Avantages : quelques arguments courts, chacun avec son icône (livraison, paiement,
// garantie…). Grille d'une à trois colonnes selon la largeur de l'écran.

import type { ReactNode } from "react";
import { BadgeCheck, Banknote, Clock, Gift, Heart, Leaf, Phone, RotateCcw, ShieldCheck, Sparkles, Star, Truck, type LucideIcon } from "lucide-react";
import { hasPlainText, SECTION_HEADING } from "@/blocks/plain-text";
import { Section } from "@/blocks/Section";
import { colorProps, DEFAULT_SECTION_STYLE, DEFAULT_TYPOGRAPHY, SECTION_TITLE_SIZES, sectionTone, TEXT_AUTO, TEXT_SIZES } from "@/blocks/style";
import type { FeatureIcon, FeaturesProps } from "./schema";

const ICONS: Record<FeatureIcon, LucideIcon> = {
  truck: Truck,
  banknote: Banknote,
  shield: ShieldCheck,
  rotate: RotateCcw,
  star: Star,
  gift: Gift,
  clock: Clock,
  phone: Phone,
  leaf: Leaf,
  sparkles: Sparkles,
  badge: BadgeCheck,
  heart: Heart,
};

const GRID: Record<number, string> = { 1: "", 2: "sm:grid-cols-2", 3: "sm:grid-cols-3", 4: "sm:grid-cols-2", 5: "sm:grid-cols-3", 6: "sm:grid-cols-3" };

const BADGE = { light: "bg-brand-soft text-brand-ink", dark: "bg-white/10 text-white" } as const;

type Props = Omit<FeaturesProps, "id" | "typography" | "style" | "title"> & { title: ReactNode } & Partial<Pick<FeaturesProps, "typography" | "style">>;

const DEFAULTS = { tone: "light" as const, className: "", padding: "py-10", width: "max-w-5xl" };

export function Features({ title, items, typography = DEFAULT_TYPOGRAPHY, style = DEFAULT_SECTION_STYLE }: Props) {
  const shown = items.filter((item) => hasPlainText(item.title) || hasPlainText(item.text));
  if (shown.length === 0 && !hasPlainText(title)) return null;
  const tone = sectionTone(style, DEFAULTS.tone);
  const titleColor = colorProps(typography.titleColor, TEXT_AUTO[tone].title);
  const textColor = colorProps(typography.textColor, TEXT_AUTO[tone].text);

  return (
    <Section style={style} defaults={DEFAULTS} inner="flex flex-col gap-8">
      {hasPlainText(title) && (
        <h2 dir="auto" className={`${SECTION_HEADING} text-center ${SECTION_TITLE_SIZES[typography.titleSize]} ${titleColor.className}`} style={titleColor.style}>
          {title}
        </h2>
      )}
      {shown.length > 0 && (
        <ul className={`m-0 grid list-none grid-cols-1 gap-6 p-0 ${GRID[shown.length] ?? ""}`}>
          {shown.map((item, index) => {
            const Icon = ICONS[item.icon] ?? BadgeCheck;
            return (
              <li key={index} className="flex flex-col items-center gap-3 text-center">
                <span className={`flex size-12 items-center justify-center rounded-full ${BADGE[tone]}`}>
                  <Icon size={22} aria-hidden />
                </span>
                {hasPlainText(item.title) && (
                  <h3 dir="auto" className={`font-bold ${TEXT_SIZES[typography.textSize]} ${titleColor.className}`} style={titleColor.style}>
                    {item.title}
                  </h3>
                )}
                {hasPlainText(item.text) && (
                  <p dir="auto" className={`leading-relaxed ${TEXT_SIZES[typography.textSize]} ${textColor.className}`} style={textColor.style}>
                    {item.text}
                  </p>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </Section>
  );
}
