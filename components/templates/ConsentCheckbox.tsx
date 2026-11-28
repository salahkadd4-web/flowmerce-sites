"use client";

// Case du consentement IA d'un modèle personnel : le texte exact (versionné,
// lib/ai/consent-text.ts), ce qu'il implique, et jamais cochée d'avance.

import { useId } from "react";
import { CONSENT_DETAILS, CONSENT_TEXT } from "@/lib/ai/consent-text";

type Props = { checked: boolean; onChange: (checked: boolean) => void; disabled?: boolean; id?: string };

export function ConsentCheckbox({ checked, onChange, disabled, id }: Props) {
  const generated = useId();
  const inputId = id ?? `consentement-${generated.replace(/[^a-zA-Z0-9_-]/g, "")}`;
  return (
    <div className="flex items-start gap-3 rounded-card border border-line bg-surface p-4">
      <input
        id={inputId}
        type="checkbox"
        checked={checked}
        disabled={disabled}
        onChange={(e) => onChange(e.target.checked)}
        aria-describedby={`${inputId}-details`}
        className="mt-0.5 size-4 shrink-0 cursor-pointer accent-brand"
      />
      <div className="flex flex-col gap-1.5">
        <label htmlFor={inputId} className="cursor-pointer text-[14px] font-semibold text-ink">
          {CONSENT_TEXT}
        </label>
        <details id={`${inputId}-details`} className="text-[12px] text-body">
          <summary className="cursor-pointer font-semibold text-brand-ink">Ce que cela implique</summary>
          <ul className="mt-1.5 flex list-disc flex-col gap-1 ps-4">
            {CONSENT_DETAILS.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
        </details>
      </div>
    </div>
  );
}
