import { Card, PageHeader } from "@/components/dashboard/ui";
import { auth } from "@/lib/auth";
import { listCategoriesForUser } from "@/lib/categories";
import { ProductForm } from "../ProductForm";

export default async function NewProductPage() {
  const session = await auth();
  const categories = session?.user ? await listCategoriesForUser(session.user.id) : [];
  return (
    <div className="w-full max-w-3xl p-5 sm:p-10">
      <PageHeader title="Nouveau produit" subtitle="Le produit que vous vendez sur vos landing pages et dans votre boutique." />
      <Card>
        <ProductForm
          productId={null}
          initial={{ name: "", description: "", price: null, comparePrice: null, images: [], optionAxes: [], stocks: { "": 0 }, active: true, categoryIds: [] }}
          categories={categories}
        />
      </Card>
    </div>
  );
}
