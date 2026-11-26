// Racine d'une page : langue, sens d'écriture, polices, thème et bouton collant.
// Les titres prennent la police des titres par la variable --font-heading
// (règle .fm-page dans app/globals.css) ; le thème, par les variables de couleur
// et de rayon que lisent les classes du site (blocks/theme.ts).

import type { CSSProperties, ReactNode } from "react";
import { fontFamily, type FontId } from "@/blocks/fonts";
import type { PageLang } from "@/blocks/i18n";
import { themeVariables, type Corners } from "@/blocks/theme";
import { StickyOrderButton } from "./StickyOrderButton";

type Props = {
  lang?: PageLang;
  headingFont?: FontId;
  bodyFont?: FontId;
  brandColor?: string;
  corners?: Corners;
  stickyOrder?: boolean;
  stickyLabel?: string;
  children?: ReactNode;
};

export function PageRoot({
  lang = "fr",
  headingFont = "system",
  bodyFont = "system",
  brandColor,
  corners,
  stickyOrder = false,
  stickyLabel = "",
  children,
}: Props) {
  const style = {
    fontFamily: fontFamily(bodyFont),
    "--font-heading": fontFamily(headingFont),
    ...themeVariables({ brandColor, corners }),
  } as CSSProperties;
  return (
    <div lang={lang} dir={lang === "ar" ? "rtl" : "ltr"} className="fm-page" style={style}>
      {children}
      {stickyOrder && (
        <>
          {/* Place du bouton collant : il ne cache jamais la fin de la page. */}
          <div aria-hidden="true" className="h-20 sm:hidden" />
          <StickyOrderButton label={stickyLabel} lang={lang} />
        </>
      )}
    </div>
  );
}
