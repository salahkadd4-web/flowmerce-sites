import { validatePageContent } from "@/lib/page-content";
import { ARABIC } from "./arabic";
import { pageFromTemplate, templateById, TEMPLATES } from "./index";

// Champs techniques (identifiants, couleurs, réglages) : jamais traduits.
const TECHNICAL = new Set([
  "id", "type", "background", "spacing", "width", "titleSize", "textSize", "titleColor", "textColor", "align", "size", "color",
  "corners", "lang", "headingFont", "bodyFont", "brandColor", "icon", "rounded", "thumbSize", "buttonHref", "url", "backgroundColor",
  "email", "phone", "facebook", "instagram", "tiktok", "endsAt", "href", "selection", "columns",
]);

/** Textes visibles encore écrits en lettres latines (un mot de 3 lettres ou plus). */
function latinTexts(value: unknown, key = ""): string[] {
  if (Array.isArray(value)) return value.flatMap((item) => latinTexts(item, key));
  if (value && typeof value === "object") return Object.entries(value).flatMap(([k, v]) => latinTexts(v, k));
  if (typeof value === "string" && !TECHNICAL.has(key) && /[A-Za-zÀ-ÿ]{3,}/.test(value.replace(/<\/?(p|strong|em|u|s|br)>/g, ""))) return [`${key}: ${value}`];
  return [];
}

describe("modèles en arabe", () => {
  it("chaque modèle a sa version arabe", () => {
    expect(Object.keys(ARABIC).sort()).toEqual(TEMPLATES.map((t) => t.id).sort());
  });

  it.each(TEMPLATES.map((t) => t.id))("%s : chaque section traduite existe dans le modèle", (id) => {
    const ids = new Set((templateById(id)!.data as { content: { props: { id: string } }[] }).content.map((b) => b.props.id));
    for (const blockId of Object.keys(ARABIC[id].blocks)) expect(ids, blockId).toContain(blockId);
  });

  it.each(TEMPLATES.map((t) => t.id))("%s : contenu valide, en arabe, sans texte français restant", (id) => {
    const page = pageFromTemplate(templateById(id)!, "متجر أمينة", "ar");
    const result = validatePageContent(page);
    expect(result.ok ? "ok" : result.error).toBe("ok");
    if (!result.ok) return;
    expect(result.content.root.props.lang).toBe("ar");
    expect(latinTexts((page as { content: unknown }).content)).toEqual([]);
  });

  it("la version arabe garde les photos, les couleurs et l'ordre des sections", () => {
    const fr = templateById("mode")!.data as { content: { type: string; props: { style?: unknown } }[] };
    const ar = pageFromTemplate(templateById("mode")!, "x", "ar") as typeof fr;
    expect(ar.content.map((b) => b.type)).toEqual(fr.content.map((b) => b.type));
    expect(ar.content.map((b) => b.props.style)).toEqual(fr.content.map((b) => b.props.style));
  });

  it("le pied de page porte le nom du site, et le modèle français n'est pas modifié", () => {
    const before = JSON.stringify(templateById("montres")!.data);
    const page = pageFromTemplate(templateById("montres")!, "متجر أمينة", "ar") as { content: { type: string; props: { shopName?: string } }[] };
    expect(page.content.find((b) => b.type === "Footer")?.props.shopName).toBe("متجر أمينة");
    expect(JSON.stringify(templateById("montres")!.data)).toBe(before);
  });
});
