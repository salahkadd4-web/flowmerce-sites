// « Mes modèles » : les modèles personnels du vendeur (20 au plus) — modifier,
// dupliquer, supprimer, prévisualiser, réutiliser pour un nouveau site.

import Link from "next/link";
import { BTN_GHOST, Card, EmptyState, PageHeader } from "@/components/dashboard/ui";
import { auth } from "@/lib/auth";
import { listCustomTemplates, MAX_CUSTOM_TEMPLATES } from "@/lib/custom-templates";
import { LayoutTemplate } from "lucide-react";
import { MyTemplates } from "./MyTemplates";

export const metadata = { title: "Mes modèles — Flowmerce Sites" };

export default async function MyTemplatesPage() {
  const session = await auth();
  const templates = session?.user ? await listCustomTemplates(session.user.id) : [];
  return (
    <div className="w-full max-w-4xl p-5 sm:p-10">
      <PageHeader
        title="Mes modèles"
        subtitle={`${templates.length} sur ${MAX_CUSTOM_TEMPLATES}. Enregistrez une page comme modèle depuis l'éditeur (bouton « Modèles »). Vos modèles restent privés.`}
        action={
          <Link href="/modeles" className={BTN_GHOST}>
            Modèles Flowmerce
          </Link>
        }
      />
      {templates.length === 0 ? (
        <Card padded={false}>
          <EmptyState icon={LayoutTemplate} title="Aucun modèle personnel pour l'instant." hint="Dans l'éditeur, ouvrez « Modèles » puis « Enregistrer cette page comme modèle »." />
        </Card>
      ) : (
        <MyTemplates
          templates={templates.map((t) => ({ id: t.id, name: t.name, category: t.category, description: t.description, siteType: t.siteType, createdAt: t.createdAt.toISOString(), cover: t.cover, granted: t.consent.granted }))}
        />
      )}
    </div>
  );
}
