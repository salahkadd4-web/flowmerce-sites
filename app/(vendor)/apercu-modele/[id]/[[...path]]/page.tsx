// Démonstration d'un modèle (affichée dans le cadre de /modeles/<id>) : ses pages
// avec des produits fictifs (lib/template-demo.ts). Hôte vendeur seulement, session
// requise ; rien n'est lu dans le catalogue du vendeur, rien n'est enregistré.

import type { Data } from "@puckeditor/core";
import { Render } from "@puckeditor/core/rsc";
import { notFound, redirect } from "next/navigation";
import { puckConfig } from "@/blocks/puck.config";
import { PUBLIC_FIELD_TRANSFORMS } from "@/blocks/render-transforms";
import { auth } from "@/lib/auth";
import { demoPage, personalDemoTemplate } from "@/lib/template-demo";
import { customTemplateForUser } from "@/lib/custom-templates";
import { prisma } from "@/lib/prisma";
import { libraryTemplate } from "@/templates/library";
import { DemoLinks } from "./DemoLinks";

export const metadata = { title: "Démonstration du modèle — Flowmerce Sites", robots: { index: false } };

export default async function TemplateDemoPage({ params }: { params: Promise<{ id: string; path?: string[] }> }) {
  const session = await auth();
  if (!session?.user) redirect("/login");
  const { id, path = [] } = await params;
  // Modèle personnel : son contenu revalidé, pour son seul propriétaire.
  let template = libraryTemplate(id);
  if (!template && id.startsWith("perso-")) {
    const row = await prisma.customTemplate.findFirst({ where: { id: id.slice(6), tenant: { ownerUserId: session.user.id } }, select: { id: true, name: true, siteType: true } });
    const content = row ? await customTemplateForUser(session.user.id, row.id) : null;
    if (row && content) template = personalDemoTemplate({ ...row, content });
  }
  const page = template ? demoPage(template, path) : null;
  if (!template || !page) notFound();
  const lang = page.content.root.props.lang ?? "fr";
  return (
    <div lang={lang} dir={lang === "ar" ? "rtl" : "ltr"} className="min-h-dvh bg-white text-ink">
      <DemoLinks base={`/apercu-modele/${template.id}`} />
      <Render config={puckConfig} fieldTransforms={PUBLIC_FIELD_TRANSFORMS} data={page.content as unknown as Data} metadata={page.metadata} />
    </div>
  );
}
