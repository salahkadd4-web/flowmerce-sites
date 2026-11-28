import { pageDescription, pageImage, productJsonLd, robotsTxt, sitemapXml } from "./seo";

const BASE = "https://amina.flowmerce.dz";

it("sitemap : une adresse par page, échappée, avec sa date", () => {
  const xml = sitemapXml(BASE, [
    { path: "", updatedAt: new Date("2026-11-28T10:00:00Z") },
    { path: "/produit/p1?x=1&y=2", updatedAt: null },
  ]);
  expect(xml).toContain("<loc>https://amina.flowmerce.dz/</loc>");
  expect(xml).toContain("<lastmod>2026-11-28</lastmod>");
  expect(xml).toContain("/produit/p1?x=1&amp;y=2");
  expect(xml.startsWith('<?xml version="1.0" encoding="UTF-8"?>')).toBe(true);
});

it("robots.txt : tout est permis sauf le panier et la recherche, sitemap indiqué", () => {
  const txt = robotsTxt(BASE);
  expect(txt).toContain("Disallow: /panier");
  expect(txt).toContain("Disallow: /merci");
  expect(txt).toContain(`Sitemap: ${BASE}/sitemap.xml`);
});

it("description : celle du vendeur, sinon le premier texte de la page, sans balises, 160 caractères", () => {
  const content = { root: { props: {} }, content: [{ type: "Hero", props: { title: "<p>Titre</p>", subtitle: "<p>Des <strong>robes</strong> en lin.</p>" } }] };
  expect(pageDescription({ ...content, root: { props: { description: "Ma description" } } })).toBe("Ma description");
  expect(pageDescription(content)).toBe("Des robes en lin.");
  expect(pageDescription({ root: { props: {} }, content: [{ type: "Text", props: { body: "x".repeat(300) } }] })?.length).toBe(160);
});

it("image de partage : la photo de la bannière, en adresse complète", () => {
  const content = { root: { props: {} }, content: [{ type: "Hero", props: { image: null, style: { background: "image", backgroundImage: { url: "/media/abc.webp", width: 1, height: 1 } } } }] };
  expect(pageImage(content, BASE)).toBe(`${BASE}/media/abc.webp`);
  expect(pageImage({ root: { props: {} }, content: [] }, BASE)).toBeNull();
});

it("données structurées d'un produit : prix en dinars, disponibilité", () => {
  const ld = productJsonLd(
    { name: "Robe", description: "Lin", price: 4900, images: [{ url: "/media/r.webp", width: 1, height: 1 }], variants: [{ inStock: false }, { inStock: true }] },
    `${BASE}/produit/p1`,
    BASE,
  );
  expect(ld).toMatchObject({
    "@type": "Product",
    name: "Robe",
    image: [`${BASE}/media/r.webp`],
    offers: { "@type": "Offer", price: "4900", priceCurrency: "DZD", availability: "https://schema.org/InStock", url: `${BASE}/produit/p1` },
  });
});
