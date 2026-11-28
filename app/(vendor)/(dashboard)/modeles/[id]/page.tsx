// Aperçu d'un modèle : la démonstration dans un cadre ordinateur, tablette ou
// téléphone, et « Utiliser ce modèle ».

import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { BTN_GHOST, BTN_PRIMARY } from "@/components/dashboard/ui";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { libraryTemplate } from "@/templates/library";
import { PreviewFrame } from "./PreviewFrame";

export default async function TemplatePreviewPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  // Modèle personnel (« perso-<id> ») : seulement celui du vendeur connecté.
  const personal = id.startsWith("perso-")
    ? await prisma.customTemplate.findFirst({
        where: { id: id.slice(6), tenant: { ownerUserId: (await auth())?.user?.id ?? "" } },
        select: { id: true, name: true, category: true, siteType: true, description: true },
      })
    : null;
  const template = personal
    ? { id, name: personal.name, siteType: personal.siteType, category: personal.category, composition: { label: "personnelle" }, description: personal.description || "Votre modèle." }
    : libraryTemplate(id);
  if (!template) notFound();
  const useHref = personal ? `/sites/new?modele=perso:${personal.id}` : `/sites/new?modele=${template.id}`;
  const store = template.siteType === "STORE";
  return (
    <div className="flex w-full flex-col gap-4 p-5 sm:p-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <Link href={personal ? "/modeles/mes-modeles" : `/modeles${store ? "?type=boutique" : ""}`} className={BTN_GHOST} aria-label="Retour aux modèles">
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
        <Link href={useHref} className={BTN_PRIMARY}>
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
