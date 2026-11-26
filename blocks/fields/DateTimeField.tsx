"use client";

// Champ Puck « date et heure » : saisie à l'heure d'Alger (datetime-local),
// enregistrée en ISO. Raccourcis pour une offre de 24 h, 3 jours ou 7 jours.

import { FieldLabel } from "@puckeditor/core";
import { CalendarClock } from "lucide-react";
import { algiersInputToIso, isoToAlgiersInput } from "@/blocks/countdown/schema";

type Props = {
  id: string;
  field: { label?: string };
  value: string | undefined;
  onChange: (value: string) => void;
  readOnly?: boolean;
};

const SHORTCUTS = [
  { label: "24 h", hours: 24 },
  { label: "3 jours", hours: 72 },
  { label: "7 jours", hours: 168 },
];

/** Dans `hours` heures, arrondi à l'heure pleine suivante : une fin lisible (« jusqu'à 18 h »). */
function endInHours(hours: number): string {
  const end = new Date(Date.now() + hours * 3600_000);
  end.setUTCMinutes(0, 0, 0);
  end.setUTCHours(end.getUTCHours() + 1);
  return end.toISOString();
}

const CHIP =
  "rounded-control border border-line px-2.5 py-1 text-[12px] font-semibold text-ink hover:border-brand hover:text-brand-ink disabled:cursor-not-allowed disabled:opacity-60";

export function DateTimeField({ id, field, value, onChange, readOnly }: Props) {
  const current = isoToAlgiersInput(value ?? "");

  return (
    <FieldLabel label={field.label ?? ""} icon={<CalendarClock size={16} />} el="div" readOnly={readOnly}>
      <div className="flex flex-col gap-2">
        <input
          id={id}
          type="datetime-local"
          value={current}
          disabled={readOnly}
          aria-label={field.label}
          aria-describedby={`${id}-hint`}
          onChange={(e) => onChange(algiersInputToIso(e.target.value))}
          className="w-full rounded-control border border-line bg-white px-3 py-2 text-[14px] text-ink"
        />
        <div className="flex flex-wrap gap-1.5">
          {SHORTCUTS.map((shortcut) => (
            <button key={shortcut.label} type="button" className={CHIP} disabled={readOnly} onClick={() => onChange(endInHours(shortcut.hours))}>
              Dans {shortcut.label}
            </button>
          ))}
        </div>
        <p id={`${id}-hint`} className="text-[12px] text-faint">
          Heure d&apos;Alger. Après cette date, la section disparaît du site.
        </p>
      </div>
    </FieldLabel>
  );
}
