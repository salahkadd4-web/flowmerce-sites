"use client";

// Champ Puck « lien » : une page du site proposée dans la liste (« /a-propos »), une
// ancre de la page (« #commande ») ou une adresse web. Le lien est vérifié comme à
// l'enregistrement (blocks/editor/links.ts) et l'erreur dite sous le champ.

import { FieldLabel } from "@puckeditor/core";
import { Link2 } from "lucide-react";
import { linkError } from "@/blocks/editor/links";

export type LinkSuggestion = { label: string; href: string };

type Props = {
  id: string;
  field: { label?: string };
  value: string | undefined;
  onChange: (value: string) => void;
  readOnly?: boolean;
  suggestions: LinkSuggestion[];
};

export function LinkField({ id, field, value, onChange, readOnly, suggestions }: Props) {
  const current = value ?? "";
  const error = current.trim() === "" ? null : linkError(current);
  const listId = `${id}-pages`;

  return (
    <FieldLabel label={field.label ?? ""} icon={<Link2 size={16} />} el="div" readOnly={readOnly}>
      <div className="flex flex-col gap-1.5">
        <input
          id={id}
          type="text"
          dir="ltr"
          list={listId}
          value={current}
          disabled={readOnly}
          aria-invalid={error ? true : undefined}
          aria-describedby={`${id}-hint`}
          placeholder="/a-propos"
          onChange={(e) => onChange(e.target.value)}
          className="w-full rounded-control border border-line bg-white px-3 py-2 text-[14px] text-ink"
        />
        <datalist id={listId}>
          {suggestions.map((suggestion) => (
            <option key={suggestion.href} value={suggestion.href}>
              {suggestion.label}
            </option>
          ))}
        </datalist>
        <p id={`${id}-hint`} className={`text-[12px] ${error ? "font-medium text-red-700" : "text-faint"}`}>
          {error ?? "Une page du site (choisissez dans la liste), #commande, ou une adresse web."}
        </p>
      </div>
    </FieldLabel>
  );
}
