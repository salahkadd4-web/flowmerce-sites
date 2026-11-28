"use client";

// Consentement de chaque modèle : autoriser (en cochant le texte exact), retirer,
// et l'historique des accords et des retraits.

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Loader2, ShieldCheck, ShieldOff } from "lucide-react";
import { BTN_GHOST, BTN_PRIMARY, FIELD_ERROR } from "@/components/dashboard/ui";
import { ConsentCheckbox } from "@/components/templates/ConsentCheckbox";
import { setMyTemplateConsent } from "@/app/(vendor)/(dashboard)/modeles/mes-modeles/actions";

type Row = {
  id: string;
  name: string;
  siteType: "LANDING" | "STORE";
  category: string;
  granted: boolean;
  grantedAt: string | null;
  withdrawnAt: string | null;
  textVersion: string | null;
  events: { action: "GRANT" | "WITHDRAW"; at: string; textVersion: string; actor: string }[];
};

const DATE = new Intl.DateTimeFormat("fr-FR", { dateStyle: "long", timeStyle: "short", timeZone: "Africa/Algiers" });

export function ConsentManager({ templates }: { templates: Row[] }) {
  return (
    <ul className="m-0 flex list-none flex-col gap-4 p-0">
      {templates.map((row) => (
        <ConsentRow key={row.id} row={row} />
      ))}
    </ul>
  );
}

function ConsentRow({ row }: { row: Row }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [granting, setGranting] = useState(false);
  const [checked, setChecked] = useState(false);
  const [error, setError] = useState("");

  const submit = (granted: boolean) => {
    setError("");
    startTransition(async () => {
      const result = await setMyTemplateConsent(row.id, granted).catch(() => ({ ok: false as const, error: "Le serveur ne répond pas. Réessayez." }));
      if (!result.ok) {
        setError(granted ? `L'accord n'a pas été enregistré : ${result.error}` : `Le retrait n'a pas été enregistré, l'accord reste actif : ${result.error}`);
        return;
      }
      setGranting(false);
      setChecked(false);
      router.refresh();
    });
  };

  return (
    <li className="flex flex-col gap-3 rounded-card border border-line bg-surface p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[15px] font-bold text-ink">{row.name}</p>
          <p className="text-[12px] text-body">
            {row.category} · {row.siteType === "STORE" ? "Boutique" : "Landing page"}
          </p>
        </div>
        <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[12px] font-semibold ${row.granted ? "bg-green-50 text-green-800" : "bg-page text-body"}`}>
          {row.granted ? <ShieldCheck size={14} aria-hidden /> : <ShieldOff size={14} aria-hidden />}
          {row.granted ? "Autorisé" : "Non autorisé"}
        </span>
      </div>
      <p className="text-[13px] text-body">
        {row.granted && row.grantedAt
          ? `Accord donné le ${DATE.format(new Date(row.grantedAt))} (texte du ${row.textVersion}).`
          : row.withdrawnAt
            ? `Accord retiré le ${DATE.format(new Date(row.withdrawnAt))} : ce modèle n'entre plus dans aucune collecte.`
            : "Jamais autorisé : ce modèle n'est pas utilisé."}
      </p>

      {row.granted ? (
        <div>
          <button
            type="button"
            className={`${BTN_GHOST} text-red-700`}
            disabled={pending}
            onClick={() => {
              if (window.confirm(`Retirer l'accord pour « ${row.name} » ? Il sera exclu des prochaines collectes et des prochaines versions du dataset.`)) submit(false);
            }}
          >
            {pending && <Loader2 size={15} className="animate-spin" aria-hidden />}
            Retirer l&apos;accord
          </button>
        </div>
      ) : granting ? (
        <div className="flex flex-col gap-3">
          <ConsentCheckbox checked={checked} onChange={setChecked} disabled={pending} id={`consentement-${row.id}`} />
          <div className="flex gap-2">
            <button type="button" className={BTN_PRIMARY} disabled={!checked || pending} onClick={() => submit(true)}>
              {pending && <Loader2 size={15} className="animate-spin" aria-hidden />}
              Confirmer l&apos;accord
            </button>
            <button type="button" className={BTN_GHOST} disabled={pending} onClick={() => setGranting(false)}>
              Annuler
            </button>
          </div>
        </div>
      ) : (
        <div>
          <button type="button" className={BTN_GHOST} disabled={pending} onClick={() => setGranting(true)}>
            Autoriser ce modèle…
          </button>
        </div>
      )}

      {error && (
        <p role="alert" className={FIELD_ERROR}>
          {error}
        </p>
      )}

      {row.events.length > 0 && (
        <details className="text-[12px] text-body">
          <summary className="cursor-pointer font-semibold text-brand-ink">Historique ({row.events.length})</summary>
          <ul className="mt-2 flex list-none flex-col gap-1 p-0">
            {row.events.map((event, index) => (
              <li key={index}>
                {DATE.format(new Date(event.at))} — {event.action === "GRANT" ? "accord donné" : "accord retiré"} (texte du {event.textVersion})
              </li>
            ))}
          </ul>
        </details>
      )}
    </li>
  );
}
