// Rendu partagé de /catalogue et /categorie/<adresse> : boutiques seulement.

import type { Data } from "@puckeditor/core";
import { Render } from "@puckeditor/core/rsc";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BUYER_TEXT } from "@/blocks/i18n";
import { puckConfig } from "@/blocks/puck.config";
import { PUBLIC_FIELD_TRANSFORMS } from "@/blocks/render-transforms";
import { getCatalog, parseCatalogQuery } from "@/lib/catalogue-query";
import { cataloguePageContent } from "@/lib/product-page";
import { getStorefront } from "@/lib/storefront";
import { getPage, getSiteByHost } from "@/lib/tenant";

export type CatalogueParams = { host: string; slug?: string };
export type SearchParams = Record<string, string | string[] | undefined>;

async function load(params: CatalogueParams, searchParams: SearchParams) {
  const site = await getSiteByHost(params.host);
  if (!site || site.type !== "STORE") return null;
  const home = await getPage(site.id, "");
  if (!home) return null;
  const query = parseCatalogQuery(searchParams, params.slug ?? null);
  const [storefront, result] = await Promise.all([getStorefront(site, undefined), getCatalog(site.tenantId, query)]);
  // Une adresse de catégorie inconnue répond 404.
  if (result.current === undefined) return null;
  return { site, query, content: cataloguePageContent(home.content), metadata: { ...storefront, browse: { ...result, query } } };
}

export async function catalogueMetadata(params: CatalogueParams, searchParams: SearchParams): Promise<Metadata> {
  const data = await load(params, searchParams);
  if (!data) return {};
  const lang = data.content.root.props.lang ?? "fr";
  const title = data.metadata.browse.current?.name ?? BUYER_TEXT[lang].catalogueTitle;
  // Une recherche ou une page 2 n'est pas une page à indexer : seule la page du catalogue l'est.
  const indexable = !data.query.q && data.query.page === 1;
  return { title: `${title} — ${data.site.name}`, robots: indexable ? undefined : { index: false, follow: true } };
}

export async function CataloguePage({ params, searchParams }: { params: CatalogueParams; searchParams: SearchParams }) {
  const data = await load(params, searchParams);
  if (!data) notFound();
  return (
    <main className="min-h-dvh">
      <Render config={puckConfig} fieldTransforms={PUBLIC_FIELD_TRANSFORMS} data={data.content as Data} metadata={{ ...data.metadata, lang: data.content.root.props.lang ?? "fr" }} />
    </main>
  );
}
