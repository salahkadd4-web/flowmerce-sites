// app/s/[host]/categorie/[slug]/page.tsx — une catégorie du catalogue d'une boutique.

import { catalogueMetadata, CataloguePage, type SearchParams } from "../../catalogue/render";

type Props = { params: Promise<{ host: string; slug: string }>; searchParams: Promise<SearchParams> };

export async function generateMetadata({ params, searchParams }: Props) {
  return catalogueMetadata(await params, await searchParams);
}

export default async function Page({ params, searchParams }: Props) {
  return <CataloguePage params={await params} searchParams={await searchParams} />;
}
