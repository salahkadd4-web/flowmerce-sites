// lib/ai/sanitize.ts — copie nettoyée d'un modèle pour le dataset IA.
//
// Ne garde que ce qui apprend à composer un site : sections, ordre, réglages de
// design, textes commerciaux débarrassés de toute coordonnée. Retire : identifiants,
// produits, photos (remplacées par leurs dimensions), nom de la boutique, coordonnées
// et réseaux, liens externes, noms et textes des avis (données de clients).

import { createHash } from "node:crypto";

export type Snapshot = { root: { props: Record<string, unknown> }; content: { type: string; props: Record<string, unknown> }[] };

const ROOT_KEPT = ["lang", "headingFont", "bodyFont", "brandColor", "corners", "stickyOrder", "stickyLabel"];

// Champs de coordonnées et d'identité, vidés quel que soit le bloc.
const CONTACT_FIELDS = ["phone", "email", "facebook", "instagram", "tiktok", "shopName"];
// Textes qui décrivent les photos du vendeur (souvent des personnes) : vidés.
const PHOTO_TEXT_FIELDS = ["alt", "imageAlt"];

const EMAIL = /[^\s<>@]+@[^\s<>@]+\.[a-z]{2,}/gi;
const URL = /\b(?:https?:\/\/|www\.)\S+|\b[a-z0-9-]+\.(?:com|dz|net|org|fr|me|io|shop|store)(?:\/\S*)?/gi;
const PHONE = /(?:\+?\d[\s.-]?){8,}\d/g;
const HANDLE = /(^|\s)@[a-z0-9_.]{2,}/gi;

/** Texte sans email, lien, téléphone ni compte de réseau social. */
export function scrubText(value: string): string {
  return value.replace(EMAIL, "[email]").replace(URL, "[lien]").replace(PHONE, "[téléphone]").replace(HANDLE, "$1[compte]");
}

const isImage = (value: unknown): value is { url: string; width: number; height: number } =>
  !!value && typeof value === "object" && typeof (value as { url?: unknown }).url === "string" && typeof (value as { width?: unknown }).width === "number";

/** Lien gardé seulement s'il reste dans le site : ancre ou page. */
const keepLink = (href: string) => (/^#[A-Za-z0-9_-]+$/.test(href) || /^\/(?!\/)[a-z0-9/_#-]*$/.test(href) ? href : "");

function clean(value: unknown, key: string, path: string, removed: Set<string>): unknown {
  if (isImage(value)) {
    removed.add(`${path}:image`);
    return { placeholder: "image", width: value.width, height: value.height };
  }
  if (Array.isArray(value)) return value.map((item) => clean(item, key, path, removed));
  if (value && typeof value === "object") {
    return Object.fromEntries(Object.entries(value as Record<string, unknown>).map(([k, v]) => [k, clean(v, k, path, removed)]));
  }
  if (typeof value !== "string") return value;
  if (key === "href" || key === "buttonHref") return keepLink(value);
  return scrubText(value);
}

export function sanitizeTemplate(data: unknown): { snapshot: Snapshot; removed: string[] } {
  const removed = new Set<string>();
  const page = (data ?? {}) as { root?: { props?: Record<string, unknown> }; content?: { type?: unknown; props?: Record<string, unknown> }[] };
  const rootIn = page.root?.props ?? {};
  for (const key of Object.keys(rootIn)) if (!ROOT_KEPT.includes(key) && key !== "title") removed.add(`root.${key}`);
  const root = Object.fromEntries(ROOT_KEPT.filter((key) => rootIn[key] !== undefined).map((key) => [key, clean(rootIn[key], key, "root", removed)]));

  const content = (page.content ?? []).map((block, index) => {
    const type = typeof block.type === "string" ? block.type : "Inconnu";
    const props: Record<string, unknown> = { ...(block.props ?? {}) };
    for (const field of CONTACT_FIELDS) {
      if (typeof props[field] === "string" && props[field] !== "") removed.add(`${type}.${field}`);
      if (field in props) props[field] = "";
    }
    for (const field of PHOTO_TEXT_FIELDS) if (field in props) props[field] = "";
    if (type === "Reviews" && Array.isArray(props.items)) {
      // Témoignages : prénom, ville et texte sont ceux de clients réels.
      props.items = props.items.map((item: Record<string, unknown>) => ({ rating: item.rating }));
      removed.add("Reviews.items");
    }
    if (type === "Catalogue" && Array.isArray(props.chosen)) {
      props.chosen = [];
      removed.add("Catalogue.chosen");
    }
    const cleaned = clean(props, "", type, removed) as Record<string, unknown>;
    return { type, props: { ...cleaned, id: `s${index + 1}` } };
  });

  return { snapshot: { root: { props: root }, content }, removed: [...removed].sort() };
}

function stable(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(stable).join(",")}]`;
  if (value && typeof value === "object") {
    return `{${Object.keys(value as object)
      .sort()
      .map((key) => `${JSON.stringify(key)}:${stable((value as Record<string, unknown>)[key])}`)
      .join(",")}}`;
  }
  return JSON.stringify(value);
}

/** Empreinte d'une copie nettoyée : deux collectes du même contenu n'en font qu'une. */
export function contentHash(snapshot: Snapshot): string {
  return createHash("sha256").update(stable(snapshot)).digest("hex");
}
