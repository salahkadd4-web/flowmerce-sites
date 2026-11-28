// app/s/[host]/catalogue/page.tsx — catalogue d'une boutique (?q=&tri=&page=).

import { catalogueMetadata, CataloguePage, type SearchParams } from "./render";

type Props = { params: Promise<{ host: string }>; searchParams: Promise<SearchParams> };

export async function generateMetadata({ params, searchParams }: Props) {
  return catalogueMetadata(await params, await searchParams);
}

export default async function Page({ params, searchParams }: Props) {
  return <CataloguePage params={await params} searchParams={await searchParams} />;
}
