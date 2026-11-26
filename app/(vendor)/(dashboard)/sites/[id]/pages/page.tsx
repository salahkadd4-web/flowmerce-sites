// « Pages du site » : accueil et autres pages (À propos, Contact, Conditions…),
// création, adresse, suppression, et en-tête / pied de page recopiés depuis l'accueil.

import { notFound } from "next/navigation";
import { Card, PageHeader } from "@/components/dashboard/ui";
import { auth } from "@/lib/auth";
import { env } from "@/lib/env";
import { siteUrl } from "@/lib/host";
import { listSitePagesForUser } from "@/lib/site-pages";
import { PagesManager } from "./PagesManager";

export default async function SitePagesPage({ params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  const { id } = await params;
  if (!session?.user) notFound();
  const listed = await listSitePagesForUser(session.user.id, id);
  if (!listed) notFound();
  const base = siteUrl(listed.site.subdomain, { rootDomain: env.SITES_ROOT_DOMAIN, protocol: env.SITES_PROTOCOL, port: env.SITES_PORT });

  return (
    <div className="w-full max-w-3xl p-5 sm:p-10">
      <PageHeader title="Pages du site" subtitle={`Les pages de « ${listed.site.name} ». Liez-les depuis le menu de l'en-tête.`} />
      <Card padded={false}>
        <PagesManager
          siteId={listed.site.id}
          siteAddress={base.replace(/^https?:\/\//, "")}
          pages={listed.pages.map((page) => ({ ...page, updatedAt: page.updatedAt.toISOString() }))}
        />
      </Card>
    </div>
  );
}
