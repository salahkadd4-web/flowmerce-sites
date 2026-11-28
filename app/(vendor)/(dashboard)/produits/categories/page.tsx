// « Catégories » : l'arbre des catégories du catalogue (un niveau de sous-catégories).

import { Card, PageHeader } from "@/components/dashboard/ui";
import { auth } from "@/lib/auth";
import { listCategoriesForUser } from "@/lib/categories";
import { CategoriesManager } from "./CategoriesManager";

export default async function CategoriesPage() {
  const session = await auth();
  const categories = session?.user ? await listCategoriesForUser(session.user.id) : [];
  return (
    <div className="w-full max-w-3xl p-5 sm:p-10">
      <PageHeader title="Catégories" subtitle="Rangez vos produits : les acheteurs filtrent le catalogue de votre boutique par catégorie." />
      <Card padded={false}>
        <CategoriesManager categories={categories} />
      </Card>
    </div>
  );
}
