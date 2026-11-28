"use client";

// Case du consentement IA, dans le formulaire de création d'un site : le texte exact
// (versionné, lib/ai/consent-text.ts), une ligne d'explication, jamais cochée d'avance.

import { CONSENT_HINT, CONSENT_TEXT } from "@/lib/ai/consent-text";

type Props = { checked: boolean; onChange: (checked: boolean) => void; disabled?: boolean; id?: string; name?: string };

export function ConsentCheckbox({ checked, onChange, disabled, id = "site-ai-consent", name }: Props) {
  return (
    <div className="flex items-start gap-3 rounded-card border border-line bg-page p-4">
      <input
        id={id}
        name={name}
        type="checkbox"
        checked={checked}
        disabled={disabled}
        onChange={(e) => onChange(e.target.checked)}
        aria-describedby={`${id}-hint`}
        className="mt-0.5 size-4 shrink-0 cursor-pointer accent-brand"
      />
      <div>
        <label htmlFor={id} className="cursor-pointer text-[14px] font-semibold text-ink">
          {CONSENT_TEXT}
        </label>
        <p id={`${id}-hint`} className="mt-1 text-[12px] text-faint">
          {CONSENT_HINT}
        </p>
      </div>
    </div>
  );
}
