// lib/seo.ts — référencement des sites vendeurs : description, image de partage,
// sitemap.xml, robots.txt et données structurées (schema.org). Fonctions pures.

type Block = { type?: string; props?: Record<string, unknown> };
type Content = { root: { props: Record<string, unknown> }; content: Block[] };

const MAX_DESCRIPTION = 160;

const plain = (value: unknown) =>
  typeof value === "string"
    ? value
        .replace(/<[^>]*>/g, " ")
        .replace(/&nbsp;/g, " ")
        .replace(/\s+/g, " ")
        .trim()
    : "";

/** Description de la page : celle du vendeur, sinon le premier texte (sous-titre, texte, avantage). */
export function pageDescription(content: Content): string | null {
  const own = plain(content.root.props.description);
  if (own) return own.slice(0, MAX_DESCRIPTION);
  for (const block of content.content) {
    for (const key of ["subtitle", "body", "text"]) {
      const text = plain(block.props?.[key]);
      if (text.length >= 10) return text.slice(0, MAX_DESCRIPTION);
    }
  }
  return null;
}

const absolute = (url: string, base: string) => (url.startsWith("http") ? url : `${base}${url}`);

/** Photo pour le partage (Open Graph) : celle de la première section qui en a une. */
export function pageImage(content: Content, base: string): string | null {
  for (const block of content.content) {
    const props = block.props ?? {};
    const style = props.style as { background?: string; backgroundImage?: { url?: string } | null } | undefined;
    if (style?.background === "image" && typeof style.backgroundImage?.url === "string") return absolute(style.backgroundImage.url, base);
    const image = props.image as { url?: string } | null | undefined;
    if (typeof image?.url === "string") return absolute(image.url, base);
  }
  return null;
}

const xmlEscape = (value: string) => value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

export function sitemapXml(base: string, entries: { path: string; updatedAt: Date | null }[]): string {
  const urls = entries
    .map(({ path, updatedAt }) => {
      const loc = `<loc>${xmlEscape(`${base}${path || "/"}`)}</loc>`;
      const lastmod = updatedAt ? `<lastmod>${updatedAt.toISOString().slice(0, 10)}</lastmod>` : "";
      return `  <url>${loc}${lastmod}</url>`;
    })
    .join("\n");
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`;
}

export function robotsTxt(base: string): string {
  return ["User-agent: *", "Allow: /", "Disallow: /panier", "Disallow: /merci", "Disallow: /api/", "", `Sitemap: ${base}/sitemap.xml`, ""].join("\n");
}

export function productJsonLd(
  product: { name: string; description: string; price: number; images: { url: string; width?: number; height?: number }[]; variants: { inStock: boolean }[] },
  url: string,
  base: string,
): Record<string, unknown> {
  return {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    ...(product.description ? { description: product.description.slice(0, 500) } : {}),
    ...(product.images.length ? { image: product.images.map((image) => absolute(image.url, base)) } : {}),
    offers: {
      "@type": "Offer",
      price: String(product.price),
      priceCurrency: "DZD",
      availability: product.variants.some((v) => v.inStock) ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
      url,
    },
  };
}

/** JSON-LD sûr dans une balise <script> : « < » échappé, jamais de fin de balise injectée. */
export function jsonLdScript(data: unknown): string {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}
