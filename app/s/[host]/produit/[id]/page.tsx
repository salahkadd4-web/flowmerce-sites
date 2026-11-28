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
  return { title: `${data.product.name} — ${data.site.name}`, description: data.product.description.slice(0, 160) || undefined };
}

export default async function ProductPage({ params }: Props) {
  const data = await load(params);
  if (!data) notFound();
  return (
    <main className="min-h-dvh">
      <Render
        config={puckConfig}
        fieldTransforms={PUBLIC_FIELD_TRANSFORMS}
        data={data.content as Data}
        metadata={{ ...data.storefront, lang: data.content.root.props.lang ?? "fr" }}
      />
    </main>
  );
}
