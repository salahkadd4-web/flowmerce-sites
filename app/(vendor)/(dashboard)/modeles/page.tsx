// « Modèles » : la galerie des 100 modèles Flowmerce (landing pages et boutiques),
// par secteur, avec recherche, aperçu et création d'un site à partir d'un modèle.

import Link from "next/link";
import { BTN_GHOST, PageHeader } from "@/components/dashboard/ui";
import { LIBRARY, SECTORS } from "@/templates/library";
import { TemplateGallery, type GalleryCard } from "./TemplateGallery";

export const metadata = { title: "Modèles — Flowmerce Sites" };

export default async function TemplatesPage({ searchParams }: { searchParams: Promise<{ type?: string }> }) {
  const { type } = await searchParams;
  const cards: GalleryCard[] = LIBRARY.map((t) => ({
    id: t.id,
    name: t.name,
    siteType: t.siteType,
    sectorId: t.sectorId,
    category: t.category,
    composition: t.composition.label,
    description: t.description,
    cover: t.cover,
    preview: t.preview,
  }));
  return (
    <div className="w-full max-w-6xl p-5 sm:p-10">
      <PageHeader
        title="Modèles"
        subtitle="50 landing pages et 50 boutiques, pensés par secteur. Prévisualisez, puis créez votre site : tout reste modifiable dans l'éditeur."
        action={
          <Link href="/modeles/mes-modeles" className={BTN_GHOST}>
            Mes modèles
          </Link>
        }
      />
      <TemplateGallery cards={cards} sectors={SECTORS.map((s) => ({ id: s.id, label: s.label }))} initialType={type === "boutique" ? "STORE" : "LANDING"} />
    </div>
  );
}
