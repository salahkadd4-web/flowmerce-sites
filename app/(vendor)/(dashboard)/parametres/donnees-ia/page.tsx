// « Données et IA » : le consentement de chaque modèle personnel à servir au futur
// générateur de sites de Flowmerce, son historique, et la manière de le retirer.

import Link from "next/link";
import { Card, EmptyState, PageHeader } from "@/components/dashboard/ui";
import { CONSENT_DETAILS, CONSENT_TEXT_VERSION } from "@/lib/ai/consent-text";
import { listConsentsForUser } from "@/lib/ai/consent";
import { auth } from "@/lib/auth";
import { ShieldCheck } from "lucide-react";
import { ConsentManager } from "./ConsentManager";

export const metadata = { title: "Données et IA — Flowmerce Sites" };

export default async function AiDataPage() {
  const session = await auth();
  const templates = session?.user ? await listConsentsForUser(session.user.id) : [];
  return (
    <div className="w-full max-w-3xl p-5 sm:p-10">
      <PageHeader title="Données et IA" subtitle="Choisissez, modèle par modèle, ce que Flowmerce peut utiliser pour entraîner son futur générateur de sites." />
      <Card>
        <div className="flex flex-col gap-2 text-[13px] text-body">
          <p className="font-semibold text-ink">Ce qu&apos;il faut savoir</p>
          <ul className="m-0 flex list-disc flex-col gap-1 ps-5">
            {CONSENT_DETAILS.map((line) => (
              <li key={line}>{line}</li>
            ))}
            <li>Vos commandes, vos clients et vos produits ne sont jamais utilisés, que vous autorisiez un modèle ou non.</li>
          </ul>
          <p className="text-[12px] text-faint">Version du texte de consentement : {CONSENT_TEXT_VERSION}.</p>
        </div>
      </Card>
      <div className="mt-6">
        {templates.length === 0 ? (
          <Card padded={false}>
            <EmptyState
              icon={ShieldCheck}
              title="Aucun modèle personnel."
              hint="Vous n'avez rien à autoriser : seuls les modèles que vous enregistrez peuvent être proposés, et jamais sans votre accord."
              action={
                <Link href="/modeles/mes-modeles" className="text-[13px] font-semibold text-brand-ink hover:underline">
                  Mes modèles
                </Link>
              }
            />
          </Card>
        ) : (
          <ConsentManager
            templates={templates.map((t) => ({
              id: t.id,
              name: t.name,
              siteType: t.siteType,
              category: t.category,
              granted: t.state.granted,
              grantedAt: t.state.grantedAt?.toISOString() ?? null,
              withdrawnAt: t.state.withdrawnAt?.toISOString() ?? null,
              textVersion: t.state.textVersion,
              events: t.events.map((e) => ({ ...e, at: e.at.toISOString() })),
            }))}
          />
        )}
      </div>
    </div>
  );
}
