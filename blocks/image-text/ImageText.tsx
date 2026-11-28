// Image et texte : une photo d'un côté, un titre, des paragraphes et un bouton de
// l'autre ; l'un sous l'autre sur téléphone. Sans photo : le texte seul sur le site,
// un emplacement dans l'éditeur. Composant serveur, comme la bannière.

import Image from "next/image";
import type { ReactNode } from "react";
import { renderButton as defaultButton, type RenderButton } from "@/blocks/button-box";
import { EMPTY_MESSAGES, renderEmpty as defaultEmpty, type RenderEmpty } from "@/blocks/empty-box";
import { hasText, RichText } from "@/blocks/rich-text";
import { Section } from "@/blocks/Section";
import { isSafeHref } from "@/blocks/shared";
import {
  buttonProps,
  colorProps,
  DEFAULT_BUTTON,
  DEFAULT_SECTION_STYLE,
  DEFAULT_TYPOGRAPHY,
  SECTION_TITLE_SIZES,
  sectionTone,
  TEXT_AUTO,
  TEXT_SIZES,
} from "@/blocks/style";
import type { ImageTextProps } from "./schema";

const ROUNDED: Record<ImageTextProps["rounded"], string> = { none: "", soft: "rounded-card", strong: "rounded-3xl" };

type Props = Omit<ImageTextProps, "id" | "title" | "body" | "buttonLabel" | "alt" | "rounded" | "typography" | "button" | "style"> &
  Partial<Pick<ImageTextProps, "alt" | "rounded" | "typography" | "button" | "style">> & {
    title: ReactNode;
    body: ReactNode;
    buttonLabel: ReactNode;
    editing?: boolean;
    renderButton?: RenderButton;
    renderEmpty?: RenderEmpty;
  };

const DEFAULTS = { tone: "light" as const, className: "", padding: "py-12 sm:py-16", width: "max-w-5xl" };

export function ImageText({
  image,
  alt = "",
  imageSide,
  title,
  body,
  buttonLabel,
  buttonHref,
  rounded = "soft",
  typography = DEFAULT_TYPOGRAPHY,
  button = DEFAULT_BUTTON,
  style = DEFAULT_SECTION_STYLE,
  editing = false,
  renderButton = defaultButton,
  renderEmpty = defaultEmpty,
}: Props) {
  const linked = buttonHref !== "" && isSafeHref(buttonHref);
  const showButton = hasText(buttonLabel) && (linked || editing);
  const showMedia = !!image || editing;
  if (!showMedia && !hasText(title) && !hasText(body) && !showButton) return null;

  const tone = sectionTone(style, DEFAULTS.tone);
  const titleColor = colorProps(typography.titleColor, TEXT_AUTO[tone].title);
  const textColor = colorProps(typography.textColor, TEXT_AUTO[tone].text);
  const action = buttonProps(button, tone);

  const words = (
    <div className="flex flex-col items-start gap-4 text-start">
      {hasText(title) && (
        <h2 dir="auto" className={`font-bold leading-snug ${SECTION_TITLE_SIZES[typography.titleSize]} ${titleColor.className}`} style={titleColor.style}>
          <RichText value={title} inline />
        </h2>
      )}
      {hasText(body) && (
        <RichText value={body} className={`leading-relaxed ${TEXT_SIZES[typography.textSize]} ${textColor.className}`.trim()} style={textColor.style} />
      )}
      {showButton &&
        renderButton({
          children: (
            <a href={linked ? buttonHref : undefined} className={action.className} style={action.style}>
              {buttonLabel}
            </a>
          ),
        })}
    </div>
  );

  if (!showMedia) {
    return (
      <Section style={style} defaults={{ ...DEFAULTS, width: "max-w-3xl" }}>
        {words}
      </Section>
    );
  }

  return (
    <Section style={style} defaults={DEFAULTS} inner="grid items-center gap-8 md:grid-cols-2 md:gap-12">
      <div className={imageSide === "end" ? "md:order-last" : ""}>
        {image ? (
          <Image
            src={image.url}
            alt={alt}
            width={image.width}
            height={image.height}
            sizes="(max-width: 768px) 100vw, 512px"
            className={`aspect-[4/3] h-auto w-full object-cover md:aspect-[4/5] ${ROUNDED[rounded]}`.trim()}
          />
        ) : (
          <div className="flex aspect-[4/3] flex-col items-center justify-center gap-3 rounded-card border-2 border-dashed border-line bg-page p-6 text-center text-[14px] text-faint md:aspect-[4/5]">
            {renderEmpty({ kind: "image", message: EMPTY_MESSAGES.image })}
          </div>
        )}
      </div>
      {words}
    </Section>
  );
}
