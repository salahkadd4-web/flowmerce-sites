// blocks/plain-text.tsx — texte simple saisi par le vendeur (réponse de FAQ, avis…) :
// une ligne devient un paragraphe. React échappe tout : aucun HTML n'est interprété.

import type { CSSProperties } from "react";

export function hasPlainText(value: string | undefined): boolean {
  return typeof value === "string" && value.trim() !== "";
}

export function PlainText({ value, className = "", style }: { value: string; className?: string; style?: CSSProperties }) {
  const lines = value.split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
  if (lines.length === 0) return null;
  return (
    <div className={`flex flex-col gap-2 ${className}`.trim()} style={style}>
      {lines.map((line, index) => (
        <p key={index} dir="auto">
          {line}
        </p>
      ))}
    </div>
  );
}

/** Titre d'une section : h2, taille et couleur de ses réglages. */
export const SECTION_HEADING = "font-bold leading-snug";
