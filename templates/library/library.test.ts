import fs from "node:fs";
import path from "node:path";
import { imageSize } from "image-size";
import { validatePageContent } from "@/lib/page-content";
import { demoProducts } from "@/lib/template-demo";
import { LIBRARY, SECTORS } from "./index";
import { PHOTO_SECTORS, photoAlt, sectorPhoto, type PhotoName } from "./photos";

const landings = LIBRARY.filter((t) => t.siteType === "LANDING");
const stores = LIBRARY.filter((t) => t.siteType === "STORE");

// Répartition demandée (mission du 2026-11-28) ; « Généraliste » complète jusqu'à 50.
const EXPECTED: Record<string, number> = {
  "Mode homme": 3,
  "Mode femme": 3,
  "Mode enfant et bébé": 2,
  "Chaussures et baskets": 2,
  "Sacs et accessoires": 2,
  "Beauté et cosmétiques": 3,
  Parfumerie: 2,
  "Bijoux et montres": 2,
  "Maison et décoration": 3,
  Mobilier: 2,
  Électroménager: 2,
  "Électronique et high-tech": 3,
  "Téléphones et accessoires": 2,
  "Sport et fitness": 2,
  "Santé et bien-être": 2,
  "Alimentation et épicerie": 2,
  "Artisanat et cadeaux": 2,
  Animalerie: 2,
  "Automobile et accessoires": 2,
  "Fournitures scolaires et bureau": 2,
  "Jardinage et bricolage": 2,
  "Produits numériques": 1,
  "Généraliste (tous produits)": 2,
};

const count = (list: typeof LIBRARY) => list.reduce<Record<string, number>>((acc, t) => ({ ...acc, [t.category]: (acc[t.category] ?? 0) + 1 }), {});

