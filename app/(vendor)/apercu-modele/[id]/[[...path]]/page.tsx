// Démonstration d'un modèle (affichée dans le cadre de /modeles/<id>) : ses pages
// avec des produits fictifs (lib/template-demo.ts). Hôte vendeur seulement, session
// requise ; rien n'est lu dans le catalogue du vendeur, rien n'est enregistré.

import type { Data } from "@puckeditor/core";
import { Render } from "@puckeditor/core/rsc";
import { notFound, redirect } from "next/navigation";
import { puckConfig } from "@/blocks/puck.config";
import { PUBLIC_FIELD_TRANSFORMS } from "@/blocks/render-transforms";
import { auth } from "@/lib/auth";
import { demoPage } from "@/lib/template-demo";
import { libraryTemplate } from "@/templates/library";
import { DemoLinks } from "./DemoLinks";

export const metadata = { title: "Démonstration du modèle — Flowmerce Sites", robots: { index: false } };

export default async function TemplateDemoPage({ params }: { params: Promise<{ id: string; path?: string[] }> }) {
  const session = await auth();
  if (!session?.user) redirect("/login");
  const { id, path = [] } = await params;
  const template = libraryTemplate(id);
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
