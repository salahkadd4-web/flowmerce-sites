// En-tête du site : logo ou nom de la boutique (vers l'accueil), menu des pages et,
// sur une boutique, le panier. Sur téléphone, le menu se replie dans un <details> :
// aucun JavaScript. Chaque lien repasse par isSafeHref au rendu.

import Image from "next/image";
import { Menu, ShoppingBag } from "lucide-react";
import type { ReactNode } from "react";
import { BUYER_TEXT, type PageLang } from "@/blocks/i18n";
import { hasPlainText } from "@/blocks/plain-text";
import { Section } from "@/blocks/Section";
import { isSafeHref } from "@/blocks/shared";
import { colorProps, DEFAULT_SECTION_STYLE, DEFAULT_TYPOGRAPHY, sectionTone, TEXT_AUTO, type Tone } from "@/blocks/style";
import type { HeaderProps } from "./schema";

type Props = Omit<HeaderProps, "id" | "shopName" | "typography" | "style" | "logo" | "showCart" | "sticky"> &
  Partial<Pick<HeaderProps, "typography" | "style" | "logo" | "showCart" | "sticky">> & {
    shopName: ReactNode;
    lang?: PageLang;
    /** Nombre d'articles du panier (composant client, boutique seulement). */
    cartCount?: ReactNode;
  };

const DEFAULTS = { tone: "light" as const, className: "bg-white", padding: "py-3", width: "max-w-5xl" };

const NAME_SIZES = { s: "text-base", m: "text-lg", l: "text-xl", xl: "text-2xl" } as const;
const LINK_SIZES = { s: "text-[13px]", m: "text-[14px]", l: "text-base", xl: "text-lg" } as const;

const RULE: Record<Tone, string> = { light: "border-black/10", dark: "border-white/15" };
const PANEL: Record<Tone, string> = { light: "bg-white", dark: "bg-deep" };
const FOCUS = "rounded-control focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-current";

export function Header({
  shopName,
  logo = null,
  links,
  showCart = false,
  sticky = true,
  lang = "fr",
  cartCount,
  typography = DEFAULT_TYPOGRAPHY,
  style = DEFAULT_SECTION_STYLE,
}: Props) {
  const t = BUYER_TEXT[lang];
  const tone = sectionTone(style, DEFAULTS.tone);
  const titleColor = colorProps(typography.titleColor, TEXT_AUTO[tone].title);
  const textColor = colorProps(typography.textColor, TEXT_AUTO[tone].title);
  const shown = links.filter((link) => hasPlainText(link.label) && link.href !== "" && isSafeHref(link.href));
  const linkClass = `font-semibold hover:underline ${LINK_SIZES[typography.textSize]} ${textColor.className} ${FOCUS}`;

  return (
    <Section
      as="header"
      style={style}
      defaults={DEFAULTS}
      frameClass={`border-b ${RULE[tone]} ${sticky ? "sticky top-0 z-30" : ""}`}
      inner="flex items-center justify-between gap-4"
    >
      {/* Lien simple, pas next/link : le bloc est aussi rendu dans l'aperçu de l'éditeur,
          où une navigation côté client changerait la page du cadre. */}
      {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
      <a href="/" className={`flex min-w-0 items-center gap-3 ${FOCUS}`}>
        {logo && <Image src={logo.url} alt="" width={logo.width} height={logo.height} sizes="160px" className="h-10 w-auto max-w-40 object-contain" />}
        {hasPlainText(shopName) && (
          <span dir="auto" className={`truncate font-extrabold tracking-tight ${NAME_SIZES[typography.titleSize]} ${titleColor.className}`} style={titleColor.style}>
            {shopName}
          </span>
        )}
      </a>

      <div className="flex items-center gap-2">
        {shown.length > 0 && (
          <>
            <nav aria-label={t.menu} className="hidden sm:block">
              <ul className="m-0 flex list-none items-center gap-5 p-0">
                {shown.map((link, index) => (
                  <li key={index}>
                    <a href={link.href} className={linkClass} style={textColor.style}>
                      {link.label}
                    </a>
                  </li>
                ))}
              </ul>
            </nav>
            <details className="relative sm:hidden">
              <summary className={`flex cursor-pointer list-none items-center gap-1.5 p-2 [&::-webkit-details-marker]:hidden ${textColor.className} ${FOCUS}`} style={textColor.style}>
                <Menu size={22} aria-hidden />
                <span className="sr-only">{t.menu}</span>
              </summary>
              <nav aria-label={t.menu} className={`absolute end-0 top-full z-40 mt-2 min-w-48 rounded-card border p-2 shadow-lg ${RULE[tone]} ${PANEL[tone]}`}>
                <ul className="m-0 flex list-none flex-col p-0">
                  {shown.map((link, index) => (
                    <li key={index}>
                      <a href={link.href} className={`block px-3 py-2.5 ${linkClass}`} style={textColor.style}>
                        {link.label}
                      </a>
                    </li>
                  ))}
                </ul>
              </nav>
            </details>
          </>
        )}
        {showCart && (
          <a href="/panier" className={`relative flex items-center gap-1.5 p-2 ${textColor.className} ${FOCUS}`} style={textColor.style}>
            <ShoppingBag size={22} aria-hidden />
            <span className="sr-only">{t.cart}</span>
            {cartCount}
          </a>
        )}
      </div>
    </Section>
  );
}
