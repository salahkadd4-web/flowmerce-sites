// Offre limitée : titre, texte et compte à rebours jusqu'à une vraie date de fin.
// Après cette date, la section n'est plus affichée : pas de fausse urgence.

import type { ReactNode } from "react";
import { BUYER_TEXT, type PageLang } from "@/blocks/i18n";
import { hasPlainText, SECTION_HEADING } from "@/blocks/plain-text";
import { Section } from "@/blocks/Section";
import { colorProps, DEFAULT_SECTION_STYLE, DEFAULT_TYPOGRAPHY, SECTION_TITLE_SIZES, sectionTone, TEXT_AUTO, TEXT_SIZES } from "@/blocks/style";
import { CountdownTimer } from "./CountdownTimer";
import { remaining } from "./remaining";
import type { CountdownProps } from "./schema";

export { remaining } from "./remaining";

type Props = Omit<CountdownProps, "id" | "typography" | "style" | "title"> & { title: ReactNode } &
  Partial<Pick<CountdownProps, "typography" | "style">> & { lang?: PageLang; editing?: boolean; /** Heure du rendu (ms). */ now: number };

const DEFAULTS = { tone: "dark" as const, className: "bg-deep", padding: "py-10", width: "max-w-3xl" };

const BOX = { light: "bg-brand text-on-brand", dark: "bg-brand text-on-brand" } as const;

export function Countdown({ title, text, endsAt, lang = "fr", editing = false, now, typography = DEFAULT_TYPOGRAPHY, style = DEFAULT_SECTION_STYLE }: Props) {
  const left = remaining(endsAt, now);
  if (!left && !editing) return null;
  const t = BUYER_TEXT[lang];
  const tone = sectionTone(style, DEFAULTS.tone);
  const titleColor = colorProps(typography.titleColor, TEXT_AUTO[tone].title);
  const textColor = colorProps(typography.textColor, TEXT_AUTO[tone].text);

  return (
    <div data-countdown="">
      <Section style={style} defaults={DEFAULTS} inner="flex flex-col items-center gap-5 text-center">
        {hasPlainText(title) && (
          <h2 dir="auto" className={`${SECTION_HEADING} ${SECTION_TITLE_SIZES[typography.titleSize]} ${titleColor.className}`} style={titleColor.style}>
            {title}
          </h2>
        )}
        {hasPlainText(text) && (
          <p dir="auto" className={`leading-relaxed ${TEXT_SIZES[typography.textSize]} ${textColor.className}`} style={textColor.style}>
            {text}
          </p>
        )}
        {left ? (
          <div className="flex flex-col items-center gap-2">
            <p className={`text-[14px] font-semibold ${textColor.className}`} style={textColor.style}>
              {t.offerEndsIn}
            </p>
            <CountdownTimer
              endsAt={endsAt}
              initialNow={now}
              labels={{ days: t.days, hours: t.hours, minutes: t.minutes, seconds: t.seconds }}
              hideWhenDone={!editing}
              boxClassName={BOX[tone]}
              locale={lang === "ar" ? "ar-DZ" : "fr-FR"}
            />
          </div>
        ) : (
          <p className="rounded-control border-2 border-dashed border-current px-4 py-3 text-[14px] opacity-80">
            {endsAt === ""
              ? "Choisissez la date de fin de l'offre dans les réglages de la section : elle s'affichera sur le site jusqu'à cette date."
              : "Offre terminée : cette section n'est plus affichée sur le site. Choisissez une nouvelle date de fin pour la remettre."}
          </p>
        )}
      </Section>
    </div>
  );
}
