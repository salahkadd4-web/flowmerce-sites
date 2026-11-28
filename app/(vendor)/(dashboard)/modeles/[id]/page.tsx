// Aperçu d'un modèle : la démonstration dans un cadre ordinateur, tablette ou
// téléphone, et « Utiliser ce modèle ».

import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { BTN_GHOST, BTN_PRIMARY } from "@/components/dashboard/ui";
import { libraryTemplate } from "@/templates/library";
import { PreviewFrame } from "./PreviewFrame";

export default async function TemplatePreviewPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const template = libraryTemplate(id);
  if (!template) notFound();
  const store = template.siteType === "STORE";
  return (
    <div className="flex w-full flex-col gap-4 p-5 sm:p-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <Link href={`/modeles${store ? "?type=boutique" : ""}`} className={BTN_GHOST} aria-label="Retour aux modèles">
            <ArrowLeft size={15} aria-hidden />
            Modèles
          </Link>
          <div className="min-w-0">
            <h1 className="truncate text-[18px] font-bold text-ink">{template.name}</h1>
            <p className="text-[12px] text-body">
              {template.category} · {store ? "Boutique" : "Landing page"} · composition « {template.composition.label} »
            </p>
          </div>
        </div>
        <Link href={`/sites/new?modele=${template.id}`} className={BTN_PRIMARY}>
          Utiliser ce modèle
        </Link>
      </div>
      <p className="text-[13px] text-body">
        {template.description} Démonstration avec des produits fictifs{store ? " : naviguez dans le catalogue, les fiches produits et les pages." : "."} Les commandes y sont désactivées.
      </p>
      <PreviewFrame src={`/apercu-modele/${template.id}`} title={`Démonstration du modèle ${template.name}`} />
    </div>
  );
}
