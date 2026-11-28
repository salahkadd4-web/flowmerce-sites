// « Créer un site » — assistant en quatre étapes (boutique, modèle, produit, livraison) ; puis ouverture de l'éditeur.

import { Card, PageHeader } from "@/components/dashboard/ui";
import { auth } from "@/lib/auth";
import { listCustomTemplates } from "@/lib/custom-templates";
import { env } from "@/lib/env";
import { ALL_TEMPLATES, siteTypeOf, templateById } from "@/templates";
import { NewSiteForm } from "./NewSiteForm";

export default async function NewSitePage({ searchParams }: { searchParams: Promise<{ modele?: string }> }) {
  const { modele } = await searchParams;
  // Modèle choisi dans la galerie (/modeles) : présélectionné, avec son type de site.
  const chosen = modele ? templateById(modele) : undefined;
  // Modèles du vendeur après ceux de Flowmerce (le layout du tableau de bord garantit la session).
  const session = await auth();
  const mine = session?.user ? await listCustomTemplates(session.user.id) : [];
  // Modèle personnel choisi dans « Mes modèles » (« perso:<id> ») : seulement s'il est au vendeur.
  const mineRow = modele?.startsWith("perso:") ? mine.find((t) => `perso:${t.id}` === modele) : undefined;
  const chosenMine = mineRow ? { ref: `perso:${mineRow.id}`, siteType: mineRow.siteType } : undefined;
  return (
    <div className="w-full max-w-5xl p-5 sm:p-10">
      <PageHeader
        title="Créer un site"
        subtitle="Quatre étapes : votre boutique, un modèle, votre produit et la livraison. Tout reste modifiable avant de publier."
      />
      <Card>
        <NewSiteForm
          rootDomain={env.SITES_ROOT_DOMAIN}
          protocol={env.SITES_PROTOCOL}
          port={env.SITES_PORT}
          initialTemplateId={chosen?.id ?? chosenMine?.ref}
          initialSiteType={chosen ? siteTypeOf(chosen) : chosenMine?.siteType}
          // Le contenu des modèles reste sur le serveur : le formulaire n'en reçoit que la carte.
          templates={[
            ...ALL_TEMPLATES.map((t) => ({ id: t.id, name: t.name, category: t.category, description: t.description, preview: t.preview, cover: t.cover, siteType: siteTypeOf(t) })),
            ...mine.map((t) => ({ id: `perso:${t.id}`, name: t.name, category: `Mon modèle · ${t.category}`, description: t.description || "Votre modèle enregistré", preview: null, cover: t.cover, siteType: t.siteType })),
          ]}
        />
      </Card>
    </div>
  );
}
