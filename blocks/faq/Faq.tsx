// FAQ : questions fréquentes, chacune s'ouvre d'un clic (<details>, sans JavaScript).
// Lève les doutes qui retiennent l'acheteur : délai, paiement, échange, taille.

import type { ReactNode } from "react";
import { ChevronDown } from "lucide-react";
import { hasPlainText, PlainText, SECTION_HEADING } from "@/blocks/plain-text";
import { Section } from "@/blocks/Section";
import { colorProps, DEFAULT_SECTION_STYLE, DEFAULT_TYPOGRAPHY, SECTION_TITLE_SIZES, sectionTone, TEXT_AUTO, TEXT_SIZES } from "@/blocks/style";
import type { FaqProps } from "./schema";

type Props = Omit<FaqProps, "id" | "typography" | "style" | "title"> & { title: ReactNode } & Partial<Pick<FaqProps, "typography" | "style">>;

const DEFAULTS = { tone: "light" as const, className: "", padding: "py-10", width: "max-w-3xl" };

const RULE = { light: "border-line", dark: "border-white/15" } as const;

export function Faq({ title, items, typography = DEFAULT_TYPOGRAPHY, style = DEFAULT_SECTION_STYLE }: Props) {
  const shown = items.filter((item) => hasPlainText(item.question));
  if (shown.length === 0 && !hasPlainText(title)) return null;
  const tone = sectionTone(style, DEFAULTS.tone);
  const titleColor = colorProps(typography.titleColor, TEXT_AUTO[tone].title);
  const textColor = colorProps(typography.textColor, TEXT_AUTO[tone].text);

  return (
    <Section style={style} defaults={DEFAULTS} inner="flex flex-col gap-6">
      {hasPlainText(title) && (
        <h2 dir="auto" className={`${SECTION_HEADING} text-center ${SECTION_TITLE_SIZES[typography.titleSize]} ${titleColor.className}`} style={titleColor.style}>
          {title}
        </h2>
      )}
      {shown.length > 0 && (
        <div className={`flex flex-col border-t ${RULE[tone]}`}>
          {shown.map((item, index) => (
            <details key={index} className={`group border-b ${RULE[tone]}`}>
              <summary
                className={`flex cursor-pointer list-none items-center justify-between gap-4 py-4 font-semibold [&::-webkit-details-marker]:hidden ${TEXT_SIZES[typography.textSize]} ${titleColor.className}`}
                style={titleColor.style}
              >
                <span dir="auto">{item.question}</span>
                <ChevronDown size={18} aria-hidden className="shrink-0 text-brand-ink transition-transform group-open:rotate-180" />
              </summary>
              <PlainText value={item.answer} className={`pb-4 leading-relaxed ${TEXT_SIZES[typography.textSize]} ${textColor.className}`} style={textColor.style} />
            </details>
          ))}
        </div>
      )}
    </Section>
  );
}
