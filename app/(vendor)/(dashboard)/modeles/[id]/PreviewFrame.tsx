"use client";

// Cadre de la démonstration, à la largeur d'un ordinateur, d'une tablette ou d'un téléphone.

import { Monitor, Smartphone, Tablet } from "lucide-react";
import { useState } from "react";
import { FOCUS } from "@/components/dashboard/ui";

const DEVICES = [
  { id: "desktop", label: "Ordinateur", width: "100%", Icon: Monitor },
  { id: "tablet", label: "Tablette", width: "768px", Icon: Tablet },
  { id: "phone", label: "Téléphone", width: "390px", Icon: Smartphone },
] as const;

export function PreviewFrame({ src, title }: { src: string; title: string }) {
  const [device, setDevice] = useState<(typeof DEVICES)[number]["id"]>("desktop");
  const width = DEVICES.find((d) => d.id === device)!.width;
  return (
    <div className="flex flex-col gap-3">
      <div role="radiogroup" aria-label="Taille de l'aperçu" className="flex gap-1 self-center rounded-control border border-line bg-surface p-1">
        {DEVICES.map(({ id, label, Icon }) => (
          <button
            key={id}
            type="button"
            role="radio"
            aria-checked={device === id}
            onClick={() => setDevice(id)}
            className={`inline-flex items-center gap-1.5 rounded-control px-3 py-1.5 text-[13px] font-semibold ${FOCUS} ${device === id ? "bg-brand-soft text-brand-ink" : "text-body hover:text-ink"}`}
          >
            <Icon size={15} aria-hidden />
            {label}
          </button>
        ))}
      </div>
      <div className="flex justify-center rounded-card border border-line bg-page p-3">
        <iframe src={src} title={title} className="h-[75vh] max-w-full rounded-control border border-line bg-white transition-[width] duration-300" style={{ width }} />
      </div>
    </div>
  );
}