describe("bibliothèque de modèles", () => {
  it("50 landing pages et 50 boutiques", () => {
    expect(landings).toHaveLength(50);
    expect(stores).toHaveLength(50);
  });

  it("répartition par catégorie, identique pour les deux types", () => {
    expect(count(landings)).toEqual(EXPECTED);
    expect(count(stores)).toEqual(EXPECTED);
    expect(SECTORS).toHaveLength(Object.keys(EXPECTED).length);
  });

  it("identifiants et noms uniques", () => {
    expect(new Set(LIBRARY.map((t) => t.id)).size).toBe(100);
    expect(new Set(LIBRARY.map((t) => t.name)).size).toBe(100);
  });

  it("jamais deux fois la même composition dans un secteur ; toutes les compositions servent", () => {
    for (const sector of SECTORS) {
      for (const kind of ["LANDING", "STORE"] as const) {
        const ids = LIBRARY.filter((t) => t.sectorId === sector.id && t.siteType === kind).map((t) => t.composition.id);
        expect(new Set(ids).size, `${sector.id} ${kind}`).toBe(ids.length);
      }
    }
    expect(new Set(landings.map((t) => t.composition.id)).size).toBe(10);
    expect(new Set(stores.map((t) => t.composition.id)).size).toBe(8);
  });

  it("aucun modèle n'est une copie d'un autre : structure, palette et polices diffèrent", () => {
    const signatures = LIBRARY.map((t) => JSON.stringify([t.siteType, t.build("fr").content.map((b) => b.type), t.style]));
    expect(new Set(signatures).size).toBe(100);
  });

  it.each(LIBRARY.map((t) => [t.id, t] as const))("%s : contenu valide en français et en arabe", (_id, template) => {
    for (const lang of ["fr", "ar"] as const) {
      const result = validatePageContent(template.build(lang));
      expect(result.ok ? "ok" : `${lang} ${result.error}`).toBe("ok");
    }
  });

  it("une boutique a son en-tête avec panier et son catalogue ; une landing page a son formulaire", () => {
    for (const t of stores) {
      const content = t.build("fr").content;
      expect(content[0]).toMatchObject({ type: "Header", props: { showCart: true } });
      expect(content.some((b) => b.type === "Catalogue")).toBe(true);
      expect(content.some((b) => b.type === "OrderForm")).toBe(false);
    }
    for (const t of landings) expect(t.build("fr").content.some((b) => b.type === "OrderForm"), t.id).toBe(true);
  });

  it("le bouton de la bannière mène à une section qui existe", () => {
    for (const t of LIBRARY) {
      const content = t.build("fr").content;
      const hero = content.find((b) => b.type === "Hero");
      if (!hero) continue;
      const href = String(hero.props.buttonHref);
      if (href.startsWith("#produit-")) expect(content.some((b) => b.type === "Product" && `#produit-${b.props.id}` === href), t.id).toBe(true);
      else expect(["#commande", "/catalogue"], t.id).toContain(href);
    }
  });

  it("en arabe, aucun texte visible en lettres latines", () => {
    const TECHNICAL = new Set(["id", "type", "background", "spacing", "width", "titleSize", "textSize", "titleColor", "textColor", "align", "size", "color", "corners", "lang", "headingFont", "bodyFont", "brandColor", "icon", "rounded", "thumbSize", "buttonHref", "href", "url", "backgroundColor", "selection", "columns", "endsAt", "imageSide"]);
    const latin = (value: unknown, key = ""): string[] => {
      if (Array.isArray(value)) return value.flatMap((v) => latin(v, key));
      if (value && typeof value === "object") return Object.entries(value).flatMap(([k, v]) => latin(v, k));
      return typeof value === "string" && !TECHNICAL.has(key) && /[A-Za-zÀ-ÿ]{3,}/.test(value.replace(/<\/?(p|strong|em)>/g, "")) ? [`${key}: ${value}`] : [];
    };
    for (const t of LIBRARY) expect(latin(t.build("ar").content), t.id).toEqual([]);
  });

  it("chaque photo existe, aux dimensions annoncées", () => {
    const seen = new Map<string, { width: number; height: number }>();
    for (const t of LIBRARY) {
      JSON.stringify(t.build("fr"), (key, value) => {
        if (value && typeof value === "object" && typeof value.url === "string" && value.url.startsWith("/templates/")) seen.set(value.url, { width: value.width, height: value.height });
        return value;
      });
    }
    expect(seen.size).toBeGreaterThan(0);
    for (const [url, size] of seen) {
      const file = path.join(process.cwd(), "public", url);
      expect(fs.existsSync(file), url).toBe(true);
      const actual = imageSize(fs.readFileSync(file));
      expect({ width: actual.width, height: actual.height }, url).toEqual(size);
    }
  });

  it("chaque secteur a ses six photos, légères, aux formats communs, décrites en deux langues", () => {
    expect([...PHOTO_SECTORS].sort()).toEqual(SECTORS.map((sector) => sector.id).sort());
    const names: PhotoName[] = ["banniere", "ambiance", "produit-1", "produit-2", "produit-3", "produit-4"];
    for (const sector of SECTORS) {
      for (const name of names) {
        const photo = sectorPhoto(sector.id, name);
        const file = path.join(process.cwd(), "public", photo.url);
        expect(fs.existsSync(file), photo.url).toBe(true);
        expect(fs.statSync(file).size, photo.url).toBeLessThan(400_000);
        const actual = imageSize(fs.readFileSync(file));
        expect({ width: actual.width, height: actual.height }, photo.url).toEqual({ width: photo.width, height: photo.height });
      }
      for (const name of ["banniere", "ambiance"] as const) {
        expect(photoAlt(sector.id, name, "fr").length, sector.id).toBeGreaterThan(10);
        expect(photoAlt(sector.id, name, "ar"), sector.id).toMatch(/[؀-ۿ]/);
      }
    }
  });

  it("chaque produit de démonstration a sa photo, dans les deux langues", () => {
    for (const t of LIBRARY) {
      for (const lang of ["fr", "ar"] as const) {
        const products = demoProducts(t, lang);
        products.forEach((product, index) => expect(product.images[0]?.url, `${t.id} ${index}`).toBe(`/templates/lib-${t.sectorId}/produit-${(index % 4) + 1}.webp`));
      }
    }
  });

  it("la photo de bannière ou la section « Image et texte » illustre la plupart des modèles", () => {
    const illustrated = LIBRARY.filter((t) => JSON.stringify(t.build("fr").content).includes("/templates/lib-"));
    expect(illustrated.length).toBeGreaterThanOrEqual(80);
    const withImageText = LIBRARY.filter((t) => t.build("fr").content.some((block) => block.type === "ImageText"));
    expect(withImageText.length).toBeGreaterThanOrEqual(30);
    for (const t of withImageText) {
      const block = t.build("ar").content.find((b) => b.type === "ImageText")!;
      expect(block.props.alt, t.id).toMatch(/[؀-ۿ]/);
      expect(block.props.image, t.id).toMatchObject({ url: `/templates/lib-${t.sectorId}/ambiance.webp` });
    }
  });

  it("chaque modèle a sa capture d'écran pour les cartes (640 × 800)", () => {
    for (const t of LIBRARY) {
      expect(t.preview, t.id).toBe(`/templates/apercus/${t.id}.webp`);
      const file = path.join(process.cwd(), "public", t.preview);
      expect(fs.existsSync(file), t.id).toBe(true);
      const actual = imageSize(fs.readFileSync(file));
      expect({ width: actual.width, height: actual.height }, t.id).toEqual({ width: 640, height: 800 });
    }
  });

  it("chaque modèle a une description, un aperçu et des produits de démonstration", () => {
    for (const t of LIBRARY) {
      expect(t.description.length, t.id).toBeGreaterThan(20);
      expect(t.cover.color).toMatch(/^#[0-9a-f]{6}$/i);
      expect(t.demo.products.length).toBeGreaterThanOrEqual(4);
      expect(t.demo.productNamesAr).toHaveLength(t.demo.products.length);
    }
  });
});
