// app/s/[host]/panier/page.tsx — panier d'une boutique : articles, puis commande à la
// livraison pour tout le panier. En-tête, thème et pied de page de l'accueil publié.
// Une landing page n'a pas de panier : 404.

import type { Data } from "@puckeditor/core";
import { Render } from "@puckeditor/core/rsc";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BUYER_TEXT } from "@/blocks/i18n";
import { puckConfig } from "@/blocks/puck.config";
import { PUBLIC_FIELD_TRANSFORMS } from "@/blocks/render-transforms";
import { cartPageContent } from "@/lib/product-page";
import { getStorefront } from "@/lib/storefront";
import { getPage, getSiteByHost } from "@/lib/tenant";

type Props = { params: Promise<{ host: string }> };

async function load(params: Props["params"]) {
  const { host } = await params;
  const site = await getSiteByHost(host);
  if (!site || site.type !== "STORE") return null;
  const home = await getPage(site.id, "");
  if (!home) return null;
  const storefront = await getStorefront(site, undefined);
  return { site, storefront, content: cartPageContent(home.content) };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const data = await load(params);
  if (!data) return {};
  return { title: `${BUYER_TEXT[data.content.root.props.lang ?? "fr"].cartTitle} — ${data.site.name}`, robots: { index: false } };
}

export default async function CartPage({ params }: Props) {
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
