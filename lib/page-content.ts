// lib/page-content.ts — Flowmerce Sites
//
// JSON d'une page au format Puck : { root: { props }, content: [{ type, props }], zones? }.
//
//   validatePageContent  stricte, à l'enregistrement : rien d'invalide n'entre en base.
//   parsePageContent     tolérante, à l'affichage : un bloc invalide est écarté,
//                        les autres s'affichent (un bloc ne met jamais la page hors ligne).

import { z } from "zod";
import { isFontId, type FontId } from "@/blocks/fonts";
import { isPageLang, type PageLang } from "@/blocks/i18n";
import { BLOCK_FIELD_LABELS, BLOCK_LABELS, BLOCK_SCHEMAS, isBlockType } from "@/blocks/schemas";
import { HEX_COLOR, isCorners, type Corners } from "@/blocks/theme";

export type PageBlock = { type: string; props: Record<string, unknown> };
export type PageRootProps = {
  title?: string;
  productId?: string;
  lang?: PageLang;
  headingFont?: FontId;
  bodyFont?: FontId;
  /** Couleur principale du thème ; absente : thème par défaut. */
  brandColor?: string;
  corners?: Corners;
  stickyOrder?: boolean;
  stickyLabel?: string;
  /** Description pour les moteurs de recherche et le partage (160 caractères). */
  description?: string;
};
export type PageContent = { root: { props: PageRootProps }; content: PageBlock[] };

/** Slugs pris par les pages système d'un site (app/s/[host]/merci, /panier, /produit/<id>). */
export const RESERVED_PAGE_SLUGS: readonly string[] = ["merci", "panier", "produit", "catalogue", "categorie"];

const isTitle = (value: unknown): value is string => typeof value === "string" && value.length <= 120;
const isProductId = (value: unknown): value is string => typeof value === "string" && value.length <= 40;
const isBrandColor = (value: unknown): value is string => typeof value === "string" && HEX_COLOR.test(value);
const isStickyLabel = (value: unknown): value is string => typeof value === "string" && value.length <= 30;
const isDescription = (value: unknown): value is string => typeof value === "string" && value.length <= 160;

const RootSchema = z
  .object({ props: z.record(z.unknown()).default({}) })
  .default({ props: {} });

/** Forme de la page seule : les blocs sont vérifiés un par un ensuite. */
const PageShapeSchema = z.object({
  root: RootSchema,
  content: z.array(z.unknown()),
  zones: z.record(z.unknown()).optional(),
});

const RawBlockSchema = z.object({ type: z.string(), props: z.record(z.unknown()) });

/** Réglages de la page reconnus ; une valeur invalide ou vide est ignorée. */
function rootProps(props: Record<string, unknown>): PageRootProps {
  return {
    ...(isTitle(props.title) ? { title: props.title } : {}),
    ...(isProductId(props.productId) && props.productId !== "" ? { productId: props.productId } : {}),
    ...(isPageLang(props.lang) ? { lang: props.lang } : {}),
    ...(isFontId(props.headingFont) ? { headingFont: props.headingFont } : {}),
    ...(isFontId(props.bodyFont) ? { bodyFont: props.bodyFont } : {}),
    ...(isBrandColor(props.brandColor) ? { brandColor: props.brandColor.toLowerCase() } : {}),
    ...(isCorners(props.corners) ? { corners: props.corners } : {}),
    ...(typeof props.stickyOrder === "boolean" ? { stickyOrder: props.stickyOrder } : {}),
    ...(isStickyLabel(props.stickyLabel) && props.stickyLabel.trim() !== "" ? { stickyLabel: props.stickyLabel.trim() } : {}),
    ...(isDescription(props.description) && props.description.trim() !== "" ? { description: props.description.trim() } : {}),
  };
}

type BlockCheck = { ok: true; block: PageBlock } | { ok: false; error: string };

function checkBlock(raw: unknown): BlockCheck {
  const shape = RawBlockSchema.safeParse(raw);
  if (!shape.success) return { ok: false, error: "Bloc mal formé" };

  const { type, props } = shape.data;
  if (!isBlockType(type)) return { ok: false, error: `Bloc ${type} : type inconnu` };

  const result = BLOCK_SCHEMAS[type].safeParse(props);
  if (result.success) return { ok: true, block: { type, props: result.data } };

  const field = String(result.error.issues[0]?.path[0] ?? "");
  const label = BLOCK_FIELD_LABELS[type][field] ?? field;
  return { ok: false, error: `Bloc ${BLOCK_LABELS[type]} : « ${label} » invalide` };
}

export function validatePageContent(
  json: unknown,
): { ok: true; content: PageContent } | { ok: false; error: string } {
  const shape = PageShapeSchema.safeParse(json);
  if (!shape.success) return { ok: false, error: "Contenu de page invalide" };

  const { title, productId, lang, headingFont, bodyFont } = shape.data.root.props;
  if (title !== undefined && !isTitle(title)) return { ok: false, error: "« Titre de la page » invalide" };
  if (productId !== undefined && !isProductId(productId)) return { ok: false, error: "« Produit de la page » invalide" };
  if (lang !== undefined && !isPageLang(lang)) return { ok: false, error: "« Langue de la page » invalide" };
  for (const font of [headingFont, bodyFont]) {
    if (font !== undefined && !isFontId(font)) return { ok: false, error: "« Police » invalide" };
  }
  const { brandColor, corners, stickyOrder, stickyLabel } = shape.data.root.props;
  if (brandColor !== undefined && brandColor !== "auto" && !isBrandColor(brandColor)) return { ok: false, error: "« Couleur principale » invalide" };
  if (corners !== undefined && !isCorners(corners)) return { ok: false, error: "« Forme des coins » invalide" };
  if (stickyOrder !== undefined && typeof stickyOrder !== "boolean") return { ok: false, error: "« Bouton collé » invalide" };
  if (stickyLabel !== undefined && !isStickyLabel(stickyLabel)) return { ok: false, error: "« Texte du bouton collé » : 30 caractères au plus" };
  const { description } = shape.data.root.props;
  if (description !== undefined && !isDescription(description)) return { ok: false, error: "« Description » : 160 caractères au plus" };

  const blocks: PageBlock[] = [];
  for (const raw of shape.data.content) {
    const check = checkBlock(raw);
    if (!check.ok) return check;
    blocks.push(check.block);
  }
  return { ok: true, content: { root: { props: rootProps(shape.data.root.props) }, content: blocks } };
}

/** Contenu affichable, ou `null` si la forme même de la page est invalide. */
export function parsePageContent(json: unknown): PageContent | null {
  const shape = PageShapeSchema.safeParse(json);
  if (!shape.success) return null;

  const blocks: PageBlock[] = [];
  for (const raw of shape.data.content) {
    const check = checkBlock(raw);
    if (check.ok) blocks.push(check.block);
    else console.warn(`[page-content] bloc écarté à l'affichage — ${check.error}`);
  }
  return { root: { props: rootProps(shape.data.root.props) }, content: blocks };
}
