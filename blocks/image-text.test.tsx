import { renderToStaticMarkup } from "react-dom/server";
import { imageTextConfig } from "@/blocks/image-text/config";
import { ImageText } from "@/blocks/image-text/ImageText";
import { BLOCK_LABELS, BLOCK_SCHEMAS, BLOCK_TYPES } from "@/blocks/schemas";

const MEDIA = { url: `/media/${"a".repeat(32)}.webp`, width: 720, height: 900 };
const defaults = imageTextConfig.defaultProps!;

describe("Image et texte", () => {
  it("est un bloc du vendeur, réglages par défaut valides", () => {
    expect(BLOCK_TYPES).toContain("ImageText");
    expect(BLOCK_LABELS.ImageText).toBe("Image et texte");
    const result = BLOCK_SCHEMAS.ImageText.safeParse({ id: "x", ...defaults });
    expect(result.success ? "ok" : JSON.stringify(result.error.issues[0])).toBe("ok");
  });

  it("photo d'un côté, titre, texte et bouton de l'autre", () => {
    const html = renderToStaticMarkup(<ImageText {...defaults} image={MEDIA} alt="Atelier" title="Notre savoir-faire" buttonHref="/catalogue" />);
    expect(html).toContain('alt="Atelier"');
    expect(html).toContain("<h2");
    expect(html).toContain("Notre savoir-faire");
    expect(html).toContain('href="/catalogue"');
    expect(html).toContain("md:grid-cols-2");
  });

  it("la photo passe après le texte quand elle est à la fin", () => {
    expect(renderToStaticMarkup(<ImageText {...defaults} image={MEDIA} imageSide="end" />)).toContain("md:order-last");
    expect(renderToStaticMarkup(<ImageText {...defaults} image={MEDIA} imageSide="start" />)).not.toContain("md:order-last");
  });

  it("sans photo : le texte seul sur le site, un emplacement dans l'éditeur", () => {
    const site = renderToStaticMarkup(<ImageText {...defaults} image={null} />);
    expect(site).not.toContain("<img");
    expect(site).not.toContain("md:grid-cols-2");
    expect(site).toContain("<h2");
    expect(renderToStaticMarkup(<ImageText {...defaults} image={null} editing renderEmpty={({ kind }) => <i data-vide={kind} />} />)).toContain('data-vide="image"');
  });

  it("vide : rien ; lien dangereux : pas de bouton", () => {
    expect(renderToStaticMarkup(<ImageText {...defaults} image={null} title="" body="" buttonLabel="" />)).toBe("");
    expect(renderToStaticMarkup(<ImageText {...defaults} image={MEDIA} buttonHref="javascript:alert(1)" />)).not.toContain("<a");
  });

  it("refuse un texte alternatif trop long et un côté inconnu", () => {
    expect(BLOCK_SCHEMAS.ImageText.safeParse({ id: "x", ...defaults, alt: "a".repeat(151) }).success).toBe(false);
    expect(BLOCK_SCHEMAS.ImageText.safeParse({ id: "x", ...defaults, imageSide: "left" }).success).toBe(false);
  });
});
