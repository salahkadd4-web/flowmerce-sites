// app/s/[host]/produit/[id]/page.tsx — page d'un produit sur le site du vendeur.
//
// Les cartes du catalogue y mènent. La page est construite à partir de l'accueil
// publié (en-tête, thème, pied de page, style de la fiche et du formulaire) :
// lib/product-page.ts. Un produit inactif ou d'un autre vendeur répond 404.

import type { Data } from "@puckeditor/core";
import { Render } from "@puckeditor/core/rsc";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { puckConfig } from "@/blocks/puck.config";
import { PUBLIC_FIELD_TRANSFORMS } from "@/blocks/render-transforms";
import { productPageContent } from "@/lib/product-page";
import { getRelated } from "@/lib/catalogue-query";
import { jsonLdScript, productJsonLd } from "@/lib/seo";
import { siteBase } from "@/lib/site-base";
import { getStorefront } from "@/lib/storefront";
import { getPage, getSiteByHost } from "@/lib/tenant";

type Props = { params: Promise<{ host: string; id: string }> };

async function load(params: Props["params"]) {
  const { host, id } = await params;
  if (!/^[A-Za-z0-9_-]{1,40}$/.test(id)) return null;
  const site = await getSiteByHost(host);
  if (!site) return null;
  const home = await getPage(site.id, "");
  if (!home) return null;
  const [base, related] = await Promise.all([getStorefront(site, id), site.type === "STORE" ? getRelated(site.tenantId, id) : []]);
  const product = base.products[id];
  if (!product) return null;
  const storefront = { ...base, related };
  return { site, home, storefront, product, content: productPageContent(home.content, id, { store: site.type === "STORE" }) };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const data = await load(params);
  if (!data) return {};
  const base = siteBase(data.site.subdomain);
  const title = `${data.product.name} — ${data.site.name}`;
  const description = data.product.description.slice(0, 160) || undefined;
  const url = `${base}/produit/${data.product.id}`;
  const image = data.product.images[0] ? `${base}${data.product.images[0].url}` : undefined;
  return { title, description, alternates: { canonical: url }, openGraph: { title, description, url, siteName: data.site.name, type: "website", ...(image ? { images: [image] } : {}) } };
}

export default async function ProductPage({ params }: Props) {
  const data = await load(params);
  if (!data) notFound();
  return (
    <main className="min-h-dvh">
      <script
        type="application/ld+json"
        // Données du serveur (produit relu en base), échappées par jsonLdScript.
        dangerouslySetInnerHTML={{ __html: jsonLdScript(productJsonLd(data.product, `${siteBase(data.site.subdomain)}/produit/${data.product.id}`, siteBase(data.site.subdomain))) }}
      />
      <Render
        config={puckConfig}
        fieldTransforms={PUBLIC_FIELD_TRANSFORMS}
        data={data.content as Data}
        metadata={{ ...data.storefront, lang: data.content.root.props.lang ?? "fr" }}
      />
    </main>
  );
}
