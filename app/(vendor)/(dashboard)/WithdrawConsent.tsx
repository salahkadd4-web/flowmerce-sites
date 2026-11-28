"use client";

// Ligne de la carte d'un site dont la case IA a été cochée à la création : le retrait.

import { useState, useTransition } from "react";
import { withdrawSiteAiConsent } from "./actions";

export function WithdrawConsent({ siteId }: { siteId: string }) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState("");
  return (
    <p className="mt-3 text-[12px] text-faint">
      Ce site sert à entraîner le modèle d&apos;IA de Flowmerce (structure et design, sans vos données).{" "}
      <button
        type="button"
        disabled={pending}
        className="font-semibold text-brand-ink underline disabled:opacity-50"
        onClick={() => {
          if (!window.confirm("Retirer l'accord ? Ce site ne sera plus utilisé pour entraîner le modèle d'IA de Flowmerce.")) return;
          setError("");
          startTransition(async () => {
            const result = await withdrawSiteAiConsent(siteId).catch(() => ({ ok: false as const, error: "Le serveur ne répond pas. Réessayez." }));
            if (!result.ok) setError(result.error);
          });
        }}
      >
        Retirer l&apos;accord
      </button>
      {error && (
        <span role="alert" className="ms-2 font-medium text-red-700">
          {error}
        </span>
      )}
    </p>
  );
}
